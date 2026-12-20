"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  chatOnce,
  chatResume,
  chatRetryOnce,
  chatRetryStream,
  chatStop,
  chatStream,
  getActiveRuns,
  getChatChannelsWithModels,
  getChatMessagesCursor,
  getChatSessionsCursor,
  type ChatStreamHandlers,
} from "@/lib/api/aiChat";
import { ApiError, getApiErrorMessage, notifyApiError } from "@/lib/api";
import { getDefaultModelSettings } from "@/lib/api/aiModel";
import type { SSEOptions } from "@/lib/sse";
import type {
  ChatActiveRun,
  ChatChannel,
  ChatFileInfo,
  ChatMessage,
  ChatMessageStatus,
  ChatModel,
  ChatRole,
  ChatSession,
} from "@/types";

export interface UiMessage {
  key: string;
  role: ChatRole;
  content: string;
  reason: string;
  time: string | null;
  /** 服务端消息唯一 ID（预落库后由 event: meta 或历史接口回填；阶段 1 未落库失败时为空）。 */
  messageId?: string;
  /** 关联的提问消息 ID（仅 assistant 消息有值）。 */
  parentMessageId?: string;
  /** 本轮流式生成任务 ID（仅 assistant 消息有值）。 */
  runId?: string;
  /** 本条助手消息使用的模型 ID（仅 assistant 消息有值）。 */
  modelId?: string;
  /** 消息状态（STREAMING / COMPLETED / FAILED / STOPPED）。 */
  status?: ChatMessageStatus;
  /** 附件（用户消息的图片/文档，用于气泡内联展示）。 */
  files?: ChatFileInfo[];
  /** 请求失败原因（assistant 消息；与已生成的部分 content/reason 并存）。 */
  error?: string;
  /** 流式等待阶段的实时提示文案（如读取附件、解析文档、等待模型响应、网络重连）。 */
  statusText?: string;
  /** 流式中的 assistant 消息（未完成）。 */
  pending?: boolean;
}

const SESSION_PAGE_SIZE = 20;
const MESSAGE_PAGE_SIZE = 20;
const LAST_SESSION_STORAGE_KEY = "ai-chat-last-session-id";
const ACTIVE_RUNS_POLL_INTERVAL_MS = 9_000;
const RECONNECT_DELAYS_MS = [1_000, 2_500] as const;

export function readLastChatSessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(LAST_SESSION_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function saveLastChatSessionId(sid: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (sid) {
      sessionStorage.setItem(LAST_SESSION_STORAGE_KEY, sid);
    } else {
      sessionStorage.removeItem(LAST_SESSION_STORAGE_KEY);
    }
  } catch {
    // 隐私模式写入失败忽略。
  }
}

function formatNowTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

// 后端 role 大写 -> 前端小写；空/未知归 assistant。
function normRole(role: string | null | undefined): ChatRole {
  const r = (role ?? "").toLowerCase();
  return r === "user" || r === "system" || r === "tool" ? r : "assistant";
}

function normStatus(status: string | null | undefined): ChatMessageStatus {
  const s = (status ?? "").toUpperCase();
  if (s === "STREAMING" || s === "FAILED" || s === "STOPPED") return s;
  return "COMPLETED";
}

function toUiMessage(m: ChatMessage, fallbackKey: string): UiMessage {
  const role = normRole(m.role);
  const status = normStatus(m.status);
  const isAssistant = role === "assistant";
  return {
    key: m.messageId || (m.id != null ? `id-${m.id}` : fallbackKey),
    role,
    content: m.content ?? "",
    reason: m.reasonContent ?? "",
    time: m.createTime ?? null,
    messageId: m.messageId || undefined,
    parentMessageId: m.parentMessageId || undefined,
    runId: m.runId || undefined,
    modelId: m.modelId || undefined,
    status,
    files: m.files ?? undefined,
    pending: isAssistant && status === "STREAMING",
    error:
      isAssistant && status === "FAILED"
        ? m.errorMsg?.trim() || "生成失败，请重试"
        : undefined,
  };
}

interface StreamController {
  token: number;
  abort: () => void;
  reconnectTimer: ReturnType<typeof setTimeout> | null;
  stopTimeoutTimer: ReturnType<typeof setTimeout> | null;
  sessionId: string | null;
  runId: string | null;
  askMessageId: string | null;
  assistantMessageId: string | null;
  assistantKey: string;
  userKey: string | null;
  lastEventId: string | undefined;
  stopRequested: boolean;
  /** 是否为非流式（stream=false）同步等待请求。 */
  isNonStream?: boolean;
  /** 发起非流式新会话前已知活跃会话 ID 快照，供主动 Stop 时从 activeRuns 定位新建会话。 */
  prevActiveSessionIds?: Set<string>;
}

interface ReconciledFailure {
  sessionId: string;
  messageId: string;
  parentMessageId?: string;
}

function clearCtrlTimers(ctrl: StreamController): void {
  if (ctrl.reconnectTimer !== null) {
    clearTimeout(ctrl.reconnectTimer);
    ctrl.reconnectTimer = null;
  }
  if (ctrl.stopTimeoutTimer !== null) {
    clearTimeout(ctrl.stopTimeoutTimer);
    ctrl.stopTimeoutTimer = null;
  }
}

// AI 会话状态机（单活跃 SSE 架构：切走仅 detach 不断后台任务，切回/刷新自动 chat/resume）：
// - 模型 / 游标会话列表（支持服务端搜索与 generating 活跃态）/ 游标历史消息（上拉加载更早）；
// - 流式与非流式统一纳入 Run 生命周期：预落库 meta / 阶段 status / 竞态 finished / 跨标签页 stopped / 自动退避重连 / 原地 retry。
export function useAiChat() {
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const models: ChatModel[] = channels.flatMap((channel) => channel.models ?? []);
  const [modelId, setModelId] = useState("");
  const [loadingModels, setLoadingModels] = useState(false);

  // 会话列表（游标分页 + 服务端搜索）
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [sessionSearch, setSessionSearch] = useState("");
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingMoreSessions, setLoadingMoreSessions] = useState(false);
  const [sessionsHasMore, setSessionsHasMore] = useState(false);
  const [sessionsError, setSessionsError] = useState(false);
  const sessionSearchRef = useRef("");
  const sessionsNextCursorRef = useRef<string | undefined>(undefined);
  const sessionsSeqRef = useRef(0);
  const loadingMoreSessionsRef = useRef(false);

  // 后台活跃任务列表（用于多会话并行时同步侧边栏 generating 状态）
  const [activeRuns, setActiveRuns] = useState<ChatActiveRun[]>([]);
  const prevOtherActiveIdsRef = useRef<Set<string>>(new Set());
  const sessionsRef = useRef<ChatSession[]>([]);
  const activeRunsRef = useRef<ChatActiveRun[]>([]);
  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);
  useEffect(() => {
    activeRunsRef.current = activeRuns;
  }, [activeRuns]);

  // 当前会话与消息（游标分页：首屏最新 20 条正序，顶部上拉加载更早消息）
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionTitle, setSessionTitle] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [olderMessagesError, setOlderMessagesError] = useState(false);
  const messagesNextCursorRef = useRef<string | undefined>(undefined);
  const messagesSeqRef = useRef(0);
  const loadingOlderRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);

  const [streaming, setStreaming] = useState(false);
  const [stopping, setStopping] = useState(false);
  // 流式/非流式偏好，localStorage 持久化（默认流式）。
  const [stream, setStreamState] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("ai-chat-stream") !== "false";
  });
  const setStream = useCallback((v: boolean) => {
    setStreamState(v);
    try {
      localStorage.setItem("ai-chat-stream", String(v));
    } catch {
      // 隐私模式写失败忽略（保持当次会话内状态）。
    }
  }, []);

  const streamCtrlRef = useRef<StreamController | null>(null);
  const streamTokenSeqRef = useRef(0);
  // 非流式失败后正在进行的后台 messageId 回填 Promise：用户极快点「重试」时等待其完成，彻底防重发重复提问。
  const pendingReconcileRef = useRef<{
    assistantKey: string;
    promise: Promise<ReconciledFailure | null>;
  } | null>(null);
  // 最后一次发送的入参：阶段 1 未落库失败的「重试」按它原样重发。
  const lastRequestRef = useRef<{ content: string; files?: ChatFileInfo[] } | null>(null);

  // 懒加载：首挂不拉取，首次打开面板或进 /chat 时由外部调 init()（initedRef 保证只拉一次）。
  const initedRef = useRef(false);
  const loadingModelsRef = useRef(false);

  // 统一更新单个会话在侧边栏的 generating 标记。
  const markSessionGenerating = useCallback(
    (sid: string | null | undefined, generating: boolean) => {
      if (!sid) return;
      setSessions((prev) => {
        let changed = false;
        const next = prev.map((s) => {
          if (s.sessionId === sid && Boolean(s.generating) !== generating) {
            changed = true;
            return { ...s, generating };
          }
          return s;
        });
        return changed ? next : prev;
      });
    },
    [],
  );

  // 统一重置当前会话展示态为空白新会话。
  const resetSessionView = useCallback(() => {
    messagesSeqRef.current++;
    messagesNextCursorRef.current = undefined;
    loadingOlderRef.current = false;
    pendingReconcileRef.current = null;
    sessionIdRef.current = null;
    saveLastChatSessionId(null);
    setSessionId(null);
    setSessionTitle(null);
    setMessages([]);
    setLoadingMessages(false);
    setLoadingOlderMessages(false);
    setHasOlderMessages(false);
    setOlderMessagesError(false);
  }, []);

  const loadModels = useCallback((options?: { initial?: boolean }) => {
    if (loadingModelsRef.current) return;
    loadingModelsRef.current = true;
    setLoadingModels(true);
    Promise.allSettled([
      getChatChannelsWithModels(),
      getDefaultModelSettings(),
    ])
      .then(([channelsResult, defaultsResult]) => {
        if (channelsResult.status === "rejected") {
          if (options?.initial) {
            setChannels([]);
            setModelId("");
            notifyApiError(channelsResult.reason, "加载模型失败");
          } else {
            notifyApiError(channelsResult.reason, "刷新模型列表失败");
          }
          return;
        }

        const list = channelsResult.value;
        const availableModels = list.flatMap((channel) => channel.models ?? []);
        const defaultId =
          defaultsResult.status === "fulfilled"
            ? defaultsResult.value.CHAT?.id
            : undefined;
        const fallbackModelId =
          availableModels.find((model) => model.id === defaultId)?.id ??
          availableModels[0]?.id ??
          "";
        setChannels(list);
        setModelId((cur) =>
          cur && availableModels.some((model) => model.id === cur)
            ? cur
            : fallbackModelId,
        );
        if (!options?.initial) {
          toast.success("模型列表已刷新");
        }
      })
      .finally(() => {
        loadingModelsRef.current = false;
        setLoadingModels(false);
      });
  }, []);

  // 拉取会话首屏（不传 cursor；切换搜索词或刷新时重置游标）。
  const fetchSessionsFirstPage = useCallback((searchText: string) => {
    const seq = ++sessionsSeqRef.current;
    sessionsNextCursorRef.current = undefined;
    loadingMoreSessionsRef.current = false;
    setLoadingMoreSessions(false);
    setLoadingSessions(true);
    setSessionsError(false);

    getChatSessionsCursor({
      size: SESSION_PAGE_SIZE,
      search: searchText || undefined,
    })
      .then((page) => {
        if (seq !== sessionsSeqRef.current) return;
        setSessions(page.records);
        sessionsNextCursorRef.current = page.nextCursor;
        setSessionsHasMore(page.hasMore && !!page.nextCursor);
        const curSid = sessionIdRef.current;
        if (curSid) {
          const hit = page.records.find((s) => s.sessionId === curSid);
          if (hit?.title) setSessionTitle(hit.title);
        }
      })
      .catch(() => {
        if (seq !== sessionsSeqRef.current) return;
        setSessionsError(true);
      })
      .finally(() => {
        if (seq === sessionsSeqRef.current) setLoadingSessions(false);
      });
  }, []);

  const refreshSessions = useCallback(() => {
    fetchSessionsFirstPage(sessionSearchRef.current);
  }, [fetchSessionsFirstPage]);

  // 同步当前用户所有后台活跃任务，并更新侧边栏 generating 标记。
  const syncActiveRuns = useCallback(() => {
    void getActiveRuns()
      .then((runs) => {
        setActiveRuns(runs);
        const activeIds = new Set(runs.map((r) => r.sessionId));
        setSessions((prev) => {
          let changed = false;
          const next = prev.map((s) => {
            const g = activeIds.has(s.sessionId);
            if (Boolean(s.generating) !== g) {
              changed = true;
              return { ...s, generating: g };
            }
            return s;
          });
          return changed ? next : prev;
        });

        // 检测是否有「其他后台会话」刚刚完成，顺带刷新一次会话列表同步最新标题/排序。
        const curSid = sessionIdRef.current;
        const nextOtherIds = new Set(
          runs.map((r) => r.sessionId).filter((sid) => sid !== curSid),
        );
        let anyOtherFinished = false;
        for (const prevSid of prevOtherActiveIdsRef.current) {
          if (!nextOtherIds.has(prevSid)) {
            anyOtherFinished = true;
            break;
          }
        }
        prevOtherActiveIdsRef.current = nextOtherIds;
        if (anyOtherFinished) {
          refreshSessions();
        }
      })
      .catch(() => {
        // 静默忽略轮询网络抖动。
      });
  }, [refreshSessions]);

  const searchSessions = useCallback(
    (keyword: string) => {
      const normalized = keyword.trim();
      if (normalized === sessionSearchRef.current) return;
      sessionSearchRef.current = normalized;
      setSessionSearch(normalized);
      fetchSessionsFirstPage(normalized);
    },
    [fetchSessionsFirstPage],
  );

  const loadMoreSessions = useCallback(() => {
    const cursor = sessionsNextCursorRef.current;
    if (loadingMoreSessionsRef.current || !cursor) return;
    const seq = sessionsSeqRef.current;
    loadingMoreSessionsRef.current = true;
    setLoadingMoreSessions(true);
    setSessionsError(false);

    getChatSessionsCursor({
      cursor,
      size: SESSION_PAGE_SIZE,
      search: sessionSearchRef.current || undefined,
    })
      .then((page) => {
        if (seq !== sessionsSeqRef.current) return;
        setSessions((prev) => {
          const existing = new Set(prev.map((s) => s.sessionId));
          const fresh = page.records.filter((s) => !existing.has(s.sessionId));
          return fresh.length > 0 ? [...prev, ...fresh] : prev;
        });
        sessionsNextCursorRef.current = page.nextCursor;
        setSessionsHasMore(page.hasMore && !!page.nextCursor);
      })
      .catch(() => {
        if (seq !== sessionsSeqRef.current) return;
        setSessionsError(true);
      })
      .finally(() => {
        if (seq === sessionsSeqRef.current) {
          loadingMoreSessionsRef.current = false;
          setLoadingMoreSessions(false);
        }
      });
  }, []);

  const init = useCallback(() => {
    if (initedRef.current) return;
    initedRef.current = true;
    loadModels({ initial: true });
    fetchSessionsFirstPage(sessionSearchRef.current);
    syncActiveRuns();
  }, [loadModels, fetchSessionsFirstPage, syncActiveRuns]);

  const refreshModels = useCallback(() => {
    loadModels();
  }, [loadModels]);

  // 仅本地断开当前订阅/等待，严禁调用 chat/stop（切会话、新建会话、刷新/卸载、退出登录专用）。
  const detach = useCallback(() => {
    const ctrl = streamCtrlRef.current;
    if (ctrl) {
      clearCtrlTimers(ctrl);
      streamCtrlRef.current = null;
      ctrl.abort();
    }
    setStreaming(false);
    setStopping(false);
  }, []);

  // 主动 Stop 或跨标签页收到 event: stopped 后的统一清理：
  // 成对移除本轮预插的 USER + ASSISTANT 气泡，若 sessionDeleted=true 同步移出侧边栏并退回新会话态。
  const applyStoppedCleanup = useCallback(
    (opts: {
      sessionId: string | null;
      messageId?: string;
      parentMessageId?: string;
      sessionDeleted: boolean;
      fallbackAssistantKey?: string | null;
      fallbackUserKey?: string | null;
      /** 强制清理当前视图（用于非流式新建会话通过 activeRuns 定位到刚创建的 targetSid 时）。 */
      forceCleanCurrent?: boolean;
      fromRemoteTab?: boolean;
    }) => {
      const {
        sessionId: targetSid,
        messageId,
        parentMessageId,
        sessionDeleted,
        fallbackAssistantKey,
        fallbackUserKey,
        forceCleanCurrent,
        fromRemoteTab,
      } = opts;

      const isCurrentSession =
        Boolean(forceCleanCurrent) ||
        !targetSid ||
        targetSid === sessionIdRef.current;

      if (isCurrentSession) {
        if (sessionDeleted) {
          resetSessionView();
        } else {
          setMessages((prev) => {
            const assistantIdx = prev.findIndex(
              (m) =>
                (messageId &&
                  (m.messageId === messageId || m.key === messageId)) ||
                (fallbackAssistantKey && m.key === fallbackAssistantKey),
            );
            const removeIndices = new Set<number>();
            if (assistantIdx >= 0) {
              removeIndices.add(assistantIdx);
            }
            const userIdx = prev.findIndex(
              (m, idx) =>
                !removeIndices.has(idx) &&
                m.role === "user" &&
                ((parentMessageId &&
                  (m.messageId === parentMessageId ||
                    m.key === parentMessageId)) ||
                  (fallbackUserKey && m.key === fallbackUserKey)),
            );
            if (userIdx >= 0) {
              removeIndices.add(userIdx);
            } else if (
              assistantIdx > 0 &&
              prev[assistantIdx - 1]?.role === "user"
            ) {
              removeIndices.add(assistantIdx - 1);
            }
            if (removeIndices.size === 0) return prev;
            return prev.filter((_, i) => !removeIndices.has(i));
          });
        }
      }

      if (targetSid) {
        if (sessionDeleted) {
          setSessions((prev) => prev.filter((s) => s.sessionId !== targetSid));
        } else {
          markSessionGenerating(targetSid, false);
        }
        setActiveRuns((prev) => prev.filter((r) => r.sessionId !== targetSid));
      }

      if (fromRemoteTab) {
        toast.info("当前对话已停止生成");
      }
    },
    [resetSessionView, markSessionGenerating],
  );

  // 执行跨节点 chat/stop 清理（由用户点击停止钮或 pre-meta 延迟停止触发；流式与非流式共用）。
  const performStop = useCallback(
    async (ctrl: StreamController) => {
      let targetSid = ctrl.sessionId;
      let targetRunId = ctrl.runId;
      const fallbackAssistantKey = ctrl.assistantKey;
      const fallbackUserKey = ctrl.userKey;
      const fallbackMsgId = ctrl.assistantMessageId ?? undefined;
      const fallbackAskId = ctrl.askMessageId ?? undefined;
      const prevActiveIds = ctrl.prevActiveSessionIds;
      const isNonStreamNew = Boolean(ctrl.isNonStream && !targetSid);
      const seqAtStop = messagesSeqRef.current;

      // 先本地断流/中止同步等待，避免停止期间继续渲染增量或弹出「对话已停止生成」错误。
      detach();

      // 非流式新会话尚未拿到 sessionId 时，尝试通过 activeRuns 定位刚预落库的新建会话。
      if (isNonStreamNew) {
        setStopping(true);
        try {
          const runs = await getActiveRuns();
          const hit = runs.find((r) => !prevActiveIds?.has(r.sessionId));
          if (hit) {
            targetSid = hit.sessionId;
            targetRunId = hit.runId;
          }
        } catch {
          // 查不到则走下方本地占位清理兜底。
        }
      }

      if (!targetSid) {
        setStopping(false);
        applyStoppedCleanup({
          sessionId: null,
          sessionDeleted: false,
          fallbackAssistantKey,
          fallbackUserKey,
          forceCleanCurrent: seqAtStop === messagesSeqRef.current,
        });
        return;
      }

      setStopping(true);
      try {
        const res = await chatStop({
          sessionId: targetSid,
          runId: targetRunId ?? undefined,
        });
        applyStoppedCleanup({
          sessionId: res?.sessionId || targetSid,
          messageId: res?.messageId || fallbackMsgId,
          parentMessageId: res?.parentMessageId || fallbackAskId,
          sessionDeleted: Boolean(res?.sessionDeleted),
          fallbackAssistantKey,
          fallbackUserKey,
          forceCleanCurrent:
            isNonStreamNew &&
            sessionIdRef.current === null &&
            seqAtStop === messagesSeqRef.current,
        });
        syncActiveRuns();
      } catch (err) {
        notifyApiError(err, "停止生成失败");
        // 停止失败时回拉当前会话最新消息，确保 UI 与服务端状态一致。
        if (sessionIdRef.current === targetSid) {
          void getChatMessagesCursor({
            sessionId: targetSid,
            size: MESSAGE_PAGE_SIZE,
          })
            .then((page) => {
              if (sessionIdRef.current !== targetSid) return;
              setMessages(page.records.map((m, i) => toUiMessage(m, `m-${i}`)));
            })
            .catch(() => {});
        }
        syncActiveRuns();
      } finally {
        setStopping(false);
      }
    },
    [detach, applyStoppedCleanup, syncActiveRuns],
  );

  // 统一流式订阅引擎（/chat、/chat/resume、/chat/retry 共用）：
  // 单活跃 SSE + 预落库 meta 即时落位 + 断线 1~2 次带 lastEventId 退避重连 + finished/stopped 闭环。
  const attachStream = useCallback(
    (opts: {
      sessionId: string | null;
      assistantKey: string;
      userKey: string | null;
      initialRunId?: string;
      initialAssistantMessageId?: string;
      initialAskMessageId?: string;
      startCall: (
        handlers: ChatStreamHandlers,
        sseOpts: SSEOptions,
      ) => () => void;
    }) => {
      detach();

      const token = ++streamTokenSeqRef.current;
      const ctrl: StreamController = {
        token,
        abort: () => {},
        reconnectTimer: null,
        stopTimeoutTimer: null,
        sessionId: opts.sessionId,
        runId: opts.initialRunId ?? null,
        askMessageId: opts.initialAskMessageId ?? null,
        assistantMessageId: opts.initialAssistantMessageId ?? null,
        assistantKey: opts.assistantKey,
        userKey: opts.userKey,
        lastEventId: undefined,
        stopRequested: false,
      };
      streamCtrlRef.current = ctrl;
      setStreaming(true);
      markSessionGenerating(opts.sessionId, true);

      let reconnectAttempt = 0;
      const isCurrent = () => streamCtrlRef.current?.token === token;

      const patchAssistant = (patch: (m: UiMessage) => UiMessage) => {
        setMessages((ms) =>
          ms.map((m) => (m.key === ctrl.assistantKey ? patch(m) : m)),
        );
      };

      const buildHandlers = (): ChatStreamHandlers => ({
        onEventId: (eventId) => {
          if (!isCurrent()) return;
          ctrl.lastEventId = eventId;
        },
        onMeta: (meta) => {
          if (!isCurrent()) return;
          clearCtrlTimers(ctrl);
          ctrl.sessionId = meta.sessionId;
          if (meta.runId) ctrl.runId = meta.runId;
          if (meta.messageId) ctrl.assistantMessageId = meta.messageId;
          if (meta.askMessageId) ctrl.askMessageId = meta.askMessageId;

          // 用户在收到 meta 前的极短窗口点击了停止：立即补发 chat/stop 避免孤儿后台任务。
          if (ctrl.stopRequested) {
            void performStop(ctrl);
            return;
          }

          // 预落库已完成：立即锁定 sessionId、同步存储并顶插侧边栏。
          sessionIdRef.current = meta.sessionId;
          saveLastChatSessionId(meta.sessionId);
          setSessionId(meta.sessionId);
          if (meta.title) setSessionTitle(meta.title);

          setMessages((ms) =>
            ms.map((m) => {
              if (ctrl.userKey && m.key === ctrl.userKey && meta.askMessageId) {
                return { ...m, messageId: meta.askMessageId };
              }
              if (m.key === ctrl.assistantKey) {
                return {
                  ...m,
                  messageId: meta.messageId || m.messageId,
                  parentMessageId: meta.askMessageId ?? m.parentMessageId,
                  runId: meta.runId ?? m.runId,
                  status: "STREAMING",
                  pending: true,
                };
              }
              return m;
            }),
          );

          const now = formatNowTime();
          setSessions((prev) => {
            const existing = prev.find((s) => s.sessionId === meta.sessionId);
            if (existing) {
              const updated: ChatSession = {
                ...existing,
                title: meta.title || existing.title,
                updateTime: now,
                generating: true,
              };
              return [
                updated,
                ...prev.filter((s) => s.sessionId !== meta.sessionId),
              ];
            }
            const created: ChatSession = {
              sessionId: meta.sessionId,
              title: meta.title || "新对话",
              createTime: now,
              updateTime: now,
              generating: true,
            };
            return [created, ...prev];
          });
        },
        onStatus: (status) => {
          if (!isCurrent()) return;
          const statusMsg = status.message.trim();
          if (!statusMsg) return;
          patchAssistant((m) => ({ ...m, statusText: statusMsg }));
        },
        onChunk: (chunk) => {
          if (!isCurrent()) return;
          reconnectAttempt = 0;
          if (!ctrl.sessionId && chunk.sessionId) {
            ctrl.sessionId = chunk.sessionId;
          }
          if (!ctrl.assistantMessageId && chunk.messageId) {
            ctrl.assistantMessageId = chunk.messageId;
          }
          const hasDelta = Boolean(chunk.content || chunk.reasonContent);
          patchAssistant((m) => ({
            ...m,
            messageId: chunk.messageId || m.messageId,
            content: m.content + (chunk.content ?? ""),
            reason: m.reason + (chunk.reasonContent ?? ""),
            statusText: hasDelta ? undefined : m.statusText,
          }));
        },
        onFinished: (fin) => {
          if (!isCurrent()) return;
          // 竞态已完工单帧：全量覆盖占位气泡（随后收到 [DONE] 收口）。
          patchAssistant((m) => ({
            ...m,
            messageId: fin.messageId || m.messageId,
            parentMessageId: fin.parentMessageId ?? m.parentMessageId,
            runId: fin.runId ?? m.runId,
            modelId: fin.modelId ?? m.modelId,
            content: fin.content ?? "",
            reason: fin.reasonContent ?? "",
            time: fin.createTime ?? m.time,
            status: "COMPLETED",
            statusText: undefined,
            error: undefined,
          }));
        },
        onStopped: (stopped) => {
          if (!isCurrent()) return;
          clearCtrlTimers(ctrl);
          streamCtrlRef.current = null;
          setStreaming(false);
          setStopping(false);
          applyStoppedCleanup({
            sessionId: stopped.sessionId || ctrl.sessionId,
            messageId:
              stopped.messageId || ctrl.assistantMessageId || undefined,
            parentMessageId:
              stopped.parentMessageId || ctrl.askMessageId || undefined,
            sessionDeleted: stopped.sessionDeleted,
            fallbackAssistantKey: ctrl.assistantKey,
            fallbackUserKey: ctrl.userKey,
            fromRemoteTab: true,
          });
          syncActiveRuns();
        },
        onDone: () => {
          if (!isCurrent()) return;
          clearCtrlTimers(ctrl);
          const finishedSid = ctrl.sessionId;
          streamCtrlRef.current = null;
          setStreaming(false);
          setStopping(false);
          // 保持 key 稳定，避免完成瞬间整条消息 remount 引发 Markdown/Mermaid 闪烁。
          patchAssistant((m) => ({
            ...m,
            pending: false,
            status: "COMPLETED",
            statusText: undefined,
            error: undefined,
          }));
          markSessionGenerating(finishedSid, false);
          refreshSessions();
          syncActiveRuns();
        },
        onError: (err) => {
          if (!isCurrent()) return;
          clearCtrlTimers(ctrl);

          // 网络/Watchdog 瞬断且后端任务已建立（有 sessionId & runId）：
          // 静默执行最多 2 次退避重连 chat/resume，带 lastEventId 断点续接。
          const isTransientNetwork =
            err instanceof ApiError && err.isNetworkError;
          if (
            isTransientNetwork &&
            ctrl.sessionId &&
            ctrl.runId &&
            reconnectAttempt < RECONNECT_DELAYS_MS.length
          ) {
            const delay = RECONNECT_DELAYS_MS[reconnectAttempt];
            reconnectAttempt += 1;
            patchAssistant((m) => ({
              ...m,
              statusText: `连接波动，正在重连（${reconnectAttempt}/${RECONNECT_DELAYS_MS.length}）…`,
            }));
            ctrl.reconnectTimer = setTimeout(() => {
              ctrl.reconnectTimer = null;
              if (!isCurrent() || !ctrl.sessionId) return;
              // 若尚未收到任何带 id 的事件，从 0-0 重放前清空内容防重复拼接。
              if (!ctrl.lastEventId) {
                patchAssistant((m) => ({
                  ...m,
                  content: "",
                  reason: "",
                }));
              }
              ctrl.abort = chatResume(
                {
                  sessionId: ctrl.sessionId,
                  runId: ctrl.runId ?? undefined,
                  lastEventId: ctrl.lastEventId,
                },
                buildHandlers(),
                { silentNetworkError: true },
              );
            }, delay);
            return;
          }

          const failedSid = ctrl.sessionId;
          streamCtrlRef.current = null;
          setStreaming(false);
          setStopping(false);

          const msg = getApiErrorMessage(err, "发送失败");
          patchAssistant((m) => ({
            ...m,
            pending: false,
            status: "FAILED",
            statusText: undefined,
            error: msg,
          }));
          notifyApiError(err, "发送失败");

          if (failedSid) {
            markSessionGenerating(failedSid, false);
            syncActiveRuns();
          }
        },
      });

      ctrl.abort = opts.startCall(buildHandlers(), {
        silentNetworkError: true,
      });
    },
    [
      detach,
      markSessionGenerating,
      performStop,
      applyStoppedCleanup,
      refreshSessions,
      syncActiveRuns,
    ],
  );

  // 非流式失败兜底回填：后端非流式报错时已预落库 USER + ASSISTANT(FAILED)，
  // 但同步 HttpResult(-1) 无 messageId，此处静默拉取最新记录补齐 messageId / sessionId，
  // 确保用户不刷新直接点「重试」时走 POST /ai/completions/chat/retry，避免重复插入用户提问。
  const reconcileNonStreamFailure = useCallback(
    async (opts: {
      sidAtSend: string | null;
      prevTopSessionId: string | null;
      assistantKey: string;
      userKey: string | null;
      seqAtSend: number;
    }): Promise<ReconciledFailure | null> => {
      const { sidAtSend, prevTopSessionId, assistantKey, userKey, seqAtSend } =
        opts;
      try {
        let targetSid = sidAtSend;
        let discoveredNewSession = false;

        if (!targetSid) {
          const page = await getChatSessionsCursor({ size: 5 });
          if (seqAtSend !== messagesSeqRef.current) return null;
          const top = page.records[0];
          if (top && top.sessionId !== prevTopSessionId) {
            targetSid = top.sessionId;
            discoveredNewSession = true;
          }
        }
        if (!targetSid) return null;

        const msgPage = await getChatMessagesCursor({
          sessionId: targetSid,
          size: 5,
        });
        if (seqAtSend !== messagesSeqRef.current) return null;
        const last = msgPage.records[msgPage.records.length - 1];
        if (
          !last ||
          !last.messageId ||
          normRole(last.role) !== "assistant" ||
          normStatus(last.status) !== "FAILED"
        ) {
          return null;
        }

        if (discoveredNewSession && !sessionIdRef.current) {
          sessionIdRef.current = targetSid;
          saveLastChatSessionId(targetSid);
          setSessionId(targetSid);
          refreshSessions();
        }

        setMessages((ms) =>
          ms.map((m) => {
            if (userKey && m.key === userKey && last.parentMessageId) {
              return { ...m, messageId: last.parentMessageId };
            }
            if (m.key === assistantKey) {
              return {
                ...m,
                messageId: last.messageId,
                parentMessageId: last.parentMessageId || m.parentMessageId,
                runId: last.runId || m.runId,
                modelId: last.modelId || m.modelId,
              };
            }
            return m;
          }),
        );

        return {
          sessionId: targetSid,
          messageId: last.messageId,
          parentMessageId: last.parentMessageId || undefined,
        };
      } catch {
        return null;
      }
    },
    [refreshSessions],
  );

  // 统一非流式执行引擎（chatOnce / chatRetryOnce 共用）：
  // 纳入 streamCtrlRef 统一管理 detach、主动 chat/stop、generating 同步与失败落库回填。
  const runNonStreamRequest = useCallback(
    (opts: {
      sessionId: string | null;
      assistantKey: string;
      userKey: string | null;
      initialAssistantMessageId?: string;
      initialAskMessageId?: string;
      errorFallback: string;
      needFailureReconcile?: boolean;
      execute: (signal: AbortSignal) => Promise<ChatMessage>;
    }) => {
      detach();

      const token = ++streamTokenSeqRef.current;
      const abortController = new AbortController();
      const sidAtSend = opts.sessionId;
      const prevTopSessionId = sessionsRef.current[0]?.sessionId ?? null;
      const seqAtSend = messagesSeqRef.current;

      const ctrl: StreamController = {
        token,
        abort: () => abortController.abort(),
        reconnectTimer: null,
        stopTimeoutTimer: null,
        sessionId: sidAtSend,
        runId: null,
        askMessageId: opts.initialAskMessageId ?? null,
        assistantMessageId: opts.initialAssistantMessageId ?? null,
        assistantKey: opts.assistantKey,
        userKey: opts.userKey,
        lastEventId: undefined,
        stopRequested: false,
        isNonStream: true,
        prevActiveSessionIds: sidAtSend
          ? undefined
          : new Set(activeRunsRef.current.map((r) => r.sessionId)),
      };
      streamCtrlRef.current = ctrl;
      setStreaming(true);
      markSessionGenerating(sidAtSend, true);

      const isCurrent = () => streamCtrlRef.current?.token === token;

      opts
        .execute(abortController.signal)
        .then((msg) => {
          if (!isCurrent()) return;
          streamCtrlRef.current = null;
          setStreaming(false);

          const resolvedSid = msg.sessionId || sidAtSend;
          if (!sidAtSend && resolvedSid) {
            sessionIdRef.current = resolvedSid;
            saveLastChatSessionId(resolvedSid);
            setSessionId(resolvedSid);
          }

          setMessages((ms) =>
            ms.map((m) => {
              if (opts.userKey && m.key === opts.userKey && msg.parentMessageId) {
                return { ...m, messageId: msg.parentMessageId };
              }
              if (m.key === opts.assistantKey) {
                return {
                  ...m,
                  pending: false,
                  status: "COMPLETED",
                  error: undefined,
                  statusText: undefined,
                  messageId: msg.messageId || m.messageId,
                  parentMessageId: msg.parentMessageId || m.parentMessageId,
                  runId: msg.runId || m.runId,
                  modelId: msg.modelId || m.modelId,
                  content: msg.content ?? "",
                  reason: msg.reasonContent ?? "",
                  time: msg.createTime ?? m.time,
                };
              }
              return m;
            }),
          );
          markSessionGenerating(resolvedSid, false);
          refreshSessions();
          syncActiveRuns();
        })
        .catch((err) => {
          if (
            !isCurrent() ||
            abortController.signal.aborted ||
            (err instanceof Error && err.name === "AbortError")
          ) {
            return;
          }
          streamCtrlRef.current = null;
          setStreaming(false);

          const errMsg = getApiErrorMessage(err, opts.errorFallback);
          setMessages((ms) =>
            ms.map((m) =>
              m.key === opts.assistantKey
                ? {
                    ...m,
                    pending: false,
                    status: "FAILED",
                    statusText: undefined,
                    error: errMsg,
                  }
                : m,
            ),
          );
          notifyApiError(err, opts.errorFallback);
          markSessionGenerating(sidAtSend, false);
          syncActiveRuns();

          if (opts.needFailureReconcile) {
            const promise = reconcileNonStreamFailure({
              sidAtSend,
              prevTopSessionId,
              assistantKey: opts.assistantKey,
              userKey: opts.userKey,
              seqAtSend,
            }).finally(() => {
              if (
                pendingReconcileRef.current?.assistantKey === opts.assistantKey
              ) {
                pendingReconcileRef.current = null;
              }
            });
            pendingReconcileRef.current = {
              assistantKey: opts.assistantKey,
              promise,
            };
          }
        });
    },
    [
      detach,
      markSessionGenerating,
      refreshSessions,
      syncActiveRuns,
      reconcileNonStreamFailure,
    ],
  );

  // 切换会话：仅 detach（不断后台生成）→ 拉最新 20 条 → 若末尾为 STREAMING 则清零占位并自动 chat/resume。
  const selectSession = useCallback(
    (
      sid: string,
      titleHint?: string,
      options?: { silentOnRestore?: boolean },
    ) => {
      detach();
      pendingReconcileRef.current = null;
      sessionIdRef.current = sid;
      saveLastChatSessionId(sid);
      setSessionId(sid);
      if (titleHint !== undefined) {
        setSessionTitle(titleHint || null);
      }
      const seq = ++messagesSeqRef.current;
      messagesNextCursorRef.current = undefined;
      loadingOlderRef.current = false;
      setLoadingOlderMessages(false);
      setHasOlderMessages(false);
      setOlderMessagesError(false);
      setLoadingMessages(true);

      getChatMessagesCursor({ sessionId: sid, size: MESSAGE_PAGE_SIZE })
        .then((page) => {
          if (seq !== messagesSeqRef.current) return;
          const mapped = page.records.map((m, i) => toUiMessage(m, `m-${i}`));
          const last = mapped[mapped.length - 1];
          const isStreamingTail =
            last?.role === "assistant" && last.status === "STREAMING";

          if (isStreamingTail && last) {
            // 不传 lastEventId 从 0-0 重放前先清零占位内容，避免与 5s 周期快照重复拼接。
            const resetLast: UiMessage = {
              ...last,
              content: "",
              reason: "",
              pending: true,
              status: "STREAMING",
              statusText: "正在恢复对话…",
            };
            const prevUser =
              mapped.length >= 2 && mapped[mapped.length - 2]?.role === "user"
                ? mapped[mapped.length - 2]
                : null;
            setMessages([...mapped.slice(0, -1), resetLast]);
            messagesNextCursorRef.current = page.nextCursor;
            setHasOlderMessages(page.hasMore && !!page.nextCursor);

            attachStream({
              sessionId: sid,
              assistantKey: resetLast.key,
              userKey: prevUser?.key ?? null,
              initialRunId: resetLast.runId,
              initialAssistantMessageId: resetLast.messageId,
              initialAskMessageId: resetLast.parentMessageId,
              startCall: (handlers, sseOpts) =>
                chatResume(
                  { sessionId: sid, runId: resetLast.runId },
                  handlers,
                  sseOpts,
                ),
            });
            return;
          }

          setMessages(mapped);
          messagesNextCursorRef.current = page.nextCursor;
          setHasOlderMessages(page.hasMore && !!page.nextCursor);
          markSessionGenerating(sid, false);
        })
        .catch((err) => {
          if (seq !== messagesSeqRef.current) return;
          if (options?.silentOnRestore) {
            // 恢复历史会话失败（如该空会话已被 Stop 删除）：静默退回新会话态。
            resetSessionView();
            return;
          }
          notifyApiError(err, "加载消息失败");
        })
        .finally(() => {
          if (seq === messagesSeqRef.current) setLoadingMessages(false);
        });
    },
    [detach, attachStream, markSessionGenerating, resetSessionView],
  );

  // 顶部上拉/点击加载更早消息：向头部拼接 [...older, ...prev]，按 key 去重兜底。
  const loadOlderMessages = useCallback(async (): Promise<boolean> => {
    const sid = sessionIdRef.current;
    const cursor = messagesNextCursorRef.current;
    if (!sid || !cursor || loadingOlderRef.current) return false;

    const seq = messagesSeqRef.current;
    loadingOlderRef.current = true;
    setLoadingOlderMessages(true);
    setOlderMessagesError(false);

    try {
      const page = await getChatMessagesCursor({
        sessionId: sid,
        cursor,
        size: MESSAGE_PAGE_SIZE,
      });
      if (seq !== messagesSeqRef.current) return false;
      const older = page.records.map((m, i) =>
        toUiMessage(m, `older-${seq}-${i}`),
      );
      setMessages((prev) => {
        const existing = new Set(prev.map((m) => m.key));
        const fresh = older.filter((m) => !existing.has(m.key));
        return fresh.length > 0 ? [...fresh, ...prev] : prev;
      });
      messagesNextCursorRef.current = page.nextCursor;
      setHasOlderMessages(page.hasMore && !!page.nextCursor);
      return true;
    } catch (err) {
      if (seq === messagesSeqRef.current) {
        setOlderMessagesError(true);
        notifyApiError(err, "加载更早消息失败");
      }
      return false;
    } finally {
      if (seq === messagesSeqRef.current) {
        loadingOlderRef.current = false;
        setLoadingOlderMessages(false);
      }
    }
  }, []);

  // 新建会话：仅 detach（不中止后台正在跑的旧会话）。
  const newSession = useCallback(() => {
    detach();
    resetSessionView();
  }, [detach, resetSessionView]);

  // 主动停止生成（仅点停止钮调用）：调用 chat/stop 取消上游 + 清理本轮预插记录（流式与非流式统一）。
  const stop = useCallback(() => {
    if (stopping) return;
    const ctrl = streamCtrlRef.current;
    if (!ctrl) {
      detach();
      return;
    }
    if (ctrl.isNonStream) {
      void performStop(ctrl);
      return;
    }
    if (!ctrl.sessionId) {
      // 尚未收到首帧 event: meta 的极短窗口：标记待停，meta 到达立即补发 chat/stop。
      ctrl.stopRequested = true;
      setStopping(true);
      ctrl.stopTimeoutTimer = setTimeout(() => {
        if (streamCtrlRef.current?.token === ctrl.token && !ctrl.sessionId) {
          void performStop(ctrl);
        }
      }, 5_000);
      return;
    }
    void performStop(ctrl);
  }, [stopping, detach, performStop]);

  // 发起新对话 / 阶段 1 失败重发。
  const executeNewChatRequest = useCallback(
    (
      text: string,
      files: ChatFileInfo[] | undefined,
      userKey: string,
      assistantKey: string,
    ) => {
      const fileIds = files?.length ? files.map((f) => f.id) : undefined;
      lastRequestRef.current = { content: text, files };
      const sidAtSend = sessionIdRef.current;

      if (!stream) {
        runNonStreamRequest({
          sessionId: sidAtSend,
          assistantKey,
          userKey,
          errorFallback: "发送失败",
          needFailureReconcile: true,
          execute: (signal) =>
            chatOnce(
              {
                modelId,
                sessionId: sidAtSend ?? undefined,
                content: text,
                fileIds,
              },
              { signal },
            ),
        });
        return;
      }

      attachStream({
        sessionId: sidAtSend,
        assistantKey,
        userKey,
        startCall: (handlers, sseOpts) =>
          chatStream(
            {
              modelId,
              sessionId: sidAtSend ?? undefined,
              content: text,
              fileIds,
            },
            handlers,
            sseOpts,
          ),
      });
    },
    [modelId, stream, runNonStreamRequest, attachStream],
  );

  const send = useCallback(
    (content: string, files?: ChatFileInfo[]) => {
      const text = content.trim();
      if (!text || streaming || stopping || !modelId) return;

      const stamp = Date.now();
      const userKey = `u-${stamp}-${Math.random().toString(36).slice(2, 6)}`;
      const assistantKey = `s-${stamp}-${Math.random().toString(36).slice(2, 6)}`;

      setMessages((ms) => [
        ...ms,
        {
          key: userKey,
          role: "user",
          content: text,
          reason: "",
          time: null,
          files,
        },
        {
          key: assistantKey,
          role: "assistant",
          content: "",
          reason: "",
          time: null,
          status: "STREAMING",
          modelId,
          pending: true,
        },
      ]);
      executeNewChatRequest(text, files, userKey, assistantKey);
    },
    [modelId, streaming, stopping, executeNewChatRequest],
  );

  // 原地重试当前会话末尾失败的助手消息：
  // - 已预落库（存在服务端 messageId）：调 POST /ai/completions/chat/retry，复用原 USER 与附件，支持切换模型；
  // - 阶段 1 未落库失败（无 messageId）：沿用原样重发 POST /ai/completions/chat 兜底。
  const retry = useCallback(
    (failedKey?: string) => {
      if (streaming || stopping || !modelId) return;
      const idx = failedKey
        ? messages.findIndex((m) => m.key === failedKey)
        : messages.length - 1;
      const failedMsg = idx >= 0 ? messages[idx] : undefined;
      const userMsg =
        idx > 0 && messages[idx - 1]?.role === "user"
          ? messages[idx - 1]
          : undefined;

      const runRetryWithResolved = (
        targetSid: string | null,
        targetMessageId: string | undefined,
        parentMessageId: string | undefined,
      ) => {
        // 分支 1：后端已落库的 FAILED 助手消息 → 走 POST /ai/completions/chat/retry
        if (failedMsg && targetMessageId && targetSid) {
          const assistantKey = failedMsg.key;
          const userKey = userMsg?.key ?? null;

          setMessages((ms) =>
            ms.map((m) =>
              m.key === assistantKey
                ? {
                    ...m,
                    content: "",
                    reason: "",
                    error: undefined,
                    status: "STREAMING",
                    statusText: undefined,
                    messageId: targetMessageId,
                    parentMessageId: parentMessageId ?? m.parentMessageId,
                    modelId,
                    pending: true,
                  }
                : m,
            ),
          );

          if (!stream) {
            runNonStreamRequest({
              sessionId: targetSid,
              assistantKey,
              userKey,
              initialAssistantMessageId: targetMessageId,
              initialAskMessageId: parentMessageId,
              errorFallback: "重试失败",
              execute: (signal) =>
                chatRetryOnce(
                  {
                    sessionId: targetSid,
                    messageId: targetMessageId,
                    modelId,
                  },
                  { signal },
                ),
            });
            return;
          }

          attachStream({
            sessionId: targetSid,
            assistantKey,
            userKey,
            initialAssistantMessageId: targetMessageId,
            initialAskMessageId: parentMessageId,
            startCall: (handlers, sseOpts) =>
              chatRetryStream(
                {
                  sessionId: targetSid,
                  messageId: targetMessageId,
                  modelId,
                },
                handlers,
                sseOpts,
              ),
          });
          return;
        }

        // 分支 2：阶段 1 未落库失败（无服务端 messageId）→ 复用原用户气泡重新发 /chat
        const text = (
          userMsg?.content ??
          lastRequestRef.current?.content ??
          ""
        ).trim();
        const files = userMsg ? userMsg.files : lastRequestRef.current?.files;
        if (!text) return;

        const assistantKey = `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const userKey = userMsg?.key ?? `u-${Date.now()}`;
        const placeholder: UiMessage = {
          key: assistantKey,
          role: "assistant",
          content: "",
          reason: "",
          time: null,
          status: "STREAMING",
          modelId,
          pending: true,
        };

        if (failedMsg && idx === messages.length - 1) {
          setMessages((ms) =>
            ms.map((m, i) => (i === ms.length - 1 ? placeholder : m)),
          );
        } else {
          send(text, files);
          return;
        }

        executeNewChatRequest(text, files, userKey, assistantKey);
      };

      // 若非流式失败后的静默 messageId 回填仍在进行，先等其完成再决策，避免竞态重发重复提问。
      const pendingReconcile = pendingReconcileRef.current;
      if (
        failedMsg &&
        !failedMsg.messageId &&
        pendingReconcile &&
        pendingReconcile.assistantKey === failedMsg.key
      ) {
        const seqAtClick = messagesSeqRef.current;
        void pendingReconcile.promise.then((resolved) => {
          if (seqAtClick !== messagesSeqRef.current) return;
          runRetryWithResolved(
            resolved?.sessionId ?? sessionIdRef.current,
            resolved?.messageId ?? failedMsg.messageId,
            resolved?.parentMessageId ?? failedMsg.parentMessageId,
          );
        });
        return;
      }

      runRetryWithResolved(
        sessionIdRef.current,
        failedMsg?.messageId,
        failedMsg?.parentMessageId,
      );
    },
    [
      messages,
      streaming,
      stopping,
      modelId,
      stream,
      runNonStreamRequest,
      attachStream,
      executeNewChatRequest,
      send,
    ],
  );

  // 标签页切回前台时同步一次活跃任务状态。
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible" && initedRef.current) {
        syncActiveRuns();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [syncActiveRuns]);

  // 仅当存在「非当前查看会话」后台生成中时启动低频轮询（9s），无后台任务立即停表。
  const hasOtherActiveRun =
    activeRuns.some((r) => r.sessionId !== sessionId) ||
    sessions.some((s) => Boolean(s.generating) && s.sessionId !== sessionId);

  useEffect(() => {
    if (!hasOtherActiveRun) return;
    const iv = setInterval(() => {
      syncActiveRuns();
    }, ACTIVE_RUNS_POLL_INTERVAL_MS);
    return () => clearInterval(iv);
  }, [hasOtherActiveRun, syncActiveRuns]);

  return {
    init,
    channels,
    models,
    modelId,
    setModelId,
    loadingModels,
    refreshModels,
    sessions,
    sessionSearch,
    loadingSessions,
    loadingMoreSessions,
    sessionsHasMore,
    sessionsError,
    refreshSessions,
    searchSessions,
    loadMoreSessions,
    activeRuns,
    sessionId,
    sessionTitle,
    messages,
    loadingMessages,
    loadingOlderMessages,
    hasOlderMessages,
    olderMessagesError,
    loadOlderMessages,
    streaming,
    stopping,
    stream,
    setStream,
    send,
    retry,
    stop,
    detach,
    newSession,
    selectSession,
  };
}

"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import {
  chatOnce,
  chatStream,
  getChatChannelsWithModels,
  getChatMessagesCursor,
  getChatSessionsCursor,
} from "@/lib/api/aiChat";
import { getApiErrorMessage, notifyApiError } from "@/lib/api";
import { getDefaultModelSettings } from "@/lib/api/aiModel";
import type {
  ChatChannel,
  ChatFileInfo,
  ChatMessage,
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
  /** 附件（用户消息的图片/文档，用于气泡内联展示）。 */
  files?: ChatFileInfo[];
  /** 请求失败原因（assistant 消息；与已生成的部分 content/reason 并存）。 */
  error?: string;
  /** 流式等待阶段的实时提示文案（如读取附件、解析文档、等待模型响应）。 */
  statusText?: string;
  /** 流式中的 assistant 消息（未完成）。 */
  pending?: boolean;
}

const SESSION_PAGE_SIZE = 20;
const MESSAGE_PAGE_SIZE = 20;

// 后端 role 大写 -> 前端小写；空/未知归 assistant。
function normRole(role: string | null | undefined): ChatRole {
  const r = (role ?? "").toLowerCase();
  return r === "user" || r === "system" || r === "tool" ? r : "assistant";
}

function toUiMessage(m: ChatMessage, fallbackKey: string): UiMessage {
  return {
    key: m.messageId || (m.id != null ? `id-${m.id}` : fallbackKey),
    role: normRole(m.role),
    content: m.content ?? "",
    reason: m.reasonContent ?? "",
    time: m.createTime ?? null,
    files: m.files ?? undefined,
  };
}

// AI 会话状态机：模型 / 游标会话列表（支持服务端搜索）/ 游标历史消息（上拉加载更早）/ 流式对话。
// sessionId=null 表示未建（首发 /chat 后端自动建）。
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
  // 流式/非流式偏好，localStorage 持久化（默认流式）。惰性初始化避免 effect 同步 setState；
  // window 仅在客户端（组件已 useMounted 守卫）访问。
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

  const abortRef = useRef<(() => void) | null>(null);
  // 最后一次发送的入参：失败卡片的「重试」按它原样重发。
  const lastRequestRef = useRef<{ content: string; files?: ChatFileInfo[] } | null>(null);

  // 懒加载：首挂不拉取，首次打开面板或进 /chat 时由外部调 init()（initedRef 保证只拉一次）。
  const initedRef = useRef(false);
  const loadingModelsRef = useRef(false);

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
        // 若当前选中会话在新列表中，顺带同步标题（如首轮对话后后端自动生成了标题）。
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
  }, [loadModels, fetchSessionsFirstPage]);

  const refreshModels = useCallback(() => {
    loadModels();
  }, [loadModels]);

  // 切换会话：游标首屏拉最新 20 条（后端已反转为由旧到新正序）。
  const selectSession = useCallback((sid: string, titleHint?: string) => {
    abortRef.current?.();
    abortRef.current = null;
    setStreaming(false);
    sessionIdRef.current = sid;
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
        setMessages(page.records.map((m, i) => toUiMessage(m, `m-${i}`)));
        messagesNextCursorRef.current = page.nextCursor;
        setHasOlderMessages(page.hasMore && !!page.nextCursor);
      })
      .catch((err) => {
        if (seq !== messagesSeqRef.current) return;
        notifyApiError(err, "加载消息失败");
      })
      .finally(() => {
        if (seq === messagesSeqRef.current) setLoadingMessages(false);
      });
  }, []);

  // 顶部上拉/点击加载更早消息：向头部拼接 [...older, ...prev]，按 messageId 去重兜底。
  // nextCursor 编码的是当前页最旧一条消息的主键 id，用户续聊产生新消息不影响原游标。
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

  const newSession = useCallback(() => {
    abortRef.current?.();
    abortRef.current = null;
    messagesSeqRef.current++;
    messagesNextCursorRef.current = undefined;
    loadingOlderRef.current = false;
    sessionIdRef.current = null;
    setStreaming(false);
    setSessionId(null);
    setSessionTitle(null);
    setMessages([]);
    setLoadingMessages(false);
    setLoadingOlderMessages(false);
    setHasOlderMessages(false);
    setOlderMessagesError(false);
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.();
    abortRef.current = null;
    setStreaming(false);
    // 把流式消息落为完成态（同时改掉 "streaming" 固定 key——否则下次 send 再插一条
    // key==="streaming"，onChunk 会同时往两条追加、onError 会误删这条已停的旧消息）。
    setMessages((ms) =>
      ms.map((m) =>
        m.pending
          ? { ...m, pending: false, statusText: undefined, key: `a-${Date.now()}` }
          : m,
      ),
    );
  }, []);

  const executeRequest = useCallback(
    (text: string, files?: ChatFileInfo[]) => {
      // 附件只传 id（选中时已上传完成）；空数组不传字段。
      const fileIds = files?.length ? files.map((f) => f.id) : undefined;
      lastRequestRef.current = { content: text, files };
      setStreaming(true);

      const sidAtSend = sessionIdRef.current;

      // 失败不落空：把占位的 assistant 消息落成「失败态」（保留流式已生成的部分内容），
      // 对话里永久可见（toast 几秒就消失，用户感知不到）；普通业务错同步弹 toast（已全局处理的 401/429/500 自动跳过防双弹）。
      const failInto = (err: unknown, fallback = "发送失败") => {
        const msg = getApiErrorMessage(err, fallback);
        setMessages((ms) =>
          ms.map((m) =>
            m.key === "streaming"
              ? {
                  ...m,
                  pending: false,
                  statusText: undefined,
                  key: `e-${Date.now()}`,
                  error: msg,
                }
              : m,
          ),
        );
        notifyApiError(err, fallback);
      };

      // 非流式：一次性返回完整消息（chatOnce 走 api.post，自动 token/401/ApiError）。
      if (!stream) {
        chatOnce({
          modelId,
          sessionId: sidAtSend ?? undefined,
          content: text,
          fileIds,
        })
          .then((msg) => {
            if (!sidAtSend && msg.sessionId) {
              sessionIdRef.current = msg.sessionId;
              setSessionId(msg.sessionId);
            }
            setMessages((ms) =>
              ms.map((m) =>
                m.key === "streaming"
                  ? {
                      ...m,
                      pending: false,
                      key: msg.messageId || `a-${Date.now()}`,
                      content: msg.content ?? "",
                      reason: msg.reasonContent ?? "",
                      time: msg.createTime ?? null,
                    }
                  : m,
              ),
            );
            refreshSessions();
          })
          .catch((err) => {
            failInto(err, "发送失败");
          })
          .finally(() => setStreaming(false));
        return;
      }

      // 新会话的 sessionId 仅在收到 [DONE]（后端已完成事务落库）后才锁定到当前会话态，
      // 避免首轮失败/中止后重试带着未落库的 sessionId 触发「会话无效」。
      let pendingNewSessionId: string | null = null;

      abortRef.current = chatStream(
        {
          modelId,
          sessionId: sidAtSend ?? undefined,
          content: text,
          fileIds,
        },
        {
          onMeta: (meta) => {
            if (!meta.sessionId) return;
            if (meta.isNewSession || !sidAtSend) {
              pendingNewSessionId = meta.sessionId;
            } else {
              sessionIdRef.current = meta.sessionId;
              setSessionId(meta.sessionId);
            }
          },
          onStatus: (status) => {
            const statusMsg = status.message.trim();
            if (!statusMsg) return;
            setMessages((ms) =>
              ms.map((m) =>
                m.key === "streaming" ? { ...m, statusText: statusMsg } : m,
              ),
            );
          },
          onChunk: (chunk) => {
            // 新会话同样暂存 sessionId，待 [DONE] 后统一锁定。
            if (!sidAtSend && chunk.sessionId) {
              pendingNewSessionId = chunk.sessionId;
            }
            const hasDelta = Boolean(chunk.content || chunk.reasonContent);
            setMessages((ms) =>
              ms.map((m) =>
                m.key === "streaming"
                  ? {
                      ...m,
                      content: m.content + (chunk.content ?? ""),
                      reason: m.reason + (chunk.reasonContent ?? ""),
                      statusText: hasDelta ? undefined : m.statusText,
                    }
                  : m,
              ),
            );
          },
          onDone: () => {
            abortRef.current = null;
            setStreaming(false);
            if (!sidAtSend && pendingNewSessionId) {
              sessionIdRef.current = pendingNewSessionId;
              setSessionId(pendingNewSessionId);
            }
            setMessages((ms) =>
              ms.map((m) =>
                m.key === "streaming"
                  ? {
                      ...m,
                      pending: false,
                      statusText: undefined,
                      key: `a-${Date.now()}`,
                    }
                  : m,
              ),
            );
            refreshSessions(); // 新会话/标题落库后刷新会话首屏
          },
          onError: (err) => {
            abortRef.current = null;
            setStreaming(false);
            failInto(err, "发送失败");
          },
        },
      );
    },
    [modelId, stream, refreshSessions],
  );

  const send = useCallback(
    (content: string, files?: ChatFileInfo[]) => {
      const text = content.trim();
      if (!text || streaming || !modelId) return;

      // 本地先插 user + 流式 assistant 占位。
      setMessages((ms) => [
        ...ms,
        {
          key: `u-${Date.now()}-${ms.length}`,
          role: "user",
          content: text,
          reason: "",
          time: null,
          files,
        },
        {
          key: "streaming",
          role: "assistant",
          content: "",
          reason: "",
          time: null,
          pending: true,
        },
      ]);
      executeRequest(text, files);
    },
    [modelId, streaming, executeRequest],
  );

  // 重试失败的问答（后端按一对问答落库，失败的不会保存记录）：
  // 复用原 user 气泡并将对应失败的 assistant 原地重置为流式占位，不再新增重复消息；
  // 若用户重试的是更早之前的失败问答，则把该未落库问答对移至末尾重发，与后端顺序保持一致。
  const retry = useCallback(
    (failedKey?: string) => {
      if (streaming || !modelId) return;
      const idx = failedKey
        ? messages.findIndex((m) => m.key === failedKey)
        : messages.length - 1;
      const failedMsg = idx >= 0 ? messages[idx] : undefined;
      const userMsg =
        idx > 0 && messages[idx - 1]?.role === "user"
          ? messages[idx - 1]
          : undefined;

      const text = (userMsg?.content ?? lastRequestRef.current?.content ?? "").trim();
      const files = userMsg ? userMsg.files : lastRequestRef.current?.files;
      if (!text) return;

      const placeholder: UiMessage = {
        key: "streaming",
        role: "assistant",
        content: "",
        reason: "",
        time: null,
        pending: true,
      };

      if (failedMsg && idx === messages.length - 1) {
        setMessages((ms) =>
          ms.map((m, i) => (i === ms.length - 1 ? placeholder : m)),
        );
      } else if (failedMsg && userMsg) {
        setMessages((ms) => [
          ...ms.filter((m) => m.key !== userMsg.key && m.key !== failedMsg.key),
          userMsg,
          placeholder,
        ]);
      } else {
        send(text, files);
        return;
      }

      executeRequest(text, files);
    },
    [messages, streaming, modelId, executeRequest, send],
  );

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
    sessionId,
    sessionTitle,
    messages,
    loadingMessages,
    loadingOlderMessages,
    hasOlderMessages,
    olderMessagesError,
    loadOlderMessages,
    streaming,
    stream,
    setStream,
    send,
    retry,
    stop,
    newSession,
    selectSession,
  };
}

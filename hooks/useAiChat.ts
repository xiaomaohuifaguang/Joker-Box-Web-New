"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import {
  chatOnce,
  chatStream,
  getChatChannelsWithModels,
  getChatMessages,
  getChatSessions,
} from "@/lib/api/aiChat";
import { getApiErrorMessage, notifyApiError } from "@/lib/api";
import { getDefaultModelSettings } from "@/lib/api/aiModel";
import type { ChatChannel, ChatFileInfo, ChatModel, ChatRole, ChatSession } from "@/types";

export interface UiMessage {
  key: string;
  role: ChatRole;
  content: string;
  reason: string;
  time: string | null;
  /** 附件（用户消息的图片，用于气泡内联缩略图）。 */
  files?: ChatFileInfo[];
  /** 请求失败原因（assistant 消息；与已生成的部分 content/reason 并存）。 */
  error?: string;
  /** 流式中的 assistant 消息（未完成）。 */
  pending?: boolean;
}

// 后端 role 大写 -> 前端小写；空/未知归 assistant。
function normRole(role: string | null | undefined): ChatRole {
  const r = (role ?? "").toLowerCase();
  return r === "user" || r === "system" || r === "tool" ? r : "assistant";
}

// AI 会话状态机：模型/会话/消息/流式。sessionId=null 表示未建（首发 /chat 后端自动建）。
export function useAiChat() {
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const models: ChatModel[] = channels.flatMap((channel) => channel.models ?? []);
  const [modelId, setModelId] = useState("");
  const [loadingModels, setLoadingModels] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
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
  const [loadingMessages, setLoadingMessages] = useState(false);
  const abortRef = useRef<(() => void) | null>(null);
  // 最后一次发送的入参：失败卡片的「重试」按它原样重发。
  const lastRequestRef = useRef<{ content: string; files?: ChatFileInfo[] } | null>(null);

  // 懒加载：首挂不拉取，首次打开面板时由外部调 init()（initedRef 保证只拉一次）。
  // 拉渠道模型 + 默认模型配置 + 会话列表。优先保留当前有效选中项；否则选 CHAT 默认模型，
  // 未配置/不可用/默认配置加载失败时回退首个可用模型。渠道模型失败需提示（否则 send 被静默禁用）。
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

  const init = useCallback(() => {
    if (initedRef.current) return;
    initedRef.current = true;
    loadModels({ initial: true });
    getChatSessions()
      .then(setSessions)
      .catch(() => {});
  }, [loadModels]);

  const refreshModels = useCallback(() => {
    loadModels();
  }, [loadModels]);

  const refreshSessions = useCallback(() => {
    getChatSessions().then(setSessions).catch(() => {});
  }, []);

  const selectSession = useCallback((sid: string) => {
    abortRef.current?.();
    setStreaming(false);
    setSessionId(sid);
    setLoadingMessages(true);
    getChatMessages(sid)
      .then((list) => {
        setMessages(
          list.map((m, i) => ({
            key: m.messageId || `m-${i}`,
            role: normRole(m.role),
            content: m.content ?? "",
            reason: m.reasonContent ?? "",
            time: m.createTime ?? null,
            files: m.files ?? undefined,
          })),
        );
      })
      .catch((err) => notifyApiError(err, "加载消息失败"))
      .finally(() => setLoadingMessages(false));
  }, []);

  const newSession = useCallback(() => {
    abortRef.current?.();
    setStreaming(false);
    setSessionId(null);
    setMessages([]);
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.();
    abortRef.current = null;
    setStreaming(false);
    // 把流式消息落为完成态（同时改掉 "streaming" 固定 key——否则下次 send 再插一条
    // key==="streaming"，onChunk 会同时往两条追加、onError 会误删这条已停的旧消息）。
    setMessages((ms) =>
      ms.map((m) =>
        m.pending ? { ...m, pending: false, key: `a-${Date.now()}` } : m,
      ),
    );
  }, []);

  const executeRequest = useCallback(
    (text: string, files?: ChatFileInfo[]) => {
      // 附件只传 id（选中时已上传完成）；空数组不传字段。
      const fileIds = files?.length ? files.map((f) => f.id) : undefined;
      lastRequestRef.current = { content: text, files };
      setStreaming(true);

      const sidAtSend = sessionId;

      // 失败不落空：把占位的 assistant 消息落成「失败态」（保留流式已生成的部分内容），
      // 对话里永久可见（toast 几秒就消失，用户感知不到）；普通业务错同步弹 toast（已全局处理的 401/429/500 自动跳过防双弹）。
      const failInto = (err: unknown, fallback = "发送失败") => {
        const msg = getApiErrorMessage(err, fallback);
        setMessages((ms) =>
          ms.map((m) =>
            m.key === "streaming"
              ? { ...m, pending: false, key: `e-${Date.now()}`, error: msg }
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
            if (!sidAtSend && msg.sessionId) setSessionId(msg.sessionId);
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

      abortRef.current = chatStream(
        {
          modelId,
          sessionId: sidAtSend ?? undefined,
          content: text,
          fileIds,
        },
        {
          onChunk: (chunk) => {
            // 隐式建会话：首帧带回新 sessionId。
            if (!sidAtSend && chunk.sessionId) setSessionId(chunk.sessionId);
            setMessages((ms) =>
              ms.map((m) =>
                m.key === "streaming"
                  ? {
                      ...m,
                      content: m.content + (chunk.content ?? ""),
                      reason: m.reason + (chunk.reasonContent ?? ""),
                    }
                  : m,
              ),
            );
          },
          onDone: () => {
            abortRef.current = null;
            setStreaming(false);
            setMessages((ms) =>
              ms.map((m) =>
                m.key === "streaming"
                  ? { ...m, pending: false, key: `a-${Date.now()}` }
                  : m,
              ),
            );
            refreshSessions(); // 新会话/标题落库后刷新会话列表
          },
          onError: (err) => {
            abortRef.current = null;
            setStreaming(false);
            failInto(err, "发送失败");
          },
        },
      );
    },
    [modelId, sessionId, stream, refreshSessions],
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
    sessionId,
    messages,
    streaming,
    stream,
    setStream,
    loadingMessages,
    send,
    retry,
    stop,
    newSession,
    selectSession,
    refreshSessions,
  };
}

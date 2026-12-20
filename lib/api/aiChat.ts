import { api, ApiError, SUCCESS_CODE } from "@/lib/api";
import { saveBlob } from "@/lib/api/fetch";
import { getToken } from "@/lib/auth";
import { env } from "@/lib/env";
import { streamSSE, type SSEMessage, type SSEOptions } from "@/lib/sse";
import type {
  ChatActiveRun,
  ChatChannel,
  ChatFileInfo,
  ChatMessage,
  ChatMessageCursorParam,
  ChatMessagePageParam,
  ChatRequestParam,
  ChatResumeParam,
  ChatRetryParam,
  ChatSession,
  ChatSessionCursorParam,
  ChatSessionPageParam,
  ChatStopParam,
  ChatStopResult,
  ChatStreamFinished,
  ChatStreamMeta,
  ChatStreamStatus,
  ChatStreamStopped,
  CursorPage,
  Page,
} from "@/types";

// AI 会话接口（/ai/completions/*）。非流式走 api.*；流式 /chat 走 streamSSE（lib/sse.ts）；
// fileUpload/fileDownload 经 api.upload / api.blob 复用统一错误解析与全局异常处理。

const BASE = env.apiBase;

/** 可用聊天渠道及模型：GET /ai/completions/channelsWithModels，无参。 */
export async function getChatChannelsWithModels(): Promise<ChatChannel[]> {
  const { data } = await api.get<ChatChannel[]>("/ai/completions/channelsWithModels");
  return data ?? [];
}

/** 分页查询会话列表：POST /ai/completions/sessions。 */
export async function getChatSessions(
  param: ChatSessionPageParam = {},
): Promise<Page<ChatSession>> {
  const { data } = await api.post<Page<ChatSession>>("/ai/completions/sessions", {
    body: {
      current: param.current,
      size: param.size,
      search: param.search || undefined,
    },
  });
  return data;
}

/** 游标分页查询会话列表：POST /ai/completions/sessions/cursorPage（首次省略 cursor）。 */
export async function getChatSessionsCursor(
  param: ChatSessionCursorParam = {},
): Promise<CursorPage<ChatSession>> {
  const { data } = await api.post<CursorPage<ChatSession>>(
    "/ai/completions/sessions/cursorPage",
    {
      body: {
        cursor: param.cursor || undefined,
        size: param.size ?? 20,
        search: param.search || undefined,
      },
    },
  );
  return {
    records: data?.records ?? [],
    hasMore: !!data?.hasMore,
    nextCursor: data?.nextCursor || undefined,
    size: data?.size ?? param.size ?? 20,
  };
}

/** 分页查询会话消息：POST /ai/completions/messages（页间倒序、页内正序）。 */
export async function getChatMessages(
  param: ChatMessagePageParam,
): Promise<Page<ChatMessage>> {
  const { data } = await api.post<Page<ChatMessage>>("/ai/completions/messages", {
    body: {
      sessionId: param.sessionId,
      current: param.current,
      size: param.size,
      search: param.search || undefined,
    },
  });
  return data;
}

/** 游标分页查询会话消息：POST /ai/completions/messages/cursorPage（最新倒序截断后正序返回）。 */
export async function getChatMessagesCursor(
  param: ChatMessageCursorParam,
): Promise<CursorPage<ChatMessage>> {
  const { data } = await api.post<CursorPage<ChatMessage>>(
    "/ai/completions/messages/cursorPage",
    {
      body: {
        sessionId: param.sessionId,
        cursor: param.cursor || undefined,
        size: param.size ?? 20,
        search: param.search || undefined,
      },
    },
  );
  return {
    records: data?.records ?? [],
    hasMore: !!data?.hasMore,
    nextCursor: data?.nextCursor || undefined,
    size: data?.size ?? param.size ?? 20,
  };
}

/** 非流式聊天：POST /ai/completions/chat（stream=false），返回完整 ChatMessage。 */
export async function chatOnce(
  param: Omit<ChatRequestParam, "stream">,
  opts?: { signal?: AbortSignal },
): Promise<ChatMessage> {
  const { data } = await api.post<ChatMessage>("/ai/completions/chat", {
    body: { ...param, stream: false },
    signal: opts?.signal,
  });
  return data;
}

export interface ChatStreamHandlers {
  /** 每帧携带的 SSE 事件 ID（Redis Stream Entry ID，供断线续传记录 lastEventId）。 */
  onEventId?: (eventId: string) => void;
  /** 建连首帧元信息（event: meta，精简裸 JSON；预落库已完成）。 */
  onMeta?: (meta: ChatStreamMeta) => void;
  /** 耗时阶段状态提示（event: status，精简裸 JSON）。 */
  onStatus?: (status: ChatStreamStatus) => void;
  /** 每个增量帧（已 JSON.parse 的 HttpResult<ChatMessage>，data 为增量片段）。 */
  onChunk: (chunk: Partial<ChatMessage>) => void;
  /** 竞态已完工单帧（event: finished，精简裸 JSON，前端全量覆盖占位气泡，随后收到 [DONE]）。 */
  onFinished?: (finished: ChatStreamFinished) => void;
  /** 主动停止广播帧（event: stopped，精简裸 JSON；收尾后不再触发 onDone / onError）。 */
  onStopped?: (stopped: ChatStreamStopped) => void;
  /** 仅收到 [DONE] 结束帧时回调（正常完成）。 */
  onDone: () => void;
  /** 流前失败、流内错误帧、超时、网络中断或未收到 [DONE] 提前 EOF 时回调。 */
  onError: (err: Error) => void;
}

/**
 * 统一 AI 对话 SSE 订阅管道（供 /chat、/chat/resume、/chat/retry 共用）。
 * - 阶段 1（流建立前失败）：由 streamSSE 按 HttpResult JSON 解析并回调 onError(ApiError)。
 * - 阶段 2（流建立后）：
 *   - 解析 id: 行并通过 onEventId 透出 lastEventId；
 *   - event: meta / status / finished / stopped 解析精简裸 JSON；
 *   - 默认事件（message）解析 HttpResult<ChatMessage>：data === "[DONE]" 判正常完成；
 *     frame.code !== 200 时透出 frame.msg 回调 onError；
 *   - 流自然 EOF 但未收到 [DONE] / stopped / 错误帧时按意外中断回调 onError。
 */
function subscribeChatStream(
  path: string,
  body: unknown,
  handlers: ChatStreamHandlers,
  options?: SSEOptions,
): () => void {
  // [DONE] 帧、stopped 帧、错误帧与提前 EOF 互斥去重，保证收尾回调至多触发一次。
  let ended = false;
  let receivedDone = false;
  const fireDone = () => {
    if (ended) return;
    ended = true;
    handlers.onDone();
  };
  const fireError = (err: Error) => {
    if (ended) return;
    ended = true;
    handlers.onError(err);
  };
  const fireStopped = (stopped: ChatStreamStopped) => {
    if (ended) return;
    ended = true;
    handlers.onStopped?.(stopped);
  };

  return streamSSE(
    `${BASE}${path}`,
    body,
    {
      onMessage: (msg: SSEMessage) => {
        if (ended) return;
        if (msg.id) handlers.onEventId?.(msg.id);
        try {
          if (msg.event === "ping") return;

          if (msg.event === "meta") {
            const meta = JSON.parse(msg.data) as Partial<ChatStreamMeta>;
            if (meta && typeof meta.sessionId === "string") {
              handlers.onMeta?.({
                sessionId: meta.sessionId,
                askMessageId:
                  typeof meta.askMessageId === "string"
                    ? meta.askMessageId
                    : undefined,
                messageId: typeof meta.messageId === "string" ? meta.messageId : "",
                runId: typeof meta.runId === "string" ? meta.runId : undefined,
                isNewSession: Boolean(meta.isNewSession),
                title: typeof meta.title === "string" ? meta.title : undefined,
              });
            }
            return;
          }

          if (msg.event === "status") {
            const status = JSON.parse(msg.data) as Partial<ChatStreamStatus>;
            if (status && typeof status.message === "string") {
              handlers.onStatus?.({
                stage: typeof status.stage === "string" ? status.stage : "",
                message: status.message,
                detail: typeof status.detail === "string" ? status.detail : undefined,
              });
            }
            return;
          }

          if (msg.event === "finished") {
            const fin = JSON.parse(msg.data) as Partial<ChatStreamFinished>;
            if (fin && typeof fin.sessionId === "string") {
              handlers.onFinished?.({
                sessionId: fin.sessionId,
                messageId: typeof fin.messageId === "string" ? fin.messageId : "",
                parentMessageId: fin.parentMessageId ?? null,
                runId: fin.runId ?? null,
                modelId: fin.modelId ?? null,
                content: typeof fin.content === "string" ? fin.content : "",
                reasonContent: fin.reasonContent ?? null,
                tokenCount: fin.tokenCount ?? null,
                status: fin.status ?? "COMPLETED",
                createTime: fin.createTime ?? null,
                updateTime: fin.updateTime ?? null,
              });
            }
            return;
          }

          if (msg.event === "stopped") {
            const stopped = JSON.parse(msg.data) as Partial<ChatStreamStopped>;
            if (stopped && typeof stopped.sessionId === "string") {
              fireStopped({
                sessionId: stopped.sessionId,
                messageId:
                  typeof stopped.messageId === "string"
                    ? stopped.messageId
                    : undefined,
                parentMessageId:
                  typeof stopped.parentMessageId === "string"
                    ? stopped.parentMessageId
                    : undefined,
                runId: typeof stopped.runId === "string" ? stopped.runId : undefined,
                sessionDeleted: Boolean(stopped.sessionDeleted),
              });
            }
            return;
          }

          const frame = JSON.parse(msg.data) as {
            code: number;
            msg?: string;
            data?: Partial<ChatMessage> | string;
          };
          if (frame.data === "[DONE]") {
            receivedDone = true;
            fireDone();
            return;
          }
          if (frame.code !== SUCCESS_CODE) {
            const errMsg =
              (typeof frame.msg === "string" && frame.msg.trim()) ||
              `对话失败 (${frame.code})`;
            fireError(
              new ApiError({
                code: frame.code,
                httpStatus: 200,
                message: errMsg,
              }),
            );
            return;
          }
          if (frame.data && typeof frame.data === "object") {
            handlers.onChunk(frame.data);
          }
        } catch {
          // 单帧解析失败跳过（容错，不中断整流）。
        }
      },
      onError: fireError,
      onDone: () => {
        if (ended) return;
        if (receivedDone) {
          fireDone();
          return;
        }
        // 未收到 [DONE] / stopped / 错误帧即关闭流 -> 判定连接意外中断。
        fireError(
          new ApiError({
            code: 0,
            httpStatus: 0,
            message: "连接意外中断，请重试",
            isNetworkError: true,
          }),
        );
      },
    },
    getToken(),
    options,
  );
}

/** 流式聊天：POST /ai/completions/chat（stream=true），返回 detach 函数。 */
export function chatStream(
  param: Omit<ChatRequestParam, "stream">,
  handlers: ChatStreamHandlers,
  options?: SSEOptions,
): () => void {
  return subscribeChatStream(
    "/ai/completions/chat",
    { ...param, stream: true },
    handlers,
    options,
  );
}

/** 断线/刷新续接流式对话：POST /ai/completions/chat/resume，返回 detach 函数。 */
export function chatResume(
  param: ChatResumeParam,
  handlers: ChatStreamHandlers,
  options?: SSEOptions,
): () => void {
  return subscribeChatStream(
    "/ai/completions/chat/resume",
    {
      sessionId: param.sessionId,
      runId: param.runId || undefined,
      lastEventId: param.lastEventId || undefined,
    },
    handlers,
    options,
  );
}

/** 原地重试末尾失败消息（流式）：POST /ai/completions/chat/retry（stream=true），返回 detach 函数。 */
export function chatRetryStream(
  param: Omit<ChatRetryParam, "stream">,
  handlers: ChatStreamHandlers,
  options?: SSEOptions,
): () => void {
  return subscribeChatStream(
    "/ai/completions/chat/retry",
    {
      sessionId: param.sessionId,
      messageId: param.messageId,
      modelId: param.modelId || undefined,
      stream: true,
    },
    handlers,
    options,
  );
}

/** 原地重试末尾失败消息（非流式）：POST /ai/completions/chat/retry（stream=false）。 */
export async function chatRetryOnce(
  param: Omit<ChatRetryParam, "stream">,
  opts?: { signal?: AbortSignal },
): Promise<ChatMessage> {
  const { data } = await api.post<ChatMessage>("/ai/completions/chat/retry", {
    body: {
      sessionId: param.sessionId,
      messageId: param.messageId,
      modelId: param.modelId || undefined,
      stream: false,
    },
    signal: opts?.signal,
  });
  return data;
}

/** 主动停止流式生成（跨节点取消上游、删除本轮预插记录并回滚记忆）：POST /ai/completions/chat/stop。 */
export async function chatStop(param: ChatStopParam): Promise<ChatStopResult> {
  const { data } = await api.post<ChatStopResult>("/ai/completions/chat/stop", {
    body: {
      sessionId: param.sessionId,
      runId: param.runId || undefined,
    },
  });
  return data;
}

/** 查询当前用户后台正在生成的活跃会话任务列表：GET /ai/completions/chat/activeRuns（静默失败不扰民）。 */
export async function getActiveRuns(): Promise<ChatActiveRun[]> {
  const { data } = await api.get<ChatActiveRun[]>(
    "/ai/completions/chat/activeRuns",
    undefined,
    { silent: true },
  );
  return data ?? [];
}

// ─── 附件（图片上传/下载）─────────────────────────────────────────────

/** 聊天图片上传：POST /ai/completions/fileUpload，multipart（uploadFile）。 */
export async function uploadChatFile(file: File): Promise<ChatFileInfo> {
  const fd = new FormData();
  fd.append("uploadFile", file);
  const { data } = await api.upload<ChatFileInfo>("/ai/completions/fileUpload", {
    formData: fd,
    fallbackMessage: "上传失败",
  });
  if (!data) {
    throw new ApiError({
      code: -1,
      httpStatus: 200,
      message: "上传失败：未返回文件信息",
    });
  }
  return data;
}

/**
 * 取聊天附件内容：GET /ai/completions/fileDownload?fileId=（带 token）→ Blob。
 * 缩略图（objectURL）与触发下载共用——<img> 直链发不了 Authorization 头，只能 fetch。
 */
async function fetchChatFileBlob(
  fileId: string,
  silent = false,
): Promise<Blob> {
  const { blob } = await api.blob("/ai/completions/fileDownload", {
    params: { fileId },
    silent,
    fallbackMessage: "获取文件失败",
  });
  return blob;
}

/** 聊天附件 → objectURL（消息气泡内联缩略图用；静默失败由组件兜底；调用方负责 revoke）。 */
export async function getChatFileObjectUrl(fileId: string): Promise<string> {
  const blob = await fetchChatFileBlob(fileId, true);
  return URL.createObjectURL(blob);
}

/** 聊天附件下载：web 触发浏览器下载，Tauri 弹系统保存框（文件名取自 messages 的 filename）。 */
export async function downloadChatFile(
  fileId: string,
  filename: string,
): Promise<void> {
  const blob = await fetchChatFileBlob(fileId);
  await saveBlob(blob, filename);
}

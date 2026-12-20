// fetch + ReadableStream 解析 SSE 的工具（项目唯一流式点，复用 client.ts 统一错误解析）。
// 遵循标准 SSE 线缆格式：以空行（\n\n / \r\n\r\n）分帧，支持 event: 命名事件、多行 data: 拼接与 : 注释心跳行。

import {
  normalizeNetworkError,
  parseErrorResponse,
} from "@/lib/api/client";
import { apiFetch } from "@/lib/api/fetch";

/** 默认首响应头超时（毫秒）：与后端毫秒级建连首帧 + 15s 心跳匹配。 */
const DEFAULT_CONNECT_TIMEOUT_MS = 45_000;
/** 默认流空闲读超时 Watchdog（毫秒）：连续 3 个 15s 心跳周期无任何字节到达即判假死。 */
const DEFAULT_IDLE_TIMEOUT_MS = 45_000;

export interface SSEMessage {
  /** SSE 事件 ID（来自 id: 行，对应 Redis Stream Entry ID，供断线续传）。 */
  id?: string;
  /** SSE 事件名（未指定 event: 行时默认为 "message"）。 */
  event: string;
  /** data: 后面的文本内容（同帧多行 data: 按 SSE 规范以 \n 拼接）。 */
  data: string;
}

export interface SSEOptions {
  /** 等待首响应头超时（毫秒，默认 45_000；<=0 关闭）。 */
  connectTimeoutMs?: number;
  /** 流空闲读超时 Watchdog（毫秒，默认 45_000；每次收到任意非空字节重置；<=0 关闭）。 */
  idleTimeoutMs?: number;
  /** 是否抑制网络/超时层的全局 toast（供上层自动重连场景自行决定何时提示）。 */
  silentNetworkError?: boolean;
}

function emitRawFrame(
  rawFrame: string,
  onMessage: (msg: SSEMessage) => void,
): void {
  let id: string | undefined;
  let event = "message";
  const dataLines: string[] = [];

  for (const line of rawFrame.split(/\r?\n/)) {
    // 空行或 SSE 注释行（如 : ping 心跳）跳过；注释行已在 reader.read() 阶段刷新过 Watchdog。
    if (!line || line.startsWith(":")) continue;

    if (line.startsWith("id:")) {
      const rawId = line.slice(3);
      const value = (rawId.startsWith(" ") ? rawId.slice(1) : rawId).trim();
      // 按 SSE 规范忽略含 NUL 的 id。
      if (value && !value.includes("\0")) id = value;
      continue;
    }

    if (line.startsWith("event:")) {
      const value = line.slice(6).replace(/^ /, "").trim();
      if (value) event = value;
      continue;
    }

    if (line.startsWith("data:")) {
      // 按 WHATWG SSE 规范：仅剥离冒号后的至多一个前导空格。
      const raw = line.slice(5);
      dataLines.push(raw.startsWith(" ") ? raw.slice(1) : raw);
    }
  }

  if (dataLines.length > 0) {
    onMessage({ id, event, data: dataLines.join("\n") });
  }
}

/**
 * 流式读取 SSE。手动带 token。
 * - 阶段 1（流建立前失败）：45s 首响应头超时；检查 !res.ok || !contentType.includes("text/event-stream") || !res.body，
 *   按标准 HttpResult JSON 解析并触发 401/429/500 全局处理后回调 onError(ApiError)。
 * - 阶段 2（流建立后）：45s 空闲 Watchdog（每次收到任意非空字节即重置，覆盖 : ping 心跳与业务帧），
 *   按空行分帧派发 onMessage({ event, data })；超时或网络中断归一化为 ApiError 回调 onError。
 * - 主动取消：统一以 userAborted / controller.signal.aborted 判定（兼容 Tauri plugin-http 非 AbortError 取消异常）。
 * 返回 abort 函数用于中途取消。
 */
export function streamSSE(
  url: string,
  body: unknown,
  handlers: {
    onMessage: (msg: SSEMessage) => void;
    onError?: (err: Error) => void;
    onDone?: () => void;
  },
  token: string | null,
  options?: SSEOptions,
): () => void {
  const connectTimeoutMs =
    options?.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS;
  const idleTimeoutMs = options?.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS;
  const silentNetworkError = options?.silentNetworkError ?? false;

  const controller = new AbortController();
  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  });
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let userAborted = false;
  let timedOutReason: "connect" | "idle" | null = null;
  let activeReader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const armTimer = (ms: number, reason: "connect" | "idle") => {
    clearTimer();
    if (ms <= 0) return;
    timer = setTimeout(() => {
      timedOutReason = reason;
      controller.abort();
      void activeReader?.cancel().catch(() => {});
    }, ms);
  };

  const emitTimeoutError = (reason: "connect" | "idle", err?: unknown) => {
    const fallbackMessage =
      reason === "connect"
        ? "请求响应超时，请稍后重试"
        : "响应超时，连接可能已断开，请重试";
    handlers.onError?.(
      normalizeNetworkError(err, {
        fallbackMessage,
        silent: silentNetworkError,
      }),
    );
  };

  (async () => {
    try {
      armTimer(connectTimeoutMs, "connect");
      const res = await apiFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimer();

      if (userAborted) return;

      const contentType = res.headers.get("content-type") ?? "";
      // 阶段 1 失败：非 2xx，或业务异常返回 HTTP 200 + application/json，或无响应流。
      if (
        !res.ok ||
        !contentType.toLowerCase().includes("text/event-stream") ||
        !res.body
      ) {
        const apiErr = await parseErrorResponse(res, {
          hadToken: !!token,
          fallbackMessage: "对话请求失败",
        });
        if (!userAborted) handlers.onError?.(apiErr);
        return;
      }

      const reader = res.body.getReader();
      activeReader = reader;
      const decoder = new TextDecoder();
      let buffer = "";

      armTimer(idleTimeoutMs, "idle");
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        // 收到任意非空字节（含 : ping 注释心跳）立即刷新空闲 Watchdog。
        if (value && value.byteLength > 0) {
          armTimer(idleTimeoutMs, "idle");
        }
        buffer += decoder.decode(value, { stream: true });
        // 以空行分帧（\n\n；兼容 \r\n\r\n）。
        let idx: number;
        while ((idx = buffer.search(/\r?\n\r?\n/)) >= 0) {
          const rawFrame = buffer.slice(0, idx);
          buffer = buffer.slice(idx).replace(/^\r?\n\r?\n/, "");
          emitRawFrame(rawFrame, handlers.onMessage);
        }
      }

      clearTimer();

      // reader.cancel() 触发超时或用户取消时，部分运行时会以 done=true 结束而非抛错。
      if (timedOutReason) {
        emitTimeoutError(timedOutReason);
        return;
      }
      if (userAborted || controller.signal.aborted) return;

      // 兜底刷新流末尾未带双换行的残余帧（如服务端推送错误帧后直接关闭连接）。
      buffer += decoder.decode();
      if (buffer.trim()) {
        emitRawFrame(buffer, handlers.onMessage);
      }
      handlers.onDone?.();
    } catch (err) {
      clearTimer();
      // 超时也会触发 controller.abort()，必须先于主动取消判断。
      if (timedOutReason) {
        emitTimeoutError(timedOutReason, err);
        return;
      }
      // 主动取消（兼容浏览器 AbortError 与 Tauri plugin-http 的 "Request cancelled"）。
      if (
        userAborted ||
        controller.signal.aborted ||
        (err instanceof Error && err.name === "AbortError")
      ) {
        return;
      }
      handlers.onError?.(
        normalizeNetworkError(err, {
          fallbackMessage: "连接中断，请重试",
          silent: silentNetworkError,
        }),
      );
    } finally {
      clearTimer();
      activeReader = null;
    }
  })();

  return () => {
    userAborted = true;
    clearTimer();
    controller.abort();
    void activeReader?.cancel().catch(() => {});
  };
}

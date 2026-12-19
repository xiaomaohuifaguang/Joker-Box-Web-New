// fetch + ReadableStream 解析 SSE 的工具（项目唯一流式点，复用 client.ts 统一错误解析）。
// 帧格式：若干 "data: <一行JSON>\n\n"，以空行分帧。

import {
  normalizeNetworkError,
  parseErrorResponse,
} from "@/lib/api/client";
import { apiFetch } from "@/lib/api/fetch";

export interface SSEMessage {
  /** data: 后面的整行文本（一个 JSON 串）。 */
  data: string;
}

function emitRawFrame(
  rawFrame: string,
  onMessage: (msg: SSEMessage) => void,
): void {
  for (const line of rawFrame.split(/\r?\n/)) {
    if (line.startsWith("data:")) {
      onMessage({ data: line.slice(5).trimStart() });
    }
  }
}

/**
 * 流式读取 SSE。手动带 token。
 * - 阶段 1（流建立前失败）：检查 !res.ok || !contentType.includes("text/event-stream") || !res.body，
 *   按标准 HttpResult JSON 解析并触发 401/429/500 全局处理后回调 onError(ApiError)。
 * - 阶段 2（流建立后）：按空行分帧派发 onMessage；网络中断时归一化为 ApiError 回调 onError。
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
): () => void {
  const controller = new AbortController();
  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  });
  if (token) headers.set("Authorization", `Bearer ${token}`);

  (async () => {
    try {
      const res = await apiFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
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
        handlers.onError?.(apiErr);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        // 以空行分帧（\n\n；兼容 \r\n\r\n）。
        let idx: number;
        while ((idx = buffer.search(/\r?\n\r?\n/)) >= 0) {
          const rawFrame = buffer.slice(0, idx);
          buffer = buffer.slice(idx).replace(/^\r?\n\r?\n/, "");
          emitRawFrame(rawFrame, handlers.onMessage);
        }
      }
      // 兜底刷新流末尾未带双换行的残余帧（如服务端推送错误帧后直接关闭连接）。
      buffer += decoder.decode();
      if (buffer.trim()) {
        emitRawFrame(buffer, handlers.onMessage);
      }
      handlers.onDone?.();
    } catch (err) {
      if ((err as Error).name === "AbortError") return; // 主动取消，不算错误
      handlers.onError?.(
        normalizeNetworkError(err, { fallbackMessage: "连接中断，请重试" }),
      );
    }
  })();

  return () => controller.abort();
}

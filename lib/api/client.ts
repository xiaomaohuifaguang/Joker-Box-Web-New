import { toast } from "sonner";
import { clearToken, getToken } from "@/lib/auth";
import { apiFetch } from "@/lib/api/fetch";
import { env } from "@/lib/env";
import type { ApiResponse } from "@/types";

/** 业务成功码（后端 HttpResultStatus.SUCCESS = 200）。 */
export const SUCCESS_CODE = 200;

export type QueryParams = Record<string, string | number | boolean | undefined>;

export interface ApiErrorOptions {
  /** 业务状态码（网络异常为 0；非 JSON 异常回退为 HTTP 状态码）。 */
  code: number;
  /** HTTP 状态码（网络异常为 0）。 */
  httpStatus: number;
  /** 面向用户的错误消息。 */
  message: string;
  /** 后端错误响应体中的结构化 data（如表单提交校验的 fieldErrors）。 */
  data?: unknown;
  /** 后端全链路追踪 ID（来自响应头 X-Trace-Id）。 */
  traceId?: string;
  /** 限流建议等待秒数（来自响应头 Retry-After，纯正整数秒）。 */
  retryAfter?: number;
  /** 是否已由请求基建层全局提示/处理（notifyApiError 据此跳过避免双弹）。 */
  handled?: boolean;
  /** 是否为网络层异常（断网 / DNS / 连接拒绝等）。 */
  isNetworkError?: boolean;
}

export class ApiError extends Error {
  /** 业务状态码（兼容旧代码访问 err.status，与 code 等值）。 */
  status: number;
  /** 业务状态码。 */
  code: number;
  /** HTTP 状态码（网络异常为 0）。 */
  httpStatus: number;
  /** 后端错误响应体中的结构化 data（可选）。 */
  data?: unknown;
  /** 响应头 X-Trace-Id。 */
  traceId?: string;
  /** 响应头 Retry-After（秒）。 */
  retryAfter?: number;
  /** 是否已由请求基建层做过全局提示/处理。 */
  handled: boolean;
  /** 是否为网络层异常。 */
  isNetworkError: boolean;

  constructor(opts: ApiErrorOptions);
  constructor(status: number, message: string);
  constructor(statusOrOpts: number | ApiErrorOptions, message?: string) {
    const opts: ApiErrorOptions =
      typeof statusOrOpts === "number"
        ? {
            code: statusOrOpts,
            httpStatus: statusOrOpts,
            message: message ?? `请求失败: ${statusOrOpts}`,
          }
        : statusOrOpts;
    super(opts.message);
    this.name = "ApiError";
    this.status = opts.code;
    this.code = opts.code;
    this.httpStatus = opts.httpStatus;
    this.data = opts.data;
    this.traceId = opts.traceId;
    this.retryAfter = opts.retryAfter;
    this.handled = Boolean(opts.handled);
    this.isNetworkError = Boolean(opts.isNetworkError);
  }
}

// 接口根路径：默认相对路径（web：dev 由 rewrites 代理，prod 由 nginx 反代）；
// 桌面（Tauri）构建时由 .env.desktop 注入绝对地址（见 lib/env.ts）。
const BASE_URL = env.apiBase;

// 全局并发防抖窗口（毫秒）：同一窗口期内同类全局提示只弹出一次。
const DEDUPE_WINDOW_MS = 3000;
const lastGlobalToastAt: Record<string, number> = {};

function shouldEmitGlobalToast(key: string): boolean {
  if (typeof window === "undefined") return false;
  const now = Date.now();
  const prev = lastGlobalToastAt[key] ?? 0;
  if (now - prev < DEDUPE_WINDOW_MS) return false;
  lastGlobalToastAt[key] = now;
  return true;
}

/** 从响应头提取 X-Trace-Id。 */
export function getTraceId(res: Response): string | undefined {
  const value = res.headers.get("X-Trace-Id")?.trim();
  return value || undefined;
}

/** 解析 Retry-After 响应头（后端约定为纯正整数秒字符串）。 */
export function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const trimmed = header.trim();
  if (/^\d+$/.test(trimmed)) {
    const seconds = Number.parseInt(trimmed, 10);
    return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
  }
  return undefined;
}

function fallbackMessageByStatus(httpStatus: number, fallback?: string): string {
  switch (httpStatus) {
    case 400:
      return "请求参数有误";
    case 401:
      return "鉴权失败";
    case 403:
      return "权限不足";
    case 404:
      return "请求的资源不存在";
    case 405:
      return "请求方法不支持";
    case 429:
      return "请求过于频繁，请稍后再试";
    case 500:
    case 502:
    case 503:
    case 504:
      return "系统异常，请联系管理员";
    default:
      return fallback || `请求失败 (${httpStatus})`;
  }
}

// 401 处理：请求时携带了 token 且响应 code/status=401 -> token 无效/过期，清空登录信息。
// 遵守项目守卫约定：不强制跳转 /login（受保护页交由守卫响应式切 404），仅给去重提示与快捷按钮。
// 返回 true 表示本次已由全局提示处理（含窗口内去重归并），业务层 notifyApiError 应跳过。
export function handleUnauthorized(
  code: number,
  hadToken: boolean,
  silent = false,
): boolean {
  if (code !== 401 || !hadToken) return false;
  if (getToken() !== null) {
    clearToken();
    void import("@/lib/user").then(({ clearUser }) => clearUser());
  }
  if (silent) return false;
  if (shouldEmitGlobalToast("auth-expired")) {
    const onLoginPage =
      typeof window !== "undefined" && window.location.pathname === "/login";
    toast.warning("登录状态已失效，请重新登录", {
      id: "api-auth-expired",
      action: onLoginPage
        ? undefined
        : {
            label: "去登录",
            onClick: () => {
              if (typeof window === "undefined") return;
              const from = window.location.pathname + window.location.search;
              window.location.href = `/login?from=${encodeURIComponent(from)}`;
            },
          },
    });
  }
  return true;
}

// 全局横切异常处理：仅对 401（带 token）、429、5xx、网络断开做窗口去重提示并标记 handled=true；
// 普通业务异常（-1 / 400 / 403 / 404 / 405）保持 handled=false 交由业务调用方决定呈现方式。
function applyGlobalErrorHandling(
  error: ApiError,
  opts: { hadToken: boolean; silent?: boolean },
): ApiError {
  const { hadToken, silent = false } = opts;

  if (error.code === 401 || error.httpStatus === 401) {
    if (handleUnauthorized(401, hadToken, silent)) {
      error.handled = true;
    }
    return error;
  }

  if (silent) return error;

  if (error.code === 429 || error.httpStatus === 429) {
    const rateMsg = error.retryAfter
      ? `请求过于频繁，请 ${error.retryAfter} 秒后再试`
      : error.message || "请求过于频繁，请稍后再试";
    error.message = rateMsg;
    if (shouldEmitGlobalToast("rate-limit")) {
      toast.warning(rateMsg, { id: "api-rate-limit" });
    }
    error.handled = true;
    return error;
  }

  if (error.isNetworkError) {
    if (shouldEmitGlobalToast("network-error")) {
      toast.error(error.message, { id: "api-network-error" });
    }
    error.handled = true;
    return error;
  }

  if (error.httpStatus >= 500 || error.code === 500) {
    const serverMsg = error.message || "系统异常，请联系管理员";
    if (shouldEmitGlobalToast("server-error")) {
      toast.error(serverMsg, {
        id: "api-server-error",
        description: error.traceId ? `追踪码：${error.traceId}` : undefined,
      });
    }
    error.handled = true;
    return error;
  }

  return error;
}

type RawHttpResult = {
  code?: unknown;
  msg?: unknown;
  data?: unknown;
};

/**
 * 解析错误 Response（HTTP 非 2xx，或 HTTP 200 但返回 JSON 错误体）为标准化 ApiError，
 * 优先提取 HttpResult.msg / code 及响应头 X-Trace-Id / Retry-After，并执行全局横切处理。
 * 供 request()、上传、下载、SSE 阶段 1 统一复用。
 */
export async function parseErrorResponse(
  res: Response,
  opts: {
    hadToken: boolean;
    silent?: boolean;
    fallbackMessage?: string;
  },
): Promise<ApiError> {
  const traceId = getTraceId(res);
  const retryAfter = parseRetryAfter(res.headers.get("Retry-After"));

  let parsed: RawHttpResult | null = null;
  try {
    const text = await res.text();
    if (text) {
      const json = JSON.parse(text) as unknown;
      if (json && typeof json === "object" && !Array.isArray(json)) {
        parsed = json as RawHttpResult;
      }
    }
  } catch {
    // 非 JSON 响应体（如网关 HTML 错误页或空体），走 HTTP 状态码兜底
  }

  const code = typeof parsed?.code === "number" ? parsed.code : res.status;
  const rawMsg =
    typeof parsed?.msg === "string" && parsed.msg.trim()
      ? parsed.msg.trim()
      : undefined;
  const message =
    rawMsg ?? fallbackMessageByStatus(res.status, opts.fallbackMessage);

  const error = new ApiError({
    code,
    httpStatus: res.status,
    message,
    data: parsed?.data,
    traceId,
    retryAfter,
  });

  return applyGlobalErrorHandling(error, opts);
}

/** 将网络层抛错（断网/连接失败）归一化为 ApiError；AbortError 原样透传。 */
export function normalizeNetworkError(
  err: unknown,
  opts: { silent?: boolean; fallbackMessage?: string } = {},
): ApiError {
  if (err instanceof ApiError) return err;
  const error = new ApiError({
    code: 0,
    httpStatus: 0,
    message: opts.fallbackMessage ?? "网络连接失败，请检查网络后重试",
    isNetworkError: true,
  });
  return applyGlobalErrorHandling(error, {
    hadToken: false,
    silent: opts.silent,
  });
}

/** 提取面向用户的错误文案（适用于表单内联提示、聊天失败气泡等场景）。 */
export function getApiErrorMessage(err: unknown, fallback = "操作失败"): string {
  if (err instanceof ApiError) return err.message || fallback;
  return fallback;
}

/**
 * 业务层统一错误提示辅助函数：
 * - 若 err 已由请求基建层全局处理（401 / 429 / 500 / 断网，handled=true）或为主动取消（AbortError），静默跳过防双弹；
 * - 否则弹出 toast.error（ApiError 展示后端 msg，其他未知异常展示 fallback）。
 */
export function notifyApiError(err: unknown, fallback = "操作失败"): void {
  if (err instanceof Error && err.name === "AbortError") return;
  if (err instanceof ApiError) {
    if (err.handled) return;
    toast.error(err.message || fallback);
    return;
  }
  toast.error(fallback);
}

// 对象 -> ?key=value&key2=value2（自动 encodeURIComponent，跳过 null/undefined）。
export function buildQuery(params?: QueryParams): string {
  if (!params) return "";
  const entries = Object.entries(params).filter(([, v]) => v != null);
  if (!entries.length) return "";
  return (
    "?" +
    entries
      .map(
        ([k, v]) =>
          `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
      )
      .join("&")
  );
}

// 请求选项：body -> JSON.stringify；params -> buildQuery 拼到 URL。
type RequestOptions = {
  method: string;
  body?: unknown;
  params?: QueryParams;
  silent?: boolean;
  signal?: AbortSignal;
};

async function performFetch(
  url: string,
  init: RequestInit,
  silent?: boolean,
): Promise<Response> {
  try {
    return await apiFetch(url, init);
  } catch (err) {
    // 兼容浏览器 AbortError 与 Tauri plugin-http 取消异常（Request cancelled）。
    if (
      init.signal?.aborted ||
      (err instanceof Error && err.name === "AbortError")
    ) {
      if (err instanceof Error && err.name === "AbortError") throw err;
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";
      throw abortErr;
    }
    throw normalizeNetworkError(err, { silent });
  }
}

async function parseJsonSuccessOrThrow<T>(
  res: Response,
  opts: { hadToken: boolean; silent?: boolean; allowEmptyBody?: boolean },
): Promise<ApiResponse<T>> {
  const traceId = getTraceId(res);
  const retryAfter = parseRetryAfter(res.headers.get("Retry-After"));

  let body: ApiResponse<T> | null = null;
  try {
    const text = await res.text();
    if (!text && opts.allowEmptyBody) {
      return {
        code: SUCCESS_CODE,
        data: undefined as T,
        msg: "",
        timestamp: Date.now(),
      };
    }
    body = JSON.parse(text) as ApiResponse<T>;
  } catch {
    if (opts.allowEmptyBody) {
      return {
        code: SUCCESS_CODE,
        data: undefined as T,
        msg: "",
        timestamp: Date.now(),
      };
    }
    throw applyGlobalErrorHandling(
      new ApiError({
        code: res.status,
        httpStatus: res.status,
        message: "响应格式异常",
        traceId,
        retryAfter,
      }),
      opts,
    );
  }

  if (body.code !== SUCCESS_CODE) {
    const message =
      (typeof body.msg === "string" && body.msg.trim()) ||
      fallbackMessageByStatus(body.code, `请求失败 (${body.code})`);
    throw applyGlobalErrorHandling(
      new ApiError({
        code: body.code,
        httpStatus: res.status,
        message,
        data: body.data,
        traceId,
        retryAfter,
      }),
      opts,
    );
  }

  return body;
}

async function request<T>(
  path: string,
  opts: RequestOptions,
): Promise<ApiResponse<T>> {
  const url = BASE_URL + path + buildQuery(opts.params);
  const headers = new Headers();
  headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await performFetch(
    url,
    {
      method: opts.method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    },
    opts.silent,
  );

  if (!res.ok) {
    throw await parseErrorResponse(res, {
      hadToken: !!token,
      silent: opts.silent,
    });
  }

  return parseJsonSuccessOrThrow<T>(res, {
    hadToken: !!token,
    silent: opts.silent,
  });
}

// multipart 上传：不设 Content-Type（由运行时自动生成 boundary），统一走 ApiError 与全局异常处理。
async function upload<T>(
  path: string,
  opts: {
    formData: FormData;
    params?: QueryParams;
    silent?: boolean;
    allowEmptyBody?: boolean;
    fallbackMessage?: string;
  },
): Promise<ApiResponse<T>> {
  const url = BASE_URL + path + buildQuery(opts.params);
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await performFetch(
    url,
    {
      method: "POST",
      headers,
      body: opts.formData,
    },
    opts.silent,
  );

  if (!res.ok) {
    throw await parseErrorResponse(res, {
      hadToken: !!token,
      silent: opts.silent,
      fallbackMessage: opts.fallbackMessage ?? "上传失败",
    });
  }

  return parseJsonSuccessOrThrow<T>(res, {
    hadToken: !!token,
    silent: opts.silent,
    allowEmptyBody: opts.allowEmptyBody,
  });
}

// 二进制流拉取（文件下载、附件缩略图、头像、ZIP 打包）：
// 契约保证非 2xx 或 Content-Type 为 application/json 时为标准 HttpResult 错误体，统一走 parseErrorResponse。
async function fetchBlob(
  path: string,
  opts?: {
    method?: "GET" | "POST";
    body?: unknown;
    params?: QueryParams;
    silent?: boolean;
    fallbackMessage?: string;
  },
): Promise<{ blob: Blob; response: Response }> {
  const url = BASE_URL + path + buildQuery(opts?.params);
  const headers = new Headers();
  if (opts?.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await performFetch(
    url,
    {
      method: opts?.method ?? "GET",
      headers,
      body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
    },
    opts?.silent,
  );

  const contentType = res.headers.get("content-type") ?? "";
  if (!res.ok || contentType.includes("application/json")) {
    throw await parseErrorResponse(res, {
      hadToken: !!token,
      silent: opts?.silent,
      fallbackMessage: opts?.fallbackMessage ?? "下载失败",
    });
  }

  return { blob: await res.blob(), response: res };
}

// 公开 API：get/delete 只有 query（params）；post/put 可有 body 和/或 params；upload/blob 处理 multipart 与二进制流。
export const api = {
  get: <T>(path: string, params?: QueryParams, opts?: { silent?: boolean }) =>
    request<T>(path, { method: "GET", params, silent: opts?.silent }),

  post: <T>(
    path: string,
    opts?: {
      body?: unknown;
      params?: QueryParams;
      silent?: boolean;
      signal?: AbortSignal;
    },
  ) =>
    request<T>(path, {
      method: "POST",
      body: opts?.body,
      params: opts?.params,
      silent: opts?.silent,
      signal: opts?.signal,
    }),

  put: <T>(
    path: string,
    opts?: {
      body?: unknown;
      params?: QueryParams;
      silent?: boolean;
    },
  ) =>
    request<T>(path, {
      method: "PUT",
      body: opts?.body,
      params: opts?.params,
      silent: opts?.silent,
    }),

  delete: <T>(
    path: string,
    params?: QueryParams,
    opts?: { silent?: boolean },
  ) => request<T>(path, { method: "DELETE", params, silent: opts?.silent }),

  upload,
  blob: fetchBlob,
};

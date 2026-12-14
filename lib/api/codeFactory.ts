import { api, ApiError, handleUnauthorized } from "@/lib/api";
import { apiFetch, saveBlob } from "@/lib/api/fetch";
import { env } from "@/lib/env";
import { getToken } from "@/lib/auth";
import type { CodeGenPreview, CodeGenRequest, TableSummary } from "@/types";

// 代码工厂（/rapidDevelopment/*）：查询业务表、生成预览清单、打包下载 ZIP。

const BASE_URL = env.apiBase;

// 查询当前数据库全部业务表：GET /rapidDevelopment/tables?search=。
export async function getCodeGenTables(
  search?: string,
): Promise<TableSummary[]> {
  const keyword = search?.trim();
  const { data } = await api.get<TableSummary[]>(
    "/rapidDevelopment/tables",
    keyword ? { search: keyword } : undefined,
  );
  return data ?? [];
}

// 生成并预览标准代码清单：POST /rapidDevelopment/generate，JSON body。
export async function generateCode(
  req: CodeGenRequest,
): Promise<CodeGenPreview> {
  const { data } = await api.post<CodeGenPreview>("/rapidDevelopment/generate", {
    body: req,
  });
  return data;
}

// 解析 Content-Disposition 中的下载文件名，解析不到时使用兜底名。
function parseFilename(disposition: string | null, fallback: string): string {
  if (!disposition) return fallback;
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }
  const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] || fallback;
}

// 打包下载生成的代码 ZIP：POST /rapidDevelopment/downloadZip，JSON body，响应是文件下载流。
// blob 场景不走 api.*，同 file.ts 的 download：apiFetch + token + 错误时按 JSON 解析。
export async function downloadCodeZip(req: CodeGenRequest): Promise<void> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await apiFetch(`${BASE_URL}/rapidDevelopment/downloadZip`, {
    method: "POST",
    headers,
    body: JSON.stringify(req),
  });
  const contentType = res.headers.get("content-type") ?? "";
  if (!res.ok || contentType.includes("application/json")) {
    let msg = `下载失败: ${res.status}`;
    try {
      const body = await res.json();
      msg = body.msg || msg;
      handleUnauthorized(body.code ?? res.status, !!token);
    } catch {
      handleUnauthorized(res.status, !!token);
    }
    throw new ApiError(res.status, msg);
  }
  const blob = await res.blob();
  const filename = parseFilename(
    res.headers.get("content-disposition"),
    `${req.tableName}.zip`,
  );
  await saveBlob(blob, filename);
}

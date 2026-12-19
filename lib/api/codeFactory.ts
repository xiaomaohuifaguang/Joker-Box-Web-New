import { api } from "@/lib/api";
import { saveBlob } from "@/lib/api/fetch";
import type { CodeGenPreview, CodeGenRequest, TableSummary } from "@/types";

// 代码工厂（/rapidDevelopment/*）：查询业务表、生成预览清单、打包下载 ZIP。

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
// 经 api.blob 复用统一错误 JSON 解析与全局异常处理。
export async function downloadCodeZip(req: CodeGenRequest): Promise<void> {
  const { blob, response } = await api.blob("/rapidDevelopment/downloadZip", {
    method: "POST",
    body: req,
    fallbackMessage: "下载失败",
  });
  const filename = parseFilename(
    response.headers.get("content-disposition"),
    `${req.tableName}.zip`,
  );
  await saveBlob(blob, filename);
}

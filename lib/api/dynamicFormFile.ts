import { api } from "@/lib/api";
import { saveBlob } from "@/lib/api/fetch";
import type { FileInfo } from "@/types";

// 动态表单文件接口（/file/*DynamicForm）。与码头云盘的 /file/upload|download 分开，
// 走独立的动态表单目录；经 api.upload / api.blob 复用统一错误解析与全局异常处理。

// 上传：POST /file/uploadDynamicForm，multipart（uploadFile）。响应 data = FileInfo。
export async function uploadDynamicFormFile(file: File): Promise<FileInfo> {
  const fd = new FormData();
  fd.append("uploadFile", file);
  const { data } = await api.upload<FileInfo>("/file/uploadDynamicForm", {
    formData: fd,
    fallbackMessage: "上传失败",
  });
  return data;
}

// 下载：GET /file/downloadDynamicForm?fileId=，web 触发浏览器下载，Tauri 弹系统保存框。
export async function downloadDynamicFormFile(
  fileId: string,
  filename: string,
): Promise<void> {
  const { blob } = await api.blob("/file/downloadDynamicForm", {
    params: { fileId },
    fallbackMessage: "下载失败",
  });
  await saveBlob(blob, filename);
}

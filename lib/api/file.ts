import { api } from "@/lib/api";
import { saveBlob } from "@/lib/api/fetch";
import type { FileItem } from "@/types";

// 文件列表：GET /file/list?parentId=<id>（"0" 查根目录）。
export async function listFiles(parentId: string): Promise<FileItem[]> {
  const { data } = await api.get<FileItem[]>("/file/list", { parentId });
  return data;
}

// 上传文件：POST /file/upload?parentId=<id>，multipart（仅 uploadFile）。
// 经 api.upload 走统一错误解析、X-Trace-Id 与全局 401/429/500 处理。
export async function uploadFile(file: File, parentId: string): Promise<void> {
  const fd = new FormData();
  fd.append("uploadFile", file);
  await api.upload<unknown>("/file/upload", {
    formData: fd,
    params: { parentId },
    allowEmptyBody: true,
    fallbackMessage: "上传失败",
  });
}

// 创建文件夹：POST /file/createFolder?parentId=<id>&fileName=<name>。
export async function createFolder(
  parentId: string,
  fileName: string,
): Promise<void> {
  await api.post<unknown>("/file/createFolder", {
    params: { parentId, fileName },
  });
}

// 删除：POST /file/delete?fileId=<id>。
export async function deleteFile(fileId: string): Promise<void> {
  await api.post<unknown>("/file/delete", { params: { fileId } });
}

// 重命名：POST /file/rename?fileId=<id>&filename=<name>。
export async function renameFile(
  fileId: string,
  filename: string,
): Promise<void> {
  await api.post<unknown>("/file/rename", {
    params: { fileId, filename },
  });
}

// 下载：GET /file/download?fileId=，带 token；web 触发浏览器下载，Tauri 弹系统保存框。
export async function downloadFile(
  fileId: string,
  filename: string,
): Promise<void> {
  const { blob } = await api.blob("/file/download", {
    params: { fileId },
    fallbackMessage: "下载失败",
  });
  await saveBlob(blob, filename);
}

import { api } from "@/lib/api";

// 头像变更事件：上传成功后广播，所有 UserAvatar 实例订阅重拉（仿 lib/user.ts 的 user_change 惯例）。
const AVATAR_EVENT = "avatar_change";

export function notifyAvatarChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(AVATAR_EVENT));
}

export function onAvatarChange(cb: () => void): () => void {
  window.addEventListener(AVATAR_EVENT, cb);
  return () => window.removeEventListener(AVATAR_EVENT, cb);
}

// 用户头像：GET /auth/avatar?userId=（query 参数），响应是图片文件流。
// 静默拉取（silent=true），任何失败（404 无头像 / 非 2xx / 空流）均抛出给调用方退回昵称取字，不弹全局提示。
export async function getAvatarUrl(userId: number | string): Promise<string> {
  const { blob } = await api.blob("/auth/avatar", {
    params: { userId },
    silent: true,
    fallbackMessage: "获取头像失败",
  });
  if (blob.size === 0) throw new Error("avatar: empty");
  return URL.createObjectURL(blob);
}

// 上传头像：POST /auth/avatarUpload，multipart（part 名 uploadFile）。
// 经 api.upload 复用统一错误解析；成功后广播 avatar_change，调用方无需再手动通知。
export async function uploadAvatar(file: File): Promise<void> {
  const fd = new FormData();
  fd.append("uploadFile", file);
  await api.upload<unknown>("/auth/avatarUpload", {
    formData: fd,
    allowEmptyBody: true,
    fallbackMessage: "上传失败",
  });
  notifyAvatarChanged();
}

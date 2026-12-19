import { api } from "@/lib/api";
import type { User } from "@/types";

export type Sex = "男" | "女" | "未知";

// 登录：POST /auth/getToken，返回 token 字符串（data 直接是 token）。
export async function login(username: string, password: string): Promise<string> {
  const { data } = await api.post<string>("/auth/getToken", {
    body: { username, password },
  });
  return data;
}

// 获取当前登录用户信息：GET /auth/userInfo，返回 data（User）。
export async function getUserInfo(opts?: { silent?: boolean }): Promise<User> {
  const { data } = await api.get<User>("/auth/userInfo", undefined, opts);
  return data;
}

// 退出登录：POST /auth/logout（由 client.ts 自动携带 Authorization 头，后端吊销令牌）。
export async function logoutApi(): Promise<void> {
  await api.post<unknown>("/auth/logout");
}

// 注册：POST /auth/register。
export async function register(body: {
  username: string;
  password: string;
  nickname?: string;
  mail: string;
  code: string;
  sex?: Sex;
  phone?: string;
}): Promise<void> {
  await api.post<unknown>("/auth/register", { body });
}

// 发送邮箱验证码：POST /auth/mailCode?mail=<mail>。
export async function sendMailCode(mail: string): Promise<void> {
  await api.post<unknown>("/auth/mailCode", { params: { mail } });
}

// 修改密码：POST /auth/changePassword，JSON body { oldPassword, newPassword }。
export async function changePassword(
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  await api.post<unknown>("/auth/changePassword", {
    body: { oldPassword, newPassword },
  });
}

// 更新用户信息：POST /auth/updateUserInfo。后端从当前令牌识别用户（不再传 userId）；
// username 可选，仅传新用户名时才会校验唯一性并吊销旧令牌；phone 为 string（留空传 null）。
export type UpdateUserInfoBody = {
  username?: string;
  nickname?: string;
  sex?: Sex;
  phone?: string | null;
};

export async function updateUserInfo(body: UpdateUserInfoBody): Promise<void> {
  await api.post<unknown>("/auth/updateUserInfo", { body });
}

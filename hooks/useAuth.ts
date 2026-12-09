"use client";

import { useSyncExternalStore } from "react";
import { logoutApi } from "@/lib/api/auth";
import { clearToken, isLoggedIn, onAuthChange } from "@/lib/auth";
import { clearUser } from "@/lib/user";

// 响应式登录态，供前台公开页显示登录/登出按钮。
// 用 useSyncExternalStore 订阅 lib/auth 的登录态变化（跨标签页 + 同标签页）。
export function useAuth() {
  const authenticated = useSyncExternalStore(
    onAuthChange,
    () => isLoggedIn(),
    () => false,
  );

  return {
    authenticated,
    // 退出登录：通知后端吊销令牌（失败不阻塞登出）+ 清 token + 清用户 + 跳首页（硬导航，避免守卫抢跳 /login）。
    async logout() {
      try {
        await logoutApi();
      } catch {
        // 即使后端已过期/网络异常，仍强制清理本地登录态
      } finally {
        clearToken();
        clearUser();
        window.location.href = "/";
      }
    },
  };
}

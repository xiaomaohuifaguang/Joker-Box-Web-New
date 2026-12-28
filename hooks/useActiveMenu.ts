"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useAccess } from "@/hooks/useAccess";
import { findActiveMenu, matchAuthorizedRoute } from "@/lib/nav-match";
import { PERMISSION_SCOPE, type PermissionScope } from "@/types";

function subscribeSearch(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

/**
 * 安全读取当前 `window.location.search`（静态导出下不调用 `useSearchParams()`，
 * 避免强绑 `<Suspense>` 导致构建失败；服务端/首帧水合快照为空串）。
 */
export function useCurrentSearch(): string {
  return useSyncExternalStore(
    subscribeSearch,
    () => (typeof window !== "undefined" ? window.location.search : ""),
    () => "",
  );
}

/** 命中路由或菜单的统一元信息（供标题、图标、副标题与页签联动复用）。 */
export interface ActiveNavMeta {
  id: number;
  type: "DIR" | "MENU" | "ROUTE";
  name: string;
  path: string | null;
  activeMenu?: string | null;
  icon?: string | null;
  description?: string | null;
}

/**
 * 返回当前路由命中的权限节点元信息（复用 `useAccess` 模块级缓存，零额外请求）。
 * 优先匹配 `routes`（支持 MENU 与非菜单 ROUTE 的 icon/description），再回退 `menus` 最长前缀匹配。
 */
export function useActiveMenu(
  scope: PermissionScope = PERMISSION_SCOPE.ADMIN,
): ActiveNavMeta | undefined {
  const pathname = usePathname();
  const search = useCurrentSearch();
  const { menus, routes } = useAccess(scope);
  return (
    matchAuthorizedRoute(routes, pathname, search) ??
    findActiveMenu(menus ?? [], pathname, search)
  );
}

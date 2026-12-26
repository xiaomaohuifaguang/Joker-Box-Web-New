"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useMenuTree } from "@/hooks/useMenuTree";
import { findActiveMenu } from "@/lib/nav-match";
import { MENU_TYPE, type Menu, type MenuType } from "@/types";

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

/**
 * 返回当前路由命中的菜单项（复用 `useMenuTree` 模块级缓存，零额外请求）。
 * 优先按 `pathname + search` 精确匹配，其次按 `pathname` 最长前缀匹配。
 */
export function useActiveMenu(menuType: MenuType = MENU_TYPE.CONSOLE): Menu | undefined {
  const pathname = usePathname();
  const search = useCurrentSearch();
  const { menu } = useMenuTree(menuType);
  return findActiveMenu(menu ?? [], pathname, search);
}

"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useUser } from "@/hooks/useUser";
import { useMounted } from "@/hooks/useMounted";
import { useAccess } from "@/hooks/useAccess";
import { useCurrentSearch } from "@/hooks/useActiveMenu";
import { hasRouteAccess } from "@/lib/nav-match";
import { PERMISSION_SCOPE } from "@/types";
import { NotFoundPage } from "@/components/NotFoundPage";

// 后台路由鉴权子组件：仅在 user.admin === true 且非 /console 仪表盘时挂载，避免无权用户多发 myAccess(ADMIN)。
function RequireAdminRoute({
  pathname,
  children,
}: {
  pathname: string;
  children: ReactNode;
}) {
  const search = useCurrentSearch();
  const { access, routes, loading, error } = useAccess(PERMISSION_SCOPE.ADMIN);

  if (loading) return null;
  if (error || !access || !hasRouteAccess(routes, pathname, search)) {
    return <NotFoundPage />;
  }
  return <>{children}</>;
}

// 后台守卫：登录 + user.admin + 当前 URL 在 myAccess(ADMIN).routes 内（/console 仪表盘除外）。
// - 未登录 / 非 admin -> 404（隐藏后台存在）
// - admin 但路由不在 routes（普通后台子管理员无权限，URL 直进也挡）-> 404
// - user / 快照加载中 -> 暂不渲染（避免误判）
export function RequireAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mounted = useMounted();
  const { authenticated } = useAuth();
  const { user } = useUser();

  if (!mounted) return null;
  if (!authenticated) {
    return <NotFoundPage />;
  }
  if (!user) return null;
  if (!user.admin) return <NotFoundPage />;
  // /console 仪表盘：admin 即可
  if (pathname === "/console") return <>{children}</>;
  return <RequireAdminRoute pathname={pathname}>{children}</RequireAdminRoute>;
}

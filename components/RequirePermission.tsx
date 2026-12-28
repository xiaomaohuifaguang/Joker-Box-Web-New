"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useMounted } from "@/hooks/useMounted";
import { useAccess } from "@/hooks/useAccess";
import { useCurrentSearch } from "@/hooks/useActiveMenu";
import { hasRouteAccess } from "@/lib/nav-match";
import { PERMISSION_SCOPE } from "@/types";
import { ErrorState } from "@/components/ErrorState";

// 前台导航页的权限守卫：当前 URL 在 myAccess(FRONT).routes 内才放行，否则 404（隐藏页面存在）。
// 后端已按 token 过滤（未登录 = PUBLIC，已登录 = PUBLIC + LOGIN + 角色授权项）；
// 与 Header/侧栏共用 useAccess 缓存，不额外请求。
// 静态导出下这是客户端 UX 层守卫；真正鉴权在后端。
export function RequirePermission({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const search = useCurrentSearch();
  const mounted = useMounted();
  const { access, routes, error } = useAccess(PERMISSION_SCOPE.FRONT);

  // 首帧 / 快照加载中 -> 暂不渲染（避免误判 404）
  if (!mounted || (!access && !error)) return null;
  // 拉取失败或路由未授权 -> 404
  if (!access || !hasRouteAccess(routes, pathname, search)) {
    return (
      <ErrorState
        code="404"
        title="找不到页面"
        message="这个地址不在牌盒里。回首页看看吧。"
      />
    );
  }
  return <>{children}</>;
}

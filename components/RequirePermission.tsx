"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useMounted } from "@/hooks/useMounted";
import { useMenuTree } from "@/hooks/useMenuTree";
import { hasMenuPath } from "@/lib/nav-match";
import { MENU_TYPE } from "@/types";
import { ErrorState } from "@/components/ErrorState";

// 前台导航页的权限守卫：当前路由在前台菜单树内才放行，否则 404（隐藏页面存在）。
// 菜单树由后端按 token 过滤（未登录 = 白名单，已登录 = 白名单 + 有权限项），是唯一判断依据；
// 登录/未登录走同一套逻辑。与 Header/侧栏共用 useMenuTree 缓存，不额外请求。
// 非导航页（不在菜单树里、只需登录）用 RequireAuth。
// 静态导出下这是客户端 UX 层守卫；真正鉴权在后端。
export function RequirePermission({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mounted = useMounted();
  const { menu, error } = useMenuTree(MENU_TYPE.FRONT);

  // 首帧 / 菜单加载中 -> 暂不渲染（避免误判 404）
  if (!mounted || (!menu && !error)) return null;
  // 拉取失败或路由不在菜单树 -> 404
  if (!menu || !hasMenuPath(menu, pathname)) {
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

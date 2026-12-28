"use client";

import type { ReactNode } from "react";
import { StatusPlaque } from "@/components/StatusPlaque";
import { useActiveMenu } from "@/hooks/useActiveMenu";
import { PERMISSION_SCOPE, type PermissionScope } from "@/types";

// 占位页提示：功能未上线时用。未实现的菜单路由建一个 page.tsx 直接渲染 <ComingSoon defaultTitle="..." />。
// 统一走曜石铭牌 StatusPlaque；传 defaultTitle/defaultDescription 时自动联动命中菜单的 name 与 description。
export function ComingSoon({
  title,
  defaultTitle = "敬请期待",
  description,
  defaultDescription = "这个功能还在打磨中，稍后回来看看。",
  scope = PERMISSION_SCOPE.FRONT,
}: {
  title?: string;
  defaultTitle?: string;
  description?: ReactNode;
  defaultDescription?: ReactNode;
  scope?: PermissionScope;
}) {
  const activeMenu = useActiveMenu(scope);
  const menuName = activeMenu?.name?.trim() || undefined;
  const menuDesc = activeMenu?.description?.trim() || undefined;
  const resolvedTitle = title ?? menuName ?? defaultTitle;
  const resolvedDescription =
    description ?? (!title ? menuDesc : undefined) ?? defaultDescription;

  return (
    <StatusPlaque
      code="SOON"
      badge="筹备中"
      tone="brand"
      title={resolvedTitle}
      description={resolvedDescription}
      meta="状态：开发中 · 敬请期待"
    />
  );
}

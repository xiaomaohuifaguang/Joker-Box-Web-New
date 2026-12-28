"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAccess } from "@/hooks/useAccess";
import { PERMISSION_SCOPE, type PermissionScope } from "@/types";

// 按钮级权限显隐门控组件（前端零 superAdmin/admin 跳过特判，纯消费后端 buttonCodes）。
// 可传 code（单项）、anyOf（任一命中）或 allOf（全部命中）；未传 scope 时按路由前缀自动推断。
export function PermissionGate({
  code,
  anyOf,
  allOf,
  scope,
  fallback = null,
  children,
}: {
  code?: string;
  anyOf?: readonly string[];
  allOf?: readonly string[];
  scope?: PermissionScope;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const effectiveScope =
    scope ??
    (pathname.startsWith("/console")
      ? PERMISSION_SCOPE.ADMIN
      : PERMISSION_SCOPE.FRONT);
  const { loading, hasPerm, hasAnyPerm, hasAllPerms } =
    useAccess(effectiveScope);

  if (loading) return <>{fallback}</>;
  if (code !== undefined && !hasPerm(code)) return <>{fallback}</>;
  if (anyOf !== undefined && !hasAnyPerm(anyOf)) return <>{fallback}</>;
  if (allOf !== undefined && !hasAllPerms(allOf)) return <>{fallback}</>;

  return <>{children}</>;
}

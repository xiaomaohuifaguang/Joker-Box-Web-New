"use client";

import { Fragment } from "react";
import { usePathname } from "next/navigation";
import { useMenuTree } from "@/hooks/useMenuTree";
import { findMenuTrail } from "@/lib/nav-match";
import { MENU_TYPE } from "@/types";
import { cn } from "@/lib/utils";

// 前台侧栏模式面包屑（方案 B 无界画布）：轻量斜杠路径，未配在菜单里的页面走友好兜底。
export function FrontBreadcrumb() {
  const pathname = usePathname();
  const { menu } = useMenuTree(MENU_TYPE.FRONT);

  let trail = findMenuTrail(menu ?? [], pathname);
  if (trail.length === 0) {
    if (pathname === "/") {
      trail = ["首页"];
    } else if (pathname === "/settings" || pathname.startsWith("/settings/")) {
      trail = ["个人设置"];
    } else if (pathname === "/dynamicForm") {
      trail = ["表单填写"];
    }
  }

  if (trail.length === 0) return null;

  return (
    <nav aria-label="当前位置" className="flex min-w-0 items-center gap-2 text-sm">
      {trail.map((label, i) => {
        const last = i === trail.length - 1;
        return (
          <Fragment key={`${label}-${i}`}>
            {i > 0 && (
              <span className="text-muted-foreground/40 select-none" aria-hidden="true">
                /
              </span>
            )}
            <span
              className={cn(
                "truncate",
                last ? "font-semibold text-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
          </Fragment>
        );
      })}
    </nav>
  );
}

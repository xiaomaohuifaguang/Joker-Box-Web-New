"use client";

import { Fragment } from "react";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useCurrentSearch } from "@/hooks/useActiveMenu";
import { useAccess } from "@/hooks/useAccess";
import { findNavTrail } from "@/lib/nav-match";
import { PERMISSION_SCOPE } from "@/types";

// 后台顶栏面包屑（方案 C 精工壳体）：纯文本祖先 + 末段精工边框胶囊（支持 ROUTE 追加自身名称）。
export function ConsoleBreadcrumb() {
  const pathname = usePathname();
  const search = useCurrentSearch();
  const { menus, routes } = useAccess(PERMISSION_SCOPE.ADMIN);
  let trail = findNavTrail(menus ?? [], routes, pathname, search);

  if (trail.length === 0 && pathname === "/console") {
    trail = ["仪表盘"];
  }

  if (trail.length === 0) return null;

  return (
    <nav aria-label="当前位置" className="flex min-w-0 items-center gap-1.5 text-xs">
      {trail.map((label, i) => {
        const last = i === trail.length - 1;
        return (
          <Fragment key={`${label}-${i}`}>
            {i > 0 && (
              <ChevronRight className="size-3 shrink-0 text-muted-foreground/60" />
            )}
            {last ? (
              <span className="truncate rounded-md border border-border/70 bg-background px-2 py-0.5 font-medium text-foreground">
                {label}
              </span>
            ) : (
              <span className="truncate text-muted-foreground">{label}</span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}

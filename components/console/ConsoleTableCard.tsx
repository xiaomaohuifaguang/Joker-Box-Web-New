import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// 后台温润数据面板（方案 B · 曜石冠顶台）：
// 与曜石冠顶形成双材质秩序，承托筛选条、轻表头高对比表格与底部分页栏。
// Server Component（不含 "use client"）。
export function ConsoleTableCard({
  toolbar,
  footer,
  children,
  className,
}: {
  toolbar?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border/75 bg-surface shadow-xs",
        className,
      )}
    >
      {toolbar && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/60 px-4 py-3">
          {toolbar}
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-auto [&_thead]:bg-background/40 [&_thead_tr]:border-border/60 [&_thead_th]:h-9 [&_thead_th]:text-[11px] [&_thead_th]:font-medium [&_tbody_tr]:border-border/50 [&_tbody_tr:hover]:bg-brand/[0.04]">
        {children}
      </div>
      {footer && (
        <div className="shrink-0 border-t border-border/60 bg-background/30 px-4 py-2.5">
          {footer}
        </div>
      )}
    </div>
  );
}

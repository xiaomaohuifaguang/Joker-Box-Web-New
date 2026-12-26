"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const PAGE_SIZES = [10, 20, 50];

// 页码：总页数 ≤7 全显示；否则首尾各保留 + 当前页窗口，中间用省略号。
function getPageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, "…", total];
  if (current >= total - 3)
    return [1, "…", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

// 列表分页条（方案 B · 轻盈浮岛）：胶囊每页条数 + 无框圆角页码 + 柔色当前页。
// 手机上页码收成「当前/总数」。
export function DataPagination({
  current,
  size,
  total,
  onCurrentChange,
  onSizeChange,
  className,
}: {
  current: number;
  size: number;
  total: number;
  onCurrentChange: (page: number) => void;
  /** 由调用方决定是否回到第 1 页 */
  onSizeChange: (size: number) => void;
  className?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / size));

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-3 text-xs text-muted-foreground",
        className,
      )}
    >
      <span className="tabular-nums">共 {total.toLocaleString()} 条</span>
      <div className="ml-auto flex items-center gap-1.5">
        <Select
          value={String(size)}
          onValueChange={(v) => onSizeChange(Number(v))}
        >
          <SelectTrigger
            size="sm"
            className="mr-1 h-8 w-24 rounded-full text-xs"
            aria-label="每页条数"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {PAGE_SIZES.map((s) => (
              <SelectItem key={s} value={String(s)} className="text-xs">
                {s} 条/页
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <button
          type="button"
          disabled={current <= 1}
          onClick={() => onCurrentChange(Math.max(1, current - 1))}
          aria-label="上一页"
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35"
        >
          <ChevronLeft className="size-4" />
        </button>

        <span className="px-2 tabular-nums sm:hidden">
          {current} / {totalPages}
        </span>

        <div className="hidden items-center gap-0.5 sm:flex">
          {getPageNumbers(current, totalPages).map((p, i) =>
            p === "…" ? (
              <span
                key={`e-${i}`}
                className="flex size-7 items-center justify-center text-muted-foreground"
              >
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                aria-current={p === current ? "page" : undefined}
                onClick={() => onCurrentChange(p)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full px-1.5 tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  p === current
                    ? "bg-brand/12 font-semibold text-brand"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {p}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          disabled={current >= totalPages}
          onClick={() => onCurrentChange(Math.min(totalPages, current + 1))}
          aria-label="下一页"
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

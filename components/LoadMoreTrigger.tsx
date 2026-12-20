"use client";

import { useEffect, useRef } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// 通用游标分页底部触发器：支持「滚到边缘自动加载（IntersectionObserver）+ 手动兜底按钮」。
// 使用 IntersectionObserver 而非 window scroll，兼容前台 top（文档滚动）、side（容器滚动）及 ScrollArea。
// 发生错误时暂停自动加载防死循环，保留手动点击重试按钮。
export function LoadMoreTrigger({
  hasMore,
  loading,
  error = false,
  onLoadMore,
  auto = true,
  label = "加载更多",
  loadingLabel = "加载中…",
  errorLabel = "加载失败，点击重试",
  endLabel,
  className,
}: {
  hasMore: boolean;
  loading: boolean;
  error?: boolean;
  onLoadMore: () => void;
  /** 是否滚入视口自动触发（二级回复传 false 走纯手动点击）。 */
  auto?: boolean;
  label?: string;
  loadingLabel?: string;
  errorLabel?: string;
  /** 全部加载完毕时可选的末尾提示（不传则不渲染）。 */
  endLabel?: string;
  className?: string;
}) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    if (!auto || !hasMore || loading || error) return;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          onLoadMoreRef.current();
        }
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [auto, hasMore, loading, error]);

  if (!hasMore) {
    if (!endLabel) return null;
    return (
      <p
        className={cn(
          "py-3 text-center text-xs text-muted-foreground/70",
          className,
        )}
      >
        {endLabel}
      </p>
    );
  }

  return (
    <div
      ref={sentinelRef}
      className={cn("flex items-center justify-center py-2", className)}
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={loading}
        onClick={onLoadMore}
        className={cn(
          "h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground",
          error && "text-error hover:text-error",
        )}
      >
        {loading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {loadingLabel}
          </>
        ) : error ? (
          <>
            <RotateCcw className="h-3.5 w-3.5" />
            {errorLabel}
          </>
        ) : (
          label
        )}
      </Button>
    </div>
  );
}

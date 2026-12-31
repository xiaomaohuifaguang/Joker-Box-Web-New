"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import { getDeployList } from "@/lib/api/process";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import type { DeployedProcessDefinition } from "@/types";

const DEF_TINTS = [
  "bg-brand/14 ring-brand/22",
  "bg-info/12 ring-info/22",
  "bg-success/12 ring-success/22",
  "bg-warning/14 ring-warning/25",
  "bg-brand-2/14 ring-brand-2/24",
] as const;

function tintIndex(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % DEF_TINTS.length;
}

// 方案 A · 浮岛签批台：快捷发起流程浮岛网格（3 列卡片直达发起，超过 6 个自动出现搜索框）。
// processCategory：流程分类（路由 [type]，必填）——deployList 按它过滤与校验分类权。
export function StartProcessSection({
  processCategory,
  onStart,
}: {
  processCategory: string;
  onStart: (definitionId: number) => void;
}) {
  const [list, setList] = useState<DeployedProcessDefinition[] | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    getDeployList(processCategory)
      .then((data) => {
        if (!cancelled) setList(data);
      })
      .catch(() => {
        if (!cancelled) setList([]);
      });
    return () => {
      cancelled = true;
    };
  }, [processCategory]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list ?? [];
    return (list ?? []).filter((d) =>
      (d.processName ?? "").toLowerCase().includes(q),
    );
  }, [list, query]);

  if (list == null) {
    return (
      <section className="rounded-2xl border border-border/60 bg-surface/95 p-5 shadow-xs">
        <div className="mb-3.5 flex items-center justify-between">
          <Skeleton className="h-5 w-24 rounded" />
          <Skeleton className="h-4 w-28 rounded" />
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-border/60 bg-surface/95 p-5 shadow-xs">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-sm font-medium text-foreground">发起新流程</h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            共 {list.length} 个已发布流程
          </span>
        </div>

        {list.length > 6 && (
          <div className="relative w-56 max-w-full">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="筛选流程名称…"
              aria-label="筛选可发起流程"
              className="h-8 w-full rounded-full border border-border bg-background/85 pr-7 pl-8 text-xs outline-none placeholder:text-muted-foreground/75 focus:border-brand/50 focus:ring-2 focus:ring-brand/14"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="清除流程筛选"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            )}
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/70 bg-background/35 py-8 text-center text-sm text-muted-foreground">
          暂无已发布的流程可发起。
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/70 bg-background/35 py-8 text-center text-xs text-muted-foreground">
          没有匹配“{query.trim()}”的流程
        </div>
      ) : (
        <div
          className={cn(
            "grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3",
            filtered.length > 9 && "max-h-72 overflow-y-auto pr-1",
          )}
        >
          {filtered.map((d) => {
            const name = d.processName ?? "未命名流程";
            const initial = Array.from(name.trim() || "流")[0]?.toUpperCase() ?? "流";
            const tint = DEF_TINTS[tintIndex(name)];
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => d.id != null && onStart(d.id)}
                className="group flex items-center gap-3 rounded-xl border border-border/60 bg-background/60 p-3 text-left outline-none transition-all hover:-translate-y-0.5 hover:border-brand/45 hover:bg-surface hover:shadow-xs focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg font-brand text-sm font-semibold text-foreground ring-1",
                    tint,
                  )}
                >
                  {initial}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {name}
                  </span>
                  <span className="block font-mono text-[11px] text-muted-foreground">
                    {d.version ? `v${d.version}` : "最新版"}
                  </span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-45 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

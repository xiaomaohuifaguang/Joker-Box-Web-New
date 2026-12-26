"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, RefreshCw, Search, X } from "lucide-react";
import { LoadMoreTrigger } from "@/components/LoadMoreTrigger";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ChatSession } from "@/types";
import { groupSessionsByTime } from "./sessionGroup";

// 伴随面板内历史会话列表（方案 B 轻盈浮岛视图：返回对话 + 刷新 + 全圆角搜索 + 时间分组 + 游标分页）。
export function AiChatSessionList({
  sessions,
  activeId,
  search,
  loading,
  loadingMore,
  hasMore,
  error,
  onSelect,
  onSearch,
  onRefresh,
  onLoadMore,
  onBack,
}: {
  sessions: ChatSession[];
  activeId: string | null;
  search: string;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: boolean;
  onSelect: (sessionId: string, title?: string) => void;
  onSearch: (keyword: string) => void;
  onRefresh: () => void;
  onLoadMore: () => void;
  onBack?: () => void;
}) {
  const [input, setInput] = useState(search);
  const [todayStart] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });

  // 打开列表时刷新首屏一次。
  useEffect(() => {
    onRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 防抖触发服务端搜索（重置游标从首屏拉）。
  useEffect(() => {
    const t = setTimeout(() => {
      onSearch(input);
    }, 300);
    return () => clearTimeout(t);
  }, [input, onSearch]);

  const groups = groupSessionsByTime(sessions, todayStart);

  return (
    <div className="flex min-h-0 flex-1 flex-col px-2.5 pb-2.5">
      <div className="mb-2 flex shrink-0 items-center justify-between gap-2 px-0.5">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回对话
          </button>
        ) : (
          <span className="px-1 font-brand text-sm font-medium text-foreground">历史会话</span>
        )}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="刷新会话列表"
          title="刷新会话列表"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground disabled:opacity-50"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-border/55 bg-background/55">
        <div className="shrink-0 p-2.5 pb-1.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="搜索历史会话…"
              className="h-8 w-full rounded-full bg-background/85 pr-7 pl-8 text-xs ring-1 ring-border/45 outline-none transition-shadow placeholder:text-muted-foreground/75 focus:ring-brand/45"
            />
            {input && (
              <button
                type="button"
                onClick={() => setInput("")}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="清空搜索"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="flex flex-col gap-3 p-2">
            {loading && sessions.length === 0 ? (
              <div className="flex flex-col gap-1.5 p-1">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full rounded-xl" />
                ))}
              </div>
            ) : groups.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                {search ? "无匹配会话" : "暂无历史会话"}
              </div>
            ) : (
              <>
                {groups.map((grp) => (
                  <div key={grp.label} className="flex flex-col gap-0.5">
                    <div className="px-2.5 py-1 text-[11px] text-muted-foreground/75">
                      {grp.label}
                    </div>
                    {grp.items.map((s) => {
                      const active = s.sessionId === activeId;
                      const generating = Boolean(s.generating);
                      const label = s.title || "未命名会话";
                      return (
                        <button
                          key={s.sessionId}
                          type="button"
                          onClick={() => onSelect(s.sessionId, s.title)}
                          title={generating ? `${label}（生成中）` : label}
                          className={cn(
                            "flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors",
                            active
                              ? "bg-background font-medium text-foreground shadow-2xs ring-1 ring-border/50"
                              : "text-foreground/80 hover:bg-background/65",
                          )}
                        >
                          {generating && (
                            <Loader2 className="h-3 w-3 shrink-0 animate-spin text-brand" />
                          )}
                          <span className="min-w-0 flex-1 truncate">{label}</span>
                          {generating ? (
                            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-brand">
                              生成中
                            </span>
                          ) : (
                            <span className="shrink-0 text-[10px] text-muted-foreground/75 tabular-nums">
                              {s.updateTime?.slice(5, 16)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
                <LoadMoreTrigger
                  hasMore={hasMore}
                  loading={loadingMore}
                  error={error}
                  onLoadMore={onLoadMore}
                  label="加载更多会话"
                  endLabel="已显示全部会话"
                />
              </>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}

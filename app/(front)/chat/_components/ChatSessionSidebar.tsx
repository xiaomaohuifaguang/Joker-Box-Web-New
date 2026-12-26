"use client";

import { useEffect, useState } from "react";
import { Loader2, RefreshCw, Search, SquarePen, X } from "lucide-react";
import { groupSessionsByTime } from "@/components/ai-chat/sessionGroup";
import { LoadMoreTrigger } from "@/components/LoadMoreTrigger";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ChatSession } from "@/types";

// /chat 全屏页左侧会话浮岛（方案 B）：桌面端为圆角毛玻璃独立浮岛卡；移动端满贴 Sheet 抽屉。
export function ChatSessionSidebar({
  sessions,
  activeId,
  search,
  loading,
  loadingMore,
  hasMore,
  error,
  floating = true,
  onSelect,
  onNewSession,
  onSearch,
  onRefresh,
  onLoadMore,
}: {
  sessions: ChatSession[];
  activeId: string | null;
  search: string;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: boolean;
  /** 桌面独立浮岛模式（带圆角/边框/毛玻璃）；移动端抽屉内传 false 贴满容器。 */
  floating?: boolean;
  onSelect: (sessionId: string, title?: string) => void;
  onNewSession: () => void;
  onSearch: (keyword: string) => void;
  onRefresh: () => void;
  onLoadMore: () => void;
}) {
  const [input, setInput] = useState(search);
  const [todayStart] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });

  // 防抖触发服务端搜索（清空 cursor 从首屏拉）。
  useEffect(() => {
    const t = setTimeout(() => {
      onSearch(input);
    }, 300);
    return () => clearTimeout(t);
  }, [input, onSearch]);

  const groups = groupSessionsByTime(sessions, todayStart);

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col bg-surface/85 backdrop-blur-md",
        floating && "rounded-2xl border border-border/55 shadow-sm",
      )}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 px-3.5 pt-3.5 pb-2">
        <span className="font-brand text-sm font-medium text-foreground">会话</span>
        <div className="flex items-center gap-1">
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
          <button
            type="button"
            onClick={onNewSession}
            className="inline-flex h-7 items-center gap-1 rounded-full bg-foreground/[0.055] px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-brand/15"
          >
            <SquarePen className="h-3 w-3" />
            新建
          </button>
        </div>
      </div>

      <div className="shrink-0 px-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="搜索…"
            className="h-8 w-full rounded-full bg-background/80 pr-7 pl-8 text-xs ring-1 ring-border/45 outline-none transition-shadow placeholder:text-muted-foreground/75 focus:ring-brand/45"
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
                <Skeleton key={i} className="h-8 w-full rounded-xl" />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              {search ? "无匹配会话" : "暂无历史会话"}
            </p>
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
                            : "text-foreground/78 hover:bg-background/55",
                        )}
                      >
                        {generating && (
                          <Loader2 className="h-3 w-3 shrink-0 animate-spin text-brand" />
                        )}
                        <span className="min-w-0 flex-1 truncate">{label}</span>
                        {generating && (
                          <span
                            className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-brand"
                            aria-label="生成中"
                          />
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
  );
}

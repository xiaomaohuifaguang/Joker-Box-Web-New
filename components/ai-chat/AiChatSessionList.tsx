"use client";

import { useEffect, useState } from "react";
import { Loader2, MessageSquare, Search, X } from "lucide-react";
import { LoadMoreTrigger } from "@/components/LoadMoreTrigger";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ChatSession } from "@/types";

// 伴随面板内历史会话列表（游标分页 + 防抖服务端搜索 + 滚底自动加载/兜底按钮）。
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
}) {
  const [input, setInput] = useState(search);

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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b px-3 py-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="搜索历史会话…"
            className="h-8 pr-7 pl-8 text-xs"
          />
          {input && (
            <button
              type="button"
              onClick={() => setInput("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              aria-label="清空搜索"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col p-2">
          {loading && sessions.length === 0 ? (
            <div className="flex flex-col gap-1.5 p-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full rounded-md" />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {search ? "无匹配会话" : "暂无会话"}
            </div>
          ) : (
            <>
              {sessions.map((s) => {
                const generating = Boolean(s.generating);
                return (
                  <button
                    key={s.sessionId}
                    type="button"
                    onClick={() => onSelect(s.sessionId, s.title)}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent",
                      s.sessionId === activeId && "bg-brand/15 font-medium hover:bg-brand/20",
                    )}
                  >
                    {generating ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand" />
                    ) : (
                      <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className="flex-1 truncate">{s.title || "未命名会话"}</span>
                    {generating ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
                        生成中
                      </span>
                    ) : (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {s.updateTime?.slice(5, 16)}
                      </span>
                    )}
                  </button>
                );
              })}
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

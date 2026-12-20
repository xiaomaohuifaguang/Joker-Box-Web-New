"use client";

import { useEffect, useState } from "react";
import { Loader2, MessageSquare, RefreshCw, Search, SquarePen, X } from "lucide-react";
import { LoadMoreTrigger } from "@/components/LoadMoreTrigger";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ChatSession } from "@/types";

const DAY_MS = 24 * 60 * 60 * 1000;

interface SessionGroup {
  label: string;
  items: ChatSession[];
}

function groupSessionsByTime(
  sessions: ChatSession[],
  todayStart: number,
): SessionGroup[] {
  const buckets: Record<string, ChatSession[]> = {
    今天: [],
    近7天: [],
    近30天: [],
    更早: [],
  };
  const weekStart = todayStart - 6 * DAY_MS;
  const monthStart = todayStart - 29 * DAY_MS;

  for (const s of sessions) {
    const raw = s.updateTime || s.createTime || "";
    const ts = raw ? Date.parse(raw.replace(" ", "T")) : Number.NaN;
    if (Number.isNaN(ts)) {
      buckets["更早"].push(s);
    } else if (ts >= todayStart) {
      buckets["今天"].push(s);
    } else if (ts >= weekStart) {
      buckets["近7天"].push(s);
    } else if (ts >= monthStart) {
      buckets["近30天"].push(s);
    } else {
      buckets["更早"].push(s);
    }
  }

  return (["今天", "近7天", "近30天", "更早"] as const)
    .map((label) => ({ label, items: buckets[label] }))
    .filter((g) => g.items.length > 0);
}

// /chat 全屏页左侧会话栏：新建会话 + 刷新 + 服务端防抖搜索（重置游标）+ 游标滚动加载 + 按时间分组。
export function ChatSessionSidebar({
  sessions,
  activeId,
  search,
  loading,
  loadingMore,
  hasMore,
  error,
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
    <div className="flex h-full min-h-0 flex-col bg-muted/15">
      <div className="flex items-center gap-1.5 border-b p-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 flex-1 justify-start gap-2 bg-background text-xs font-medium"
          onClick={onNewSession}
        >
          <SquarePen className="h-3.5 w-3.5" />
          新建会话
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
          onClick={onRefresh}
          disabled={loading}
          aria-label="刷新会话列表"
          title="刷新会话列表"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
        </Button>
      </div>

      <div className="px-3 pt-2.5 pb-1.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="搜索历史会话…"
            className="h-8 bg-background pr-7 pl-8 text-xs"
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
        <div className="flex flex-col gap-3 p-2">
          {loading && sessions.length === 0 ? (
            <div className="flex flex-col gap-1.5 p-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full rounded-md" />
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
                  <div className="px-2 py-1 text-[11px] font-medium text-muted-foreground/80">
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
                          "flex items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors",
                          active
                            ? "bg-brand/15 font-medium text-foreground hover:bg-brand/20"
                            : "text-foreground/85 hover:bg-accent",
                        )}
                      >
                        {generating ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-brand" />
                        ) : (
                          <MessageSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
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

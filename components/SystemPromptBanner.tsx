"use client";

import { useEffect, useState } from "react";
import { Megaphone, X } from "lucide-react";
import { listActiveSysPrompts } from "@/lib/api/systemPrompt";
import {
  ANON_OWNER,
  getReadIds,
  markRead,
  pruneReadIds,
} from "@/lib/systemPromptRead";
import { useUser } from "@/hooks/useUser";
import { cn } from "@/lib/utils";
import type { SystemPrompt } from "@/types";

// 全局公告横幅（方案 B · 轻盈浮岛）：挂载时拉生效中的系统提示（白名单接口），
// 过滤当前身份已读的后垂直堆叠展示，每条独立可关——点 X = markRead（已登录记 userId 名下、未登录记 anon）。
// 悬浮展示不挤压布局，z-40 让 Header（z-50）滚动时仍盖住它；外层 pointer-events-none 只让卡片本身可点。
// - top 布局（inset=false）：fixed 贴 sticky Header（h-16）下方，right 随 --ai-panel-w 自动避让 AI 面板。
// - side 布局（inset=true）：absolute 贴 SidebarInset 顶栏（h-14）下方，自动避让左导航与右 AI 面板。
export function SystemPromptBanner({ inset = false }: { inset?: boolean }) {
  const { user } = useUser();
  const owner = user?.userId != null ? String(user.userId) : ANON_OWNER;

  // all = 接口返回的活跃公告（null=未加载完）；dismissed = 本次会话内已点 X 的 id
  // （不等 localStorage 快照重算，即时从视图移除；owner 切换（登录）时也不回弹）。
  const [all, setAll] = useState<SystemPrompt[] | null>(null);
  const [dismissed, setDismissed] = useState<number[]>([]);

  useEffect(() => {
    let cancelled = false;
    listActiveSysPrompts({ silent: true })
      .then((list) => {
        if (cancelled) return;
        // 清掉已不在活跃列表里的已读 id（过期/被删的公告），防止 localStorage 越存越多。
        pruneReadIds(list.map((p) => p.id));
        setAll(list);
      })
      .catch(() => {
        // 拉取失败静默：不显示横幅即可，不打断页面。
        if (!cancelled) setAll([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const read = getReadIds(owner);
  const visible = (all ?? []).filter(
    (p) => !read.includes(p.id) && !dismissed.includes(p.id),
  );

  function dismiss(id: number) {
    markRead(owner, id);
    setDismissed((d) => [...d, id]);
  }

  if (visible.length === 0) return null;

  return (
    <div
      className={cn(
        "pointer-events-none z-40 mt-2 flex justify-center",
        inset
          ? "absolute inset-x-0 top-14 px-5"
          : "fixed left-0 top-16 px-4 transition-[right] duration-200",
      )}
      style={inset ? undefined : { right: "var(--ai-panel-w, 0px)" }}
    >
      <div className="flex max-h-[40vh] w-full max-w-[1040px] flex-col gap-2 overflow-auto">
        {visible.map((p) => (
          <div
            key={p.id}
            className="pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-xl border border-brand/25 bg-surface/92 px-4 py-2.5 shadow-md backdrop-blur-md dark:border-brand/30"
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-[3px] bg-brand"
            />
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <Megaphone className="size-3.5" />
            </span>
            <p className="flex-1 pt-0.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground/92">
              {p.prompt}
            </p>
            <button
              type="button"
              onClick={() => dismiss(p.id)}
              aria-label="关闭公告"
              className="mt-0.5 shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { WebsiteGroup } from "@/types";

interface GroupNavProps {
  groups: WebsiteGroup[];
  active: string | null;
  onJump: (index: number) => void;
}

// 分组导航：桌面粘性竖列，移动端吸顶横向 chip 行。
export function GroupNav({ groups, active, onJump }: GroupNavProps) {
  const navRef = useRef<HTMLElement>(null);

  // 移动端把当前 chip 滚到行中间。只动 nav 的 scrollLeft：scrollIntoView 会连带滚动页面，
  // 打断 scroll-spy 所跟随的用户滚动。桌面 nav 不可横滚，scrollTo 无效果。
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!nav || !current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    nav.scrollTo({
      left: current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2,
      behavior: reduce ? "auto" : "smooth",
    });
  }, [active]);

  return (
    <aside className="sticky top-[calc(var(--front-chrome-h,4rem)-0.5rem)] z-10 -mx-4 bg-background px-4 py-2 sm:-mx-6 sm:px-6 md:top-[calc(var(--front-chrome-h,4rem)+0.5rem)] md:mx-0 md:w-48 md:shrink-0 md:self-start md:bg-transparent md:p-0">
      <nav
        ref={navRef}
        aria-label="网站分组"
        className="relative flex gap-2 overflow-x-auto md:flex-col md:gap-1 md:overflow-x-visible"
      >
        {groups.map((g, i) => {
          const isActive = active === g.groupName;
          return (
            <button
              key={g.groupName}
              type="button"
              aria-current={isActive ? "true" : undefined}
              onClick={() => onJump(i)}
              className={cn(
                "relative flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm outline-none transition-colors duration-200 ease-in-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:w-full",
                isActive
                  ? "bg-brand/12 font-medium text-foreground md:before:absolute md:before:inset-y-1.5 md:before:left-0 md:before:w-0.5 md:before:rounded-sm md:before:bg-brand"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <span className="truncate">{g.groupName}</span>
              <span className="text-xs tabular-nums opacity-70 md:ml-auto">
                {g.child.length}
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

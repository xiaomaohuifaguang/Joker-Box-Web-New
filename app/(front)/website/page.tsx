"use client";

import { useEffect, useMemo, useState } from "react";
import { Globe, Search, SearchX, X } from "lucide-react";
import { Container } from "@/components/Container";
import { RequirePermission } from "@/components/RequirePermission";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWebsiteGroups } from "@/hooks/useWebsiteGroups";
import type { WebsiteGroup } from "@/types";
import { GroupNav } from "./_components/GroupNav";
import { WebsiteCard } from "./_components/WebsiteCard";
import { WebsiteEmptyState } from "./_components/WebsiteEmptyState";
import { WebsiteSkeleton } from "./_components/WebsiteSkeleton";

// 组名命中保留整组，否则只保留标题/简介/地址命中的网站，空组丢弃。
function filterGroups(groups: WebsiteGroup[], keyword: string): WebsiteGroup[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return groups;
  return groups.flatMap((g) => {
    if (g.groupName.toLowerCase().includes(q)) return [g];
    const child = g.child.filter((w) =>
      [w.title, w.description, w.url].some((v) =>
        (v ?? "").toLowerCase().includes(q),
      ),
    );
    return child.length > 0 ? [{ ...g, child }] : [];
  });
}

// 收藏网站：导航页（通常配成白名单，未登录可见），RequirePermission（前台菜单树）守卫。
export default function WebsitePage() {
  return (
    <RequirePermission>
      <Website />
    </RequirePermission>
  );
}

// 搜索 + 左粘性分组导航（点跳转 + scroll-spy 高亮）+ 右分组内容。
function Website() {
  const { groups, loading } = useWebsiteGroups();
  const [active, setActive] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const allGroups = useMemo(() => groups ?? [], [groups]);
  const visibleGroups = useMemo(
    () => filterGroups(allGroups, query),
    [allGroups, query],
  );
  const searching = query.trim().length > 0;
  const matchCount = visibleGroups.reduce((n, g) => n + g.child.length, 0);

  // scroll-spy：分组进入视口顶部条带时高亮。用 IntersectionObserver 而非 window scroll——
  // 前台可切侧栏布局后滚动容器是 inset 内部 div，window scroll 不触发；IO root=null 会
  // 自动处理祖先 overflow 裁剪，顶栏/侧栏两种布局都对。
  useEffect(() => {
    if (visibleGroups.length === 0) return;
    const sections = visibleGroups
      .map((_, i) => document.getElementById(`group-${i}`))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // 条带内可能同时有两个分组（切换瞬间）：取文档序最靠上的
        const first = sections.find((s) => visible.has(s.id));
        if (first) {
          const i = Number(first.id.replace("group-", ""));
          setActive(visibleGroups[i].groupName);
        }
      },
      // 顶部 80px = sticky chrome（--front-chrome-h）+ 缓冲；底部压掉 70% 屏，
      // 只留顶部一条带 -> 条带内的分组即「当前」
      { rootMargin: "-80px 0px -70% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [visibleGroups]);

  function jumpTo(i: number) {
    const el = document.getElementById(`group-${i}`);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <Container className="py-8 md:py-12">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-page-title font-semibold">收藏网站</h1>
          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            {searching
              ? `找到 ${matchCount} 个网站`
              : "常用站点聚合，按分组整理。"}
          </p>
        </div>
        <div className="relative sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
            }}
            disabled={loading || allGroups.length === 0}
            placeholder="搜索网站、简介或分组"
            aria-label="搜索收藏网站"
            autoComplete="off"
            className="px-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="清除搜索"
              className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors duration-200 ease-in-out hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
        </div>
      </header>

      {loading ? (
        <WebsiteSkeleton />
      ) : allGroups.length === 0 ? (
        <WebsiteEmptyState icon={Globe} title="暂无收藏网站" />
      ) : visibleGroups.length === 0 ? (
        <WebsiteEmptyState icon={SearchX} title={`没有找到与“${query.trim()}”相关的网站`}>
          <Button variant="outline" size="sm" onClick={() => setQuery("")}>
            清除搜索
          </Button>
        </WebsiteEmptyState>
      ) : (
        <div className="flex flex-col gap-4 md:flex-row md:gap-6">
          <GroupNav groups={visibleGroups} active={active} onJump={jumpTo} />

          {/* 底部留白：让最后几个分组也能滚到顶部，点击跳转和 scroll-spy 才成立 */}
          <div className="flex min-w-0 flex-1 flex-col gap-10 pb-[calc(100svh-5rem)]">
            {visibleGroups.map((g, i) => (
              <section
                key={g.groupName}
                id={`group-${i}`}
                className="scroll-mt-[calc(var(--front-chrome-h,4rem)+4rem)] md:scroll-mt-[calc(var(--front-chrome-h,4rem)+1rem)]"
              >
                <div className="mb-3 flex items-center gap-3">
                  <h2 className="text-section font-semibold">{g.groupName}</h2>
                  <span className="rounded-sm bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">
                    {g.child.length}
                  </span>
                  <span aria-hidden className="h-px flex-1 bg-border" />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {g.child.map((w) => (
                    <WebsiteCard key={w.url} site={w} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </Container>
  );
}

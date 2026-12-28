"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Globe, Search, SearchX, X } from "lucide-react";
import { Container } from "@/components/Container";
import { RequirePermission } from "@/components/RequirePermission";
import { Button } from "@/components/ui/button";
import { useActiveMenu } from "@/hooks/useActiveMenu";
import { useWebsiteGroups } from "@/hooks/useWebsiteGroups";
import { PERMISSION_SCOPE, type WebsiteGroup } from "@/types";
import { ALL_WEBSITE_GROUPS, GroupNav } from "./_components/GroupNav";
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

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

// 收藏网站：导航页（通常配成白名单，未登录可见），RequirePermission（前台菜单树）守卫。
export default function WebsitePage() {
  return (
    <RequirePermission>
      <Website />
    </RequirePermission>
  );
}

// 方案 B · 搜寻门户：居中标题 + 悬浮搜索胶囊 + 分组筛选胶囊 + 4 列轻盈卡片网格。
function Website() {
  const { groups, loading } = useWebsiteGroups();
  const activeMenu = useActiveMenu(PERMISSION_SCOPE.FRONT);
  const [query, setQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string>(ALL_WEBSITE_GROUPS);
  const searchRef = useRef<HTMLInputElement>(null);

  const menuTitle = activeMenu?.name?.trim() || "收藏网站";
  const menuDesc =
    activeMenu?.description?.trim() || "常用站点聚合，按分组整理，随时直达。";

  const allGroups = useMemo(() => groups ?? [], [groups]);
  const totalCount = useMemo(
    () => allGroups.reduce((n, g) => n + g.child.length, 0),
    [allGroups],
  );
  const filteredByQuery = useMemo(
    () => filterGroups(allGroups, query),
    [allGroups, query],
  );
  const matchCount = useMemo(
    () => filteredByQuery.reduce((n, g) => n + g.child.length, 0),
    [filteredByQuery],
  );
  const effectiveGroup =
    selectedGroup !== ALL_WEBSITE_GROUPS &&
    !allGroups.some((g) => g.groupName === selectedGroup)
      ? ALL_WEBSITE_GROUPS
      : selectedGroup;

  const groupNavItems = useMemo(() => {
    const matchedCounts = new Map(
      filteredByQuery.map((g) => [g.groupName, g.child.length]),
    );
    return allGroups.map((g) => ({
      groupName: g.groupName,
      count: matchedCounts.get(g.groupName) ?? 0,
    }));
  }, [allGroups, filteredByQuery]);

  const visibleGroups =
    effectiveGroup === ALL_WEBSITE_GROUPS
      ? filteredByQuery
      : filteredByQuery.filter((g) => g.groupName === effectiveGroup);
  const flatSites = visibleGroups.flatMap((g) => g.child);
  const searching = query.trim().length > 0;
  const searchDisabled = loading || allGroups.length === 0;

  // 快捷聚焦：非可编辑状态下按 `/` 聚焦搜索框。
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.key !== "/" ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        isEditableTarget(e.target)
      ) {
        return;
      }
      const input = searchRef.current;
      if (!input || input.disabled) return;
      e.preventDefault();
      input.focus();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <Container className="max-w-6xl flex-1 space-y-7 py-8 md:py-12">
      <header className="flex flex-col items-center text-center">
        <h1 className="font-brand text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
          {menuTitle}
        </h1>
        <p
          className="mt-2 max-w-lg text-sm text-muted-foreground"
          aria-live="polite"
        >
          {searching
            ? effectiveGroup === ALL_WEBSITE_GROUPS
              ? `找到 ${matchCount} 个网站`
              : `当前分组找到 ${flatSites.length} 个网站（全部共 ${matchCount} 个）`
            : menuDesc}
        </p>

        <div className="relative mt-6 w-full max-w-xl">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
            }}
            disabled={searchDisabled}
            placeholder={
              totalCount > 0
                ? `搜索 ${totalCount} 个常用站点、简介或域名…`
                : "搜索网站、简介或分组…"
            }
            aria-label="搜索收藏网站"
            autoComplete="off"
            className="h-12 w-full rounded-full border border-border/70 bg-surface/95 pr-16 pl-11 text-sm shadow-md backdrop-blur-md outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/70 focus:border-brand/50 focus:ring-[3px] focus:ring-brand/14 disabled:cursor-not-allowed disabled:opacity-60"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
              aria-label="清除搜索"
              className="absolute top-1/2 right-3.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden />
            </button>
          ) : (
            !searchDisabled && (
              <kbd
                aria-hidden
                className="pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 rounded-md border border-border/70 bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block"
              >
                /
              </kbd>
            )
          )}
        </div>

        {!loading && allGroups.length > 0 && (
          <GroupNav
            groups={groupNavItems}
            totalCount={matchCount}
            selected={effectiveGroup}
            onSelect={setSelectedGroup}
          />
        )}
      </header>

      {loading ? (
        <WebsiteSkeleton />
      ) : allGroups.length === 0 ? (
        <WebsiteEmptyState icon={Globe} title="暂无收藏网站" />
      ) : flatSites.length === 0 ? (
        <WebsiteEmptyState
          icon={SearchX}
          title={
            searching && effectiveGroup !== ALL_WEBSITE_GROUPS
              ? `分组“${effectiveGroup}”中没有找到与“${query.trim()}”相关的网站`
              : searching
                ? `没有找到与“${query.trim()}”相关的网站`
                : `分组“${effectiveGroup}”暂无网站`
          }
        >
          <div className="flex flex-wrap items-center justify-center gap-2">
            {effectiveGroup !== ALL_WEBSITE_GROUPS && matchCount > 0 && (
              <Button
                variant="default"
                size="sm"
                onClick={() => setSelectedGroup(ALL_WEBSITE_GROUPS)}
              >
                查看全部结果（{matchCount}）
              </Button>
            )}
            {searching && (
              <Button variant="outline" size="sm" onClick={() => setQuery("")}>
                清除搜索
              </Button>
            )}
            {!searching && effectiveGroup !== ALL_WEBSITE_GROUPS && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedGroup(ALL_WEBSITE_GROUPS)}
              >
                返回全部
              </Button>
            )}
          </div>
        </WebsiteEmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {flatSites.map((w) => (
            <WebsiteCard
              key={w.id ?? `${w.groupName}-${w.url}`}
              site={w}
              showGroupBadge={effectiveGroup === ALL_WEBSITE_GROUPS}
            />
          ))}
        </div>
      )}
    </Container>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  CheckSquare,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FolderOpen,
  Layers,
  RotateCcw,
  Search,
  Server,
  Square,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { TriCheckbox, triState } from "@/components/TriCheckbox";
import { cn } from "@/lib/utils";
import { apiPathKey, type ApiPathBindItem, type ApiPathBindServer } from "@/types";

type StatusFilter = "all" | "selected" | "unselected" | "diff";

type Scope =
  | { kind: "all" }
  | { kind: "server"; server: string }
  | { kind: "group"; server: string; groupName: string };

interface IndexedGroup {
  server: string;
  groupName: string;
  id: string;
  apiPaths: ApiPathBindItem[];
  selectableKeys: string[];
  whitelistCount: number;
}

interface IndexedServer {
  server: string;
  groups: IndexedGroup[];
  selectableKeys: string[];
  whitelistCount: number;
}

interface FilteredGroup {
  server: string;
  groupName: string;
  id: string;
  apiPaths: ApiPathBindItem[];
  selectableKeys: string[];
  allGroupSelectableKeys: string[];
}

interface FilteredServer {
  server: string;
  groups: FilteredGroup[];
  allServerSelectableKeys: string[];
}

function groupId(server: string, groupName: string): string {
  return `${server}||${groupName}`;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightText({
  text,
  tokens,
}: {
  text: string;
  tokens: string[];
}) {
  if (!text || tokens.length === 0) return <>{text}</>;
  const pattern = tokens.map(escapeRegExp).join("|");
  const regex = new RegExp(`(${pattern})`, "gi");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          <mark
            key={idx}
            className="rounded-xs bg-warning/25 px-0.5 text-foreground"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        ),
      )}
    </>
  );
}

// api 绑定选择器：左服务/分组导航 + 右接口明细（Master-Detail）。
// 白名单 api（whiteList=1）不计入可选、禁用勾选（无需绑定），默认隐藏可切换显示。
// 选中集合由父级持有（受控）；传入 initialSelected 可展示本次改动 (+N / -M) 并支持查看变更与重置。
// disabled=true 时保持搜索/筛选/浏览可用，仅禁用勾选与重置操作。
// 共用于 permission-manager（权限节点绑 api）与 role-manager（角色绑 api）。
export function ApiPathBindingTree({
  tree,
  loading,
  selected,
  initialSelected,
  disabled = false,
  onSelectedChange,
  className,
}: {
  tree: ApiPathBindServer[] | null;
  loading: boolean;
  selected: Set<string>;
  initialSelected?: Set<string>;
  disabled?: boolean;
  onSelectedChange: (next: Set<string>) => void;
  className?: string;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [hideWhitelist, setHideWhitelist] = useState(true);
  const [scope, setScope] = useState<Scope | null>(null);
  const [collapsedServers, setCollapsedServers] = useState<Set<string>>(
    () => new Set(),
  );

  // 预索引整棵树：每个服务与分组的可选 key、白名单计数。
  const indexed = useMemo(() => {
    const servers: IndexedServer[] = [];
    const allSelectableKeys: string[] = [];
    let totalWhitelist = 0;

    for (const svc of tree ?? []) {
      const svcKeys: string[] = [];
      let svcWhite = 0;
      const groups: IndexedGroup[] = [];

      for (const grp of svc.groups) {
        const grpKeys: string[] = [];
        let grpWhite = 0;
        for (const ap of grp.apiPaths) {
          if (ap.whiteList === "1") {
            grpWhite++;
          } else {
            grpKeys.push(apiPathKey(ap.server, ap.path));
          }
        }
        svcKeys.push(...grpKeys);
        svcWhite += grpWhite;
        groups.push({
          server: svc.server,
          groupName: grp.groupName,
          id: groupId(svc.server, grp.groupName),
          apiPaths: grp.apiPaths,
          selectableKeys: grpKeys,
          whitelistCount: grpWhite,
        });
      }

      allSelectableKeys.push(...svcKeys);
      totalWhitelist += svcWhite;
      servers.push({
        server: svc.server,
        groups,
        selectableKeys: svcKeys,
        whitelistCount: svcWhite,
      });
    }

    return { servers, allSelectableKeys, totalWhitelist };
  }, [tree]);

  // 变更集（相对 initialSelected）。
  const diff = useMemo(() => {
    if (!initialSelected) {
      return { added: new Set<string>(), removed: new Set<string>() };
    }
    const added = new Set<string>();
    const removed = new Set<string>();
    for (const k of selected) {
      if (!initialSelected.has(k)) added.add(k);
    }
    for (const k of initialSelected) {
      if (!selected.has(k)) removed.add(k);
    }
    return { added, removed };
  }, [initialSelected, selected]);

  const hasDiff = diff.added.size > 0 || diff.removed.size > 0;
  // 若筛选在 diff 模式但改动已清零，自动视作 all（无需在 effect 里 setState）。
  const effectiveFilter: StatusFilter =
    filter === "diff" && !hasDiff ? "all" : filter;

  // 多关键词空格拆分（AND 匹配）。
  const tokens = useMemo(
    () =>
      search
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [search],
  );

  // 按搜索词、状态筛选、隐藏白名单过滤树，供左导航和右明细共同消费。
  const filteredServers = useMemo<FilteredServer[]>(() => {
    const result: FilteredServer[] = [];
    for (const svc of indexed.servers) {
      const groups: FilteredGroup[] = [];
      for (const grp of svc.groups) {
        const matchedApis: ApiPathBindItem[] = [];
        const matchedSelectableKeys: string[] = [];

        for (const ap of grp.apiPaths) {
          const isWhite = ap.whiteList === "1";
          if (hideWhitelist && isWhite) continue;

          const key = apiPathKey(ap.server, ap.path);
          if (effectiveFilter === "selected") {
            if (isWhite || !selected.has(key)) continue;
          } else if (effectiveFilter === "unselected") {
            if (isWhite || selected.has(key)) continue;
          } else if (effectiveFilter === "diff") {
            if (!diff.added.has(key) && !diff.removed.has(key)) continue;
          }

          if (tokens.length > 0) {
            const haystack =
              `${ap.path} ${ap.name} ${grp.groupName} ${svc.server}`.toLowerCase();
            if (!tokens.every((t) => haystack.includes(t))) continue;
          }

          matchedApis.push(ap);
          if (!isWhite) matchedSelectableKeys.push(key);
        }

        if (matchedApis.length > 0) {
          groups.push({
            server: svc.server,
            groupName: grp.groupName,
            id: grp.id,
            apiPaths: matchedApis,
            selectableKeys: matchedSelectableKeys,
            allGroupSelectableKeys: grp.selectableKeys,
          });
        }
      }

      if (groups.length > 0) {
        result.push({
          server: svc.server,
          groups,
          allServerSelectableKeys: svc.selectableKeys,
        });
      }
    }
    return result;
  }, [indexed.servers, hideWhitelist, effectiveFilter, selected, diff, tokens]);

  const totalMatchedApiCount = useMemo(() => {
    let n = 0;
    for (const svc of filteredServers) {
      for (const grp of svc.groups) n += grp.apiPaths.length;
    }
    return n;
  }, [filteredServers]);

  const totalSelectedCount = useMemo(() => {
    let n = 0;
    for (const k of indexed.allSelectableKeys) {
      if (selected.has(k)) n++;
    }
    return n;
  }, [indexed.allSelectableKeys, selected]);

  // 解析当前有效选中作用域：若用户尚未点选或原分组在当前筛选下已不存在，平滑回退。
  const effectiveScope: Scope = (() => {
    if (scope?.kind === "all") return scope;

    if (scope?.kind === "server") {
      if (filteredServers.some((s) => s.server === scope.server)) return scope;
      return { kind: "all" };
    }

    if (scope?.kind === "group") {
      const targetId = groupId(scope.server, scope.groupName);
      for (const svc of filteredServers) {
        if (svc.groups.some((g) => g.id === targetId)) return scope;
      }
      return { kind: "all" };
    }

    // 初始未选择时：非筛选态默认落第一个分组（列表短且清爽），筛选/搜索态看全部。
    if (tokens.length === 0 && effectiveFilter === "all") {
      const firstSvc = filteredServers[0];
      const firstGrp = firstSvc?.groups[0];
      if (firstSvc && firstGrp) {
        return {
          kind: "group",
          server: firstSvc.server,
          groupName: firstGrp.groupName,
        };
      }
    }
    return { kind: "all" };
  })();

  // 右侧当前要展示的分组切片。
  const visibleGroups: FilteredGroup[] = (() => {
    if (effectiveScope.kind === "all") {
      return filteredServers.flatMap((s) => s.groups);
    }
    if (effectiveScope.kind === "server") {
      const svc = filteredServers.find(
        (s) => s.server === effectiveScope.server,
      );
      return svc ? svc.groups : [];
    }
    const targetId = groupId(effectiveScope.server, effectiveScope.groupName);
    for (const svc of filteredServers) {
      const grp = svc.groups.find((g) => g.id === targetId);
      if (grp) return [grp];
    }
    return [];
  })();

  // 右侧当前展示的「可勾选」key 集合（供右侧「全选当前 / 取消当前」使用）。
  const visibleSelectableKeys = visibleGroups.flatMap((g) => g.selectableKeys);
  const visibleSelectedCount = visibleSelectableKeys.filter((k) =>
    selected.has(k),
  ).length;
  const visibleApiTotal = visibleGroups.reduce(
    (acc, g) => acc + g.apiPaths.length,
    0,
  );

  // 批量勾选 / 取消工具函数。
  function toggleKeys(keys: string[], forceSelect?: boolean) {
    if (disabled || keys.length === 0) return;
    const next = new Set(selected);
    const shouldSelect =
      forceSelect !== undefined
        ? forceSelect
        : triState(keys, selected) !== "all";
    if (shouldSelect) {
      for (const k of keys) next.add(k);
    } else {
      for (const k of keys) next.delete(k);
    }
    onSelectedChange(next);
  }

  function toggleOne(key: string) {
    if (disabled) return;
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onSelectedChange(next);
  }

  function toggleServerCollapse(server: string) {
    setCollapsedServers((prev) => {
      const next = new Set(prev);
      if (next.has(server)) next.delete(server);
      else next.add(server);
      return next;
    });
  }

  const allCollapsed =
    filteredServers.length > 0 &&
    filteredServers.every((s) => collapsedServers.has(s.server));

  function toggleAllCollapse() {
    if (allCollapsed) {
      setCollapsedServers(new Set());
    } else {
      setCollapsedServers(new Set(filteredServers.map((s) => s.server)));
    }
  }

  function handleSearchChange(val: string) {
    const wasEmpty = search.trim() === "";
    const isNowNonEmpty = val.trim() !== "";
    setSearch(val);
    // 开始输入搜索词时切到「全部」视图，跨分组即时看到所有命中项。
    if (wasEmpty && isNowNonEmpty) {
      setScope({ kind: "all" });
    }
  }

  function handleFilterChange(nextFilter: StatusFilter) {
    setFilter(nextFilter);
    // 切到「已选 / 变更」时切到「全部」视图，一览完整清单。
    if (nextFilter === "selected" || nextFilter === "diff") {
      setScope({ kind: "all" });
    }
  }

  if (loading) {
    return (
      <div
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-lg border bg-surface",
          className,
        )}
      >
        <div className="flex items-center gap-2 border-b p-2.5">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 w-44" />
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[260px_1fr] md:divide-x">
          <div className="flex flex-col gap-2 p-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
          <div className="flex flex-col gap-2 p-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!tree || tree.length === 0) {
    return (
      <div
        className={cn(
          "flex h-full items-center justify-center rounded-lg border bg-surface p-6",
          className,
        )}
      >
        <p className="text-sm text-muted-foreground">暂无可绑定的 api 路径</p>
      </div>
    );
  }

  const scopeTitle =
    effectiveScope.kind === "all"
      ? tokens.length > 0
        ? "全部匹配结果"
        : effectiveFilter === "selected"
          ? "全部已选接口"
          : effectiveFilter === "unselected"
            ? "全部未选接口"
            : effectiveFilter === "diff"
              ? "本次变更明细"
              : "全部接口"
      : effectiveScope.kind === "server"
        ? effectiveScope.server
        : `${effectiveScope.server} / ${effectiveScope.groupName}`;

  const showGroupHeaders = effectiveScope.kind !== "group";

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden rounded-lg border bg-surface",
        className,
      )}
    >
      {/* 顶部工具栏：搜索 + 状态分段筛选 + 隐藏白名单 */}
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/20 px-3 py-2">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="搜索路径、名称、分组或服务（空格多词）"
            className="h-8 bg-background pr-7 pl-8 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => handleSearchChange("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              aria-label="清空搜索"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* 状态筛选分段 */}
        <div
          role="group"
          aria-label="筛选状态"
          className="inline-flex items-center rounded-md border bg-background p-0.5 text-xs"
        >
          {(
            [
              { value: "all", label: "全部" },
              { value: "selected", label: `已选 ${totalSelectedCount}` },
              { value: "unselected", label: "未选" },
            ] as const
          ).map((item) => {
            const active = effectiveFilter === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => handleFilterChange(item.value)}
                className={cn(
                  "rounded-xs px-2.5 py-1 font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* 隐藏白名单开关 */}
        {indexed.totalWhitelist > 0 && (
          <label className="flex cursor-pointer items-center gap-1.5 rounded-md border bg-background px-2.5 py-1 text-xs text-muted-foreground select-none hover:text-foreground">
            <input
              type="checkbox"
              checked={hideWhitelist}
              onChange={(e) => setHideWhitelist(e.target.checked)}
              className="h-3.5 w-3.5 accent-primary"
            />
            <span>隐藏白名单</span>
            <span className="font-mono text-[11px] opacity-80">
              ({indexed.totalWhitelist})
            </span>
          </label>
        )}
      </div>

      {/* 主体双栏：左服务/分组导航 + 右接口列表 */}
      <div className="grid min-h-0 flex-1 grid-cols-1 divide-y md:grid-cols-[264px_1fr] md:divide-x md:divide-y-0">
        {/* 左栏：服务 -> 分组导航 */}
        <div className="flex max-h-44 min-h-0 flex-col bg-muted/15 md:max-h-none">
          <div className="flex items-center justify-between border-b px-2.5 py-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              服务与分组
            </span>
            {filteredServers.length > 1 && (
              <button
                type="button"
                onClick={toggleAllCollapse}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                title={allCollapsed ? "展开全部服务" : "折叠全部服务"}
              >
                {allCollapsed ? (
                  <ChevronsUpDown className="h-3 w-3" />
                ) : (
                  <ChevronsDownUp className="h-3 w-3" />
                )}
                <span>{allCollapsed ? "展开" : "折叠"}</span>
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
            {/* 「全部」总览入口 */}
            <button
              type="button"
              onClick={() => setScope({ kind: "all" })}
              className={cn(
                "mb-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                effectiveScope.kind === "all"
                  ? "bg-accent font-medium text-accent-foreground"
                  : "text-foreground/85 hover:bg-accent/60",
              )}
            >
              <Layers className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">全部接口</span>
              <span className="ml-auto shrink-0 font-mono text-[11px] text-muted-foreground">
                {totalMatchedApiCount}
              </span>
            </button>

            {filteredServers.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                无匹配分组
              </p>
            ) : (
              <div className="flex flex-col gap-0.5">
                {filteredServers.map((svc) => {
                  const collapsed = collapsedServers.has(svc.server);
                  const svcState = triState(
                    svc.allServerSelectableKeys,
                    selected,
                  );
                  const svcHit = svc.allServerSelectableKeys.filter((k) =>
                    selected.has(k),
                  ).length;
                  const svcActive =
                    effectiveScope.kind === "server" &&
                    effectiveScope.server === svc.server;

                  return (
                    <div key={svc.server} className="flex flex-col">
                      {/* 服务行 */}
                      <div
                        className={cn(
                          "flex items-center gap-1 rounded-md px-1 py-1 transition-colors",
                          svcActive
                            ? "bg-accent text-accent-foreground"
                            : "hover:bg-accent/60",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => toggleServerCollapse(svc.server)}
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground"
                          aria-label={collapsed ? "展开服务" : "折叠服务"}
                        >
                          <ChevronRight
                            className={cn(
                              "h-3.5 w-3.5 transition-transform",
                              !collapsed && "rotate-90",
                            )}
                          />
                        </button>
                        <TriCheckbox
                          state={svcState}
                          disabled={disabled || svc.allServerSelectableKeys.length === 0}
                          ariaLabel={`全选服务 ${svc.server}`}
                          onChange={() =>
                            toggleKeys(svc.allServerSelectableKeys)
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setScope({ kind: "server", server: svc.server })
                          }
                          title={svc.server}
                          className="flex min-w-0 flex-1 items-center gap-1.5 pl-1 text-left"
                        >
                          <Server className="h-3 w-3 shrink-0 text-muted-foreground" />
                          <span className="truncate text-xs font-medium">
                            <HighlightText text={svc.server} tokens={tokens} />
                          </span>
                          <span
                            className={cn(
                              "ml-auto shrink-0 font-mono text-[11px]",
                              svcHit > 0
                                ? "font-medium text-foreground"
                                : "text-muted-foreground",
                            )}
                          >
                            {svcHit}/{svc.allServerSelectableKeys.length}
                          </span>
                        </button>
                      </div>

                      {/* 服务下分组 */}
                      {!collapsed && (
                        <div className="mt-0.5 ml-3 flex flex-col gap-0.5 border-l border-border/70 pl-1.5">
                          {svc.groups.map((grp) => {
                            const grpState = triState(
                              grp.allGroupSelectableKeys,
                              selected,
                            );
                            const grpHit = grp.allGroupSelectableKeys.filter(
                              (k) => selected.has(k),
                            ).length;
                            const grpActive =
                              effectiveScope.kind === "group" &&
                              effectiveScope.server === grp.server &&
                              effectiveScope.groupName === grp.groupName;

                            return (
                              <div
                                key={grp.id}
                                className={cn(
                                  "flex items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors",
                                  grpActive
                                    ? "bg-accent font-medium text-accent-foreground"
                                    : "text-foreground/85 hover:bg-accent/60",
                                )}
                              >
                                <TriCheckbox
                                  state={grpState}
                                  disabled={
                                    disabled || grp.allGroupSelectableKeys.length === 0
                                  }
                                  ariaLabel={`全选分组 ${grp.groupName}`}
                                  onChange={() =>
                                    toggleKeys(grp.allGroupSelectableKeys)
                                  }
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setScope({
                                      kind: "group",
                                      server: grp.server,
                                      groupName: grp.groupName,
                                    })
                                  }
                                  title={grp.groupName}
                                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                                >
                                  <span className="truncate text-xs">
                                    <HighlightText
                                      text={grp.groupName}
                                      tokens={tokens}
                                    />
                                  </span>
                                  <span
                                    className={cn(
                                      "ml-auto shrink-0 rounded px-1 font-mono text-[11px]",
                                      grpHit > 0
                                        ? "bg-primary/12 font-medium text-primary"
                                        : "text-muted-foreground",
                                    )}
                                  >
                                    {grpHit}/{grp.allGroupSelectableKeys.length}
                                  </span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 右栏：接口明细列表 */}
        <div className="flex min-h-0 flex-col bg-background">
          {/* 右栏标题与批量操作 */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-surface/60 px-3 py-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="truncate text-xs font-medium text-foreground"
                title={scopeTitle}
              >
                {scopeTitle}
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                {visibleSelectedCount}/{visibleSelectableKeys.length} 可选
                {visibleApiTotal > visibleSelectableKeys.length &&
                  ` · ${visibleApiTotal - visibleSelectableKeys.length} 白名单`}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 gap-1 px-2 text-xs"
                disabled={
                  disabled ||
                  visibleSelectableKeys.length === 0 ||
                  visibleSelectedCount === visibleSelectableKeys.length
                }
                onClick={() => toggleKeys(visibleSelectableKeys, true)}
              >
                <CheckSquare className="h-3.5 w-3.5" />
                全选当前
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 gap-1 px-2 text-xs"
                disabled={disabled || visibleSelectedCount === 0}
                onClick={() => toggleKeys(visibleSelectableKeys, false)}
              >
                <Square className="h-3.5 w-3.5" />
                取消当前
              </Button>
            </div>
          </div>

          {/* 接口滚动列表 */}
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {visibleGroups.length === 0 ? (
              <div className="flex h-full min-h-40 flex-col items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                <FolderOpen className="h-6 w-6 opacity-40" />
                <p>
                  {tokens.length > 0
                    ? "没有找到匹配的 api 路径"
                    : effectiveFilter === "selected"
                      ? "当前未勾选任何 api 路径"
                      : effectiveFilter === "unselected"
                        ? "当前所有可选 api 均已勾选"
                        : "当前视图下无 api 路径"}
                </p>
                {(tokens.length > 0 || effectiveFilter !== "all") && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-1 h-7 text-xs"
                    onClick={() => {
                      setSearch("");
                      setFilter("all");
                    }}
                  >
                    清除筛选条件
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {visibleGroups.map((grp) => {
                  const grpDisplayedState = triState(
                    grp.selectableKeys,
                    selected,
                  );
                  const grpDisplayedHit = grp.selectableKeys.filter((k) =>
                    selected.has(k),
                  ).length;

                  return (
                    <div key={grp.id} className="flex flex-col gap-0.5">
                      {showGroupHeaders && (
                        <div className="sticky top-0 z-10 flex items-center gap-2 rounded-md border bg-muted/85 px-2.5 py-1 backdrop-blur-xs">
                          <TriCheckbox
                            state={grpDisplayedState}
                            disabled={disabled || grp.selectableKeys.length === 0}
                            ariaLabel={`勾选分组 ${grp.groupName}`}
                            onChange={() => toggleKeys(grp.selectableKeys)}
                          />
                          <span className="truncate text-xs font-medium text-foreground">
                            {effectiveScope.kind === "all" && (
                              <span className="text-muted-foreground">
                                <HighlightText
                                  text={grp.server}
                                  tokens={tokens}
                                />
                                {" / "}
                              </span>
                            )}
                            <HighlightText
                              text={grp.groupName}
                              tokens={tokens}
                            />
                          </span>
                          <span className="ml-auto shrink-0 font-mono text-[11px] text-muted-foreground">
                            {grpDisplayedHit}/{grp.selectableKeys.length}
                          </span>
                        </div>
                      )}

                      <div className="flex flex-col divide-y divide-border/40">
                        {grp.apiPaths.map((ap) => {
                          const key = apiPathKey(ap.server, ap.path);
                          const isWhite = ap.whiteList === "1";
                          const checked = selected.has(key);
                          const isAdded = diff.added.has(key);
                          const isRemoved = diff.removed.has(key);

                          return (
                            <div
                              key={key}
                              onClick={() => {
                                if (!isWhite && !disabled) toggleOne(key);
                              }}
                              title={
                                isWhite
                                  ? "白名单 api 无需绑定"
                                  : `${ap.path}${ap.name ? ` — ${ap.name}` : ""}`
                              }
                              className={cn(
                                "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 transition-colors",
                                isWhite || disabled
                                  ? "cursor-not-allowed opacity-70"
                                  : "cursor-pointer hover:bg-accent/60",
                                isAdded && "bg-success/6",
                                isRemoved && "bg-destructive/6",
                              )}
                            >
                              <span
                                onClick={(e) => e.stopPropagation()}
                                className="flex shrink-0 items-center"
                              >
                                <TriCheckbox
                                  state={checked ? "all" : "none"}
                                  disabled={isWhite || disabled}
                                  ariaLabel={`绑定 ${ap.path}`}
                                  onChange={() => {
                                    if (!isWhite && !disabled) toggleOne(key);
                                  }}
                                />
                              </span>

                              <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
                                <span className="font-mono text-xs break-all text-foreground sm:shrink-0">
                                  <HighlightText
                                    text={ap.path}
                                    tokens={tokens}
                                  />
                                </span>
                                {ap.name && (
                                  <span className="truncate text-xs text-muted-foreground">
                                    <HighlightText
                                      text={ap.name}
                                      tokens={tokens}
                                    />
                                  </span>
                                )}
                              </div>

                              <div className="ml-auto flex shrink-0 items-center gap-1">
                                {isAdded && (
                                  <Badge
                                    variant="success"
                                    className="px-1.5 py-0 text-[11px]"
                                  >
                                    新增
                                  </Badge>
                                )}
                                {isRemoved && (
                                  <Badge
                                    variant="destructive"
                                    className="px-1.5 py-0 text-[11px]"
                                  >
                                    取消
                                  </Badge>
                                )}
                                {isWhite && (
                                  <Badge
                                    variant="outline"
                                    className="px-1.5 py-0 text-[11px]"
                                  >
                                    白名单
                                  </Badge>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 底部状态与本次变更栏 */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/20 px-3 py-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-muted-foreground">
            已选{" "}
            <strong className="font-semibold text-foreground">
              {totalSelectedCount}
            </strong>{" "}
            / {indexed.allSelectableKeys.length}
          </span>

          {initialSelected && (
            <>
              <span className="text-border">|</span>
              {hasDiff ? (
                <button
                  type="button"
                  onClick={() =>
                    handleFilterChange(
                      effectiveFilter === "diff" ? "all" : "diff",
                    )
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-accent",
                    effectiveFilter === "diff" &&
                      "bg-accent ring-1 ring-ring/50",
                  )}
                  title="点击切换仅看本次变更明细"
                >
                  <span className="text-muted-foreground">本次变更</span>
                  {diff.added.size > 0 && (
                    <Badge
                      variant="success"
                      className="px-1.5 py-0 font-mono text-[11px]"
                    >
                      +{diff.added.size}
                    </Badge>
                  )}
                  {diff.removed.size > 0 && (
                    <Badge
                      variant="destructive"
                      className="px-1.5 py-0 font-mono text-[11px]"
                    >
                      -{diff.removed.size}
                    </Badge>
                  )}
                </button>
              ) : (
                <span className="text-muted-foreground">暂无改动</span>
              )}
            </>
          )}
        </div>

        {initialSelected && hasDiff && !disabled && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              onSelectedChange(new Set(initialSelected));
              if (effectiveFilter === "diff") setFilter("all");
            }}
          >
            <RotateCcw className="h-3 w-3" />
            重置改动
          </Button>
        )}
      </div>
    </div>
  );
}

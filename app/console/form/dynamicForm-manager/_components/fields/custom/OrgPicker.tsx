"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Check, ChevronDown, ChevronRight, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { selectorOrgInitByIds } from "@/lib/api/org";
import {
  VIRTUAL_ROOT_ORG_ID,
  getScopedOrgRoots,
  orgDisplayFromIndex,
  useOrgTreeIndex,
} from "@/lib/org-tree";
import type { OrgDisplayItem, OrgTree } from "@/types";
import { useDismissOnOutside } from "../useDismissOnOutside";

interface OrgPickerProps {
  value: number[];
  onChange: (ids: number[]) => void;
  multiple?: boolean;
  /** true=允许选任意层级部门；false=仅允许选叶子部门 */
  checkStrictly?: boolean;
  /** 限定可选子树根：-1 全组织 / 固定部门 ID / "CURRENT_USER_ORG" */
  rootOrgId?: number | "CURRENT_USER_ORG";
  /** 当前登录人所属部门 ID 列表（rootOrgId="CURRENT_USER_ORG" 时生效） */
  userOrgIds?: number[];
  /** 是否禁止选中虚拟根 -1（默认 true） */
  excludeVirtualRoot?: boolean;
  /** 芯片/展示是否显示完整路径（默认 true） */
  showFullPath?: boolean;
  /** true 时忽略 CURRENT_USER_ORG 运行时范围限制（设计态/条件配置态使用） */
  relaxScope?: boolean;
  /** 后端初始水合的 displayValue（优先使用，减少首次回显请求） */
  displayItems?: OrgDisplayItem[];
  placeholder?: string;
  disabled?: boolean;
}

function filterTreeByKeyword(nodes: OrgTree[], kw: string): OrgTree[] {
  if (!kw) return nodes;
  const out: OrgTree[] = [];
  for (const n of nodes) {
    const kids = filterTreeByKeyword(n.children ?? [], kw);
    if (n.name.toLowerCase().includes(kw) || kids.length > 0) {
      out.push({ ...n, children: kids });
    }
  }
  return out;
}

function collectExpandableIds(nodes: OrgTree[]): number[] {
  const ids: number[] = [];
  const walk = (list: OrgTree[]) => {
    for (const n of list) {
      if (n.children && n.children.length > 0) {
        ids.push(n.id);
        walk(n.children);
      }
    }
  };
  walk(nodes);
  return ids;
}

// 通用部门选择器（内联绝对定位下拉，不 portal，兼容 Dialog 内滚轮）。
export function OrgPicker({
  value,
  onChange,
  multiple = false,
  checkStrictly = true,
  rootOrgId = VIRTUAL_ROOT_ORG_ID,
  userOrgIds = [],
  excludeVirtualRoot = true,
  showFullPath = true,
  relaxScope = false,
  displayItems,
  placeholder,
  disabled = false,
}: OrgPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  // null=尚未手动操作（默认展开首层 scopedRoots）；Set=已手动操作（允许全部折叠为空集合）。
  const [expanded, setExpanded] = useState<Set<number> | null>(null);
  const [hydratedMap, setHydratedMap] = useState<Record<number, OrgDisplayItem>>({});
  const requestedIdsRef = useRef<Set<number>>(new Set());
  const rootRef = useRef<HTMLDivElement>(null);

  // 仅当打开面板或缺少 displayItems 兜底时加载组织树缓存。
  const displayMapFromProp = useMemo(() => {
    const m: Record<number, OrgDisplayItem> = {};
    for (const item of displayItems ?? []) {
      if (item && typeof item.id === "number") m[item.id] = item;
    }
    return m;
  }, [displayItems]);

  const missingIds = useMemo(
    () => value.filter((id) => !displayMapFromProp[id] && !hydratedMap[id]),
    [value, displayMapFromProp, hydratedMap],
  );
  const missingKey = missingIds.join(",");

  const needTree = open || (!disabled && value.length > 0);
  const { index, loading } = useOrgTreeIndex(needTree);

  // 若存在不在 prop displayItems 且不在当前已拉取组织树里的 ID，待树加载完成后再补调 /org/selectorInitByIds（防首屏并发重复请求）。
  useEffect(() => {
    if (!missingKey || (needTree && loading)) return;
    const ids = missingKey.split(",").map(Number).filter((n) => !Number.isNaN(n));
    const unresolved = ids.filter(
      (id) => !index.nodeMap.has(id) && !requestedIdsRef.current.has(id),
    );
    if (unresolved.length === 0) return;
    for (const id of unresolved) requestedIdsRef.current.add(id);
    let cancelled = false;
    selectorOrgInitByIds(unresolved)
      .then((list) => {
        if (cancelled || list.length === 0) return;
        setHydratedMap((prev) => {
          const next = { ...prev };
          for (const item of list) next[item.id] = item;
          return next;
        });
      })
      .catch(() => {
        // 请求失败释放去重记录，允许后续重试。
        for (const id of unresolved) requestedIdsRef.current.delete(id);
      });
    return () => {
      cancelled = true;
    };
  }, [missingKey, needTree, loading, index.nodeMap]);

  useDismissOnOutside(open, rootRef, () => setOpen(false));

  const effectiveRootOrgId =
    relaxScope && rootOrgId === "CURRENT_USER_ORG" ? VIRTUAL_ROOT_ORG_ID : rootOrgId;

  const scopedRoots = useMemo(
    () =>
      getScopedOrgRoots(index, {
        rootOrgId: effectiveRootOrgId,
        userOrgIds,
        excludeVirtualRoot,
      }),
    [index, effectiveRootOrgId, userOrgIds, excludeVirtualRoot],
  );

  const kw = search.trim().toLowerCase();
  const visibleRoots = useMemo(
    () => filterTreeByKeyword(scopedRoots, kw),
    [scopedRoots, kw],
  );

  // 打开面板或搜索时，默认展开第一层（搜索时全展开命中路径）；手动操作后尊重 expanded（允许全部折叠）。
  const effectiveExpanded = useMemo(() => {
    if (kw) return new Set(collectExpandableIds(visibleRoots));
    if (expanded !== null) return expanded;
    return new Set(scopedRoots.map((r) => r.id));
  }, [kw, visibleRoots, expanded, scopedRoots]);

  const selectedSet = useMemo(() => new Set(value), [value]);

  function resolveItem(id: number): OrgDisplayItem {
    if (displayMapFromProp[id]) return displayMapFromProp[id];
    if (hydratedMap[id]) return hydratedMap[id];
    if (index.nodeMap.has(id)) return orgDisplayFromIndex(id, index);
    return { id, name: `部门 #${id}`, fullPath: `部门 #${id}`, deleted: false };
  }

  function isSelectable(node: OrgTree): boolean {
    if (excludeVirtualRoot && node.id === VIRTUAL_ROOT_ORG_ID) return false;
    if (!checkStrictly && !index.leafSet.has(node.id)) return false;
    return true;
  }

  function toggleNode(node: OrgTree) {
    if (!isSelectable(node)) {
      // 不可选非叶子节点：点击直接切换展开/收起
      toggleExpand(node.id);
      return;
    }
    const on = selectedSet.has(node.id);
    if (multiple) {
      const next = on ? value.filter((x) => x !== node.id) : [...value, node.id];
      onChange(next);
    } else {
      onChange(on ? [] : [node.id]);
      setOpen(false);
    }
  }

  function toggleExpand(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev === null ? scopedRoots.map((r) => r.id) : prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function renderNodes(nodes: OrgTree[], depth: number): React.ReactNode {
    return nodes.map((n) => {
      const hasChildren = (n.children?.length ?? 0) > 0;
      const isOpen = effectiveExpanded.has(n.id);
      const selectable = isSelectable(n);
      const checked = selectedSet.has(n.id);

      return (
        <div key={n.id}>
          <div
            className={cn(
              "flex items-center gap-1 rounded px-1.5 py-1 text-xs",
              selectable ? "hover:bg-accent" : "text-muted-foreground hover:bg-muted/40",
            )}
            style={{ paddingLeft: depth * 14 + 6 }}
          >
            <button
              type="button"
              aria-label={isOpen ? "收起" : "展开"}
              onClick={(e) => {
                e.stopPropagation();
                if (hasChildren) toggleExpand(n.id);
              }}
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded hover:bg-muted",
                !hasChildren && "invisible",
              )}
            >
              {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </button>
            {multiple && selectable && (
              <Checkbox
                checked={checked}
                onCheckedChange={() => toggleNode(n)}
                aria-label={n.name}
                className="h-3.5 w-3.5 shrink-0"
              />
            )}
            <button
              type="button"
              onClick={() => toggleNode(n)}
              className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-left"
            >
              <span className="truncate">{n.name}</span>
              {!selectable && !checkStrictly && hasChildren && (
                <span className="shrink-0 text-[10px] text-muted-foreground/70">仅可选末级</span>
              )}
              {!multiple && checked && (
                <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-brand" />
              )}
            </button>
          </div>
          {hasChildren && isOpen && renderNodes(n.children!, depth + 1)}
        </div>
      );
    });
  }

  const items = value.map(resolveItem);
  const canClear = !disabled && items.length > 0;

  return (
    <div ref={rootRef} className="relative w-full">
      <div
        data-df-control="input"
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className={cn(
          "flex min-h-9 w-full items-center gap-1.5 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm transition-colors",
          disabled ? "cursor-default" : "cursor-pointer hover:border-muted-foreground/40",
        )}
      >
        <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {items.length === 0 ? (
            <span className="truncate text-muted-foreground">
              {disabled ? "—" : placeholder || (multiple ? "请选择部门（可多选）" : "请选择部门")}
            </span>
          ) : (
            items.map((item) => {
              const label = showFullPath ? item.fullPath || item.name : item.name;
              const isDeleted = item.deleted === true;
              return (
                <span
                  key={item.id}
                  title={item.fullPath || item.name}
                  onClick={(e) => e.stopPropagation()}
                  className={cn(
                    "inline-flex max-w-full items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium",
                    isDeleted
                      ? "border border-dashed border-destructive/50 bg-destructive/10 text-destructive"
                      : "bg-brand/10 text-foreground ring-1 ring-brand/20",
                  )}
                >
                  <span className={cn("truncate", isDeleted && "line-through")}>{label}</span>
                  {isDeleted && <span className="shrink-0 text-[10px]">失效</span>}
                  {!disabled && (
                    <button
                      type="button"
                      aria-label={`移除 ${label}`}
                      onClick={() => onChange(value.filter((x) => x !== item.id))}
                      className="shrink-0 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              );
            })
          )}
        </div>
        {canClear ? (
          <button
            type="button"
            aria-label="清空"
            onClick={(e) => {
              e.stopPropagation();
              onChange([]);
            }}
            className="shrink-0 rounded-full p-0.5 text-muted-foreground/70 hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <ChevronDown className="df-chevron h-4 w-4 shrink-0 text-muted-foreground/70" />
        )}
      </div>

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-xl border border-border bg-popover shadow-lg">
          <div className="relative border-b p-2">
            <Search className="absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索部门名称"
              className="h-8 pl-7 text-xs"
            />
          </div>
          <div className="max-h-60 overflow-y-auto p-1">
            {loading && scopedRoots.length === 0 ? (
              <div className="flex items-center justify-center gap-1.5 py-6 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                加载部门中…
              </div>
            ) : visibleRoots.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                {kw ? "无匹配部门" : "暂无可选部门"}
              </p>
            ) : (
              renderNodes(visibleRoots, 0)
            )}
          </div>
        </div>
      )}
    </div>
  );
}

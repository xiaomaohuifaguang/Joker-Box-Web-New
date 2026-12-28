"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TriCheckbox, triState, type TriState } from "@/components/TriCheckbox";
import { cn } from "@/lib/utils";
import type { PermissionTreeNode, PermissionType } from "@/types";

const TYPE_LABEL: Record<PermissionType, string> = {
  DIR: "目录",
  MENU: "菜单",
  ROUTE: "路由",
  ACTION: "操作",
};

const TYPE_BADGE_CLASS: Record<PermissionType, string> = {
  DIR: "border-border bg-muted/60 text-muted-foreground",
  MENU: "border-brand/30 bg-brand/10 text-brand",
  ROUTE: "border-info/35 bg-info/12 text-info",
  ACTION: "border-warning/35 bg-warning/12 text-warning",
};

function isSubstantiveRoleNode(node: PermissionTreeNode): boolean {
  return node.type !== "DIR" && node.accessMode === "ROLE";
}

interface TreeIndex {
  nodeMap: Map<number, PermissionTreeNode>;
  parentMap: Map<number, number>;
  /** 某节点下所有严格子孙（不含自身）中可授权的 ROLE 实质节点 ID。 */
  descRoleIds: Map<number, number[]>;
  /** 全部可折叠的节点 ID（用于展开全部）。 */
  expandableIds: number[];
}

function buildTreeIndex(tree: PermissionTreeNode[]): TreeIndex {
  const nodeMap = new Map<number, PermissionTreeNode>();
  const parentMap = new Map<number, number>();
  const descRoleIds = new Map<number, number[]>();
  const expandableIds: number[] = [];

  function walk(node: PermissionTreeNode, parentId: number): number[] {
    nodeMap.set(node.id, node);
    parentMap.set(node.id, parentId);
    const children = node.children ?? [];
    if (children.length > 0) expandableIds.push(node.id);
    const collected: number[] = [];
    for (const child of children) {
      const childSub = walk(child, node.id);
      if (isSubstantiveRoleNode(child)) collected.push(child.id);
      collected.push(...childSub);
    }
    descRoleIds.set(node.id, collected);
    return collected;
  }

  for (const root of tree) walk(root, 0);
  return { nodeMap, parentMap, descRoleIds, expandableIds };
}

// 角色授权权限树（定稿 5.4）：
// - PUBLIC / LOGIN 节点置灰禁勾并标注徽标，其下 ROLE 子节点仍可独立勾选；
// - DIR 保持标准三态分组（控制其所有子孙 ROLE 实质节点）；
// - MENU / ROUTE / ACTION 各自独立选中（绝不因父页面选中就自动勾满子操作）：
//   * 勾选某个子节点 -> 自动向上勾中所有 ROLE 实质祖先页面；
//   * 反选某个页面 -> 连带取消其所有子孙 ROLE 实质节点；
//   * 反选全部操作 -> 保留父页面自身访问权。
export function PermissionCheckboxTree({
  tree,
  selected,
  disabled = false,
  onSelectedChange,
}: {
  tree: PermissionTreeNode[];
  selected: Set<number>;
  disabled?: boolean;
  onSelectedChange: (next: Set<number>) => void;
}) {
  const index = useMemo(() => buildTreeIndex(tree), [tree]);
  const [expanded, setExpanded] = useState<Set<number>>(
    () => new Set(index.expandableIds),
  );
  const [prevTree, setPrevTree] = useState(tree);
  if (prevTree !== tree) {
    setPrevTree(tree);
    setExpanded(new Set(index.expandableIds));
  }

  if (tree.length === 0) {
    return (
      <p className="py-8 text-center text-xs text-muted-foreground">
        暂无可授权的权限节点
      </p>
    );
  }

  function toggleExpand(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleToggleDir(node: PermissionTreeNode) {
    if (disabled) return;
    const desc = index.descRoleIds.get(node.id) ?? [];
    if (desc.length === 0) return;
    const state = triState(desc, selected);
    const next = new Set(selected);
    if (state === "all") {
      for (const id of desc) next.delete(id);
    } else {
      for (const id of desc) {
        next.add(id);
        let pid = index.parentMap.get(id) ?? 0;
        while (pid > 0) {
          const parent = index.nodeMap.get(pid);
          if (parent && isSubstantiveRoleNode(parent)) next.add(pid);
          pid = index.parentMap.get(pid) ?? 0;
        }
      }
    }
    onSelectedChange(next);
  }

  function handleToggleSubstantive(node: PermissionTreeNode) {
    if (disabled || !isSubstantiveRoleNode(node)) return;
    const next = new Set(selected);
    if (next.has(node.id)) {
      // 反选页面/路由/操作：移除自身及其所有子孙 ROLE 实质节点；保留父级自身访问权。
      next.delete(node.id);
      const desc = index.descRoleIds.get(node.id) ?? [];
      for (const id of desc) next.delete(id);
    } else {
      // 勾选节点：加入自身，并向上自动勾中所有 ROLE 实质祖先。
      next.add(node.id);
      let pid = index.parentMap.get(node.id) ?? 0;
      while (pid > 0) {
        const parent = index.nodeMap.get(pid);
        if (parent && isSubstantiveRoleNode(parent)) next.add(pid);
        pid = index.parentMap.get(pid) ?? 0;
      }
    }
    onSelectedChange(next);
  }

  function renderNode(node: PermissionTreeNode, depth: number) {
    const children = node.children ?? [];
    const hasChildren = children.length > 0;
    const isOpen = expanded.has(node.id);
    const desc = index.descRoleIds.get(node.id) ?? [];
    const isDir = node.type === "DIR";
    const isPublicOrLogin = node.accessMode !== "ROLE";

    let checkState: TriState = "none";
    let checkDisabled = disabled;
    let onToggle: () => void = () => {};

    if (isPublicOrLogin) {
      checkState = "none";
      checkDisabled = true;
    } else if (isDir) {
      checkState = triState(desc, selected);
      checkDisabled = disabled || desc.length === 0;
      onToggle = () => handleToggleDir(node);
    } else {
      checkState = selected.has(node.id) ? "all" : "none";
      onToggle = () => handleToggleSubstantive(node);
    }

    const descHit = desc.filter((id) => selected.has(id)).length;
    const hint = node.type === "ACTION" ? node.code : node.path;

    return (
      <div key={node.id}>
        <div
          className={cn(
            "flex items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:bg-muted/45",
            isPublicOrLogin && "opacity-70",
          )}
          style={{ paddingLeft: depth * 18 + 4 }}
        >
          <button
            type="button"
            onClick={() => toggleExpand(node.id)}
            className={cn(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground",
              !hasChildren && "invisible",
            )}
            aria-label={isOpen ? "收起" : "展开"}
          >
            <ChevronRight
              className={cn(
                "h-3.5 w-3.5 transition-transform",
                isOpen && "rotate-90",
              )}
            />
          </button>

          <TriCheckbox
            state={checkState}
            disabled={checkDisabled}
            ariaLabel={`选择权限 ${node.name}`}
            onChange={onToggle}
          />

          <span
            className={cn(
              "shrink-0 rounded border px-1.5 py-0 text-[10px] font-medium",
              TYPE_BADGE_CLASS[node.type],
            )}
          >
            {TYPE_LABEL[node.type]}
          </span>

          <span className="truncate text-sm">{node.name}</span>

          {hint && (
            <span className="hidden truncate font-mono text-[11px] text-muted-foreground/80 sm:inline">
              {hint}
            </span>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {node.accessMode === "PUBLIC" && (
              <Badge variant="info" className="px-1.5 py-0 text-[10px]">
                公开
              </Badge>
            )}
            {node.accessMode === "LOGIN" && (
              <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                登录放行
              </Badge>
            )}
            {desc.length > 0 && (
              <span className="rounded bg-muted px-1.5 py-0 font-mono text-[10px] text-muted-foreground">
                {descHit}/{desc.length}
              </span>
            )}
          </div>
        </div>

        {hasChildren && isOpen && (
          <div className="ml-3 border-l border-border/60 pl-1">
            {children.map((c) => renderNode(c, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex shrink-0 items-center justify-between border-b border-border/60 pb-2">
        <span className="text-[11px] text-muted-foreground">
          公开 / 登录放行节点免勾选；反选页面会清空下属操作，仅反选操作保留页面访问权
        </span>
        <div className="flex shrink-0 gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => setExpanded(new Set(index.expandableIds))}
          >
            展开全部
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => setExpanded(new Set())}
          >
            收起全部
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {tree.map((node) => renderNode(node, 0))}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronRight,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Shield,
  Trash2,
} from "lucide-react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Modifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { getEventCoordinates } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { MenuIcon } from "@/components/menuIcons";
import {
  canAcceptPermissionChild,
  type AccessMode,
  type PermissionSortItem,
  type PermissionStatus,
  type PermissionTreeNode,
  type PermissionType,
} from "@/types";

const ROOT_END_ID = "__root_end__" as const;

type DropZone = "before" | "inside" | "after";
type DropTarget =
  | { kind: "row"; id: number; pos: DropZone }
  | { kind: "root-end" };

const TYPE_META: Record<
  PermissionType,
  { label: string; badgeClass: string }
> = {
  DIR: {
    label: "目录",
    badgeClass: "border-border bg-muted/60 text-muted-foreground",
  },
  MENU: {
    label: "菜单",
    badgeClass: "border-brand/30 bg-brand/10 text-brand",
  },
  ROUTE: {
    label: "路由",
    badgeClass: "border-info/35 bg-info/12 text-info",
  },
  ACTION: {
    label: "操作",
    badgeClass: "border-warning/35 bg-warning/12 text-warning",
  },
};

const ACCESS_MODE_META: Record<
  AccessMode,
  { label: string; variant: "outline" | "secondary" | "info" }
> = {
  ROLE: { label: "角色", variant: "outline" },
  LOGIN: { label: "登录", variant: "secondary" },
  PUBLIC: { label: "公开", variant: "info" },
};

// ---- 纯函数：树的遍历与移动计算 ----

function collectAllIds(
  nodes: PermissionTreeNode[],
  acc: Set<number> = new Set(),
): Set<number> {
  for (const n of nodes) {
    acc.add(n.id);
    if (n.children?.length) collectAllIds(n.children, acc);
  }
  return acc;
}

function flattenVisible(
  nodes: PermissionTreeNode[],
  expanded: Set<number>,
  depth = 0,
  acc: { node: PermissionTreeNode; depth: number }[] = [],
): { node: PermissionTreeNode; depth: number }[] {
  for (const n of nodes) {
    acc.push({ node: n, depth });
    if (n.children?.length && expanded.has(n.id))
      flattenVisible(n.children, expanded, depth + 1, acc);
  }
  return acc;
}

function mapChildren(
  nodes: PermissionTreeNode[],
  parentId: number,
  allIds: Set<number>,
  updater: (children: PermissionTreeNode[]) => PermissionTreeNode[],
): PermissionTreeNode[] {
  if (parentId === 0 || !allIds.has(parentId)) return updater(nodes);
  return nodes.map((n) => {
    if (n.id === parentId) return { ...n, children: updater(n.children ?? []) };
    if (n.children?.length) {
      return { ...n, children: mapChildren(n.children, parentId, allIds, updater) };
    }
    return n;
  });
}

function findNodeAndSubtree(
  nodes: PermissionTreeNode[],
  id: number,
): { node: PermissionTreeNode; subtreeIds: Set<number> } | null {
  for (const n of nodes) {
    if (n.id === id) return { node: n, subtreeIds: collectAllIds([n]) };
    if (n.children?.length) {
      const r = findNodeAndSubtree(n.children, id);
      if (r) return r;
    }
  }
  return null;
}

function getNodeTypeById(
  nodes: PermissionTreeNode[],
  id: number,
): PermissionType | null {
  if (id === 0) return null;
  return findNodeAndSubtree(nodes, id)?.node.type ?? null;
}

// 拖拽移动：统一 parentId=0 表示根；校验合法父子约束；返回批量排序项。
function computeMove(
  tree: PermissionTreeNode[],
  activeId: number,
  target: DropTarget,
): { newTree: PermissionTreeNode[]; changed: PermissionSortItem[] } | null {
  const found = findNodeAndSubtree(tree, activeId);
  if (!found) return null;
  const active = found.node;
  const oldParentId = active.parentId;

  const removeActive = (nodes: PermissionTreeNode[]): PermissionTreeNode[] =>
    nodes
      .filter((n) => n.id !== activeId)
      .map((n) =>
        n.children?.length
          ? { ...n, children: removeActive(n.children) }
          : n,
      );

  let newParentId: number;
  let nextTree: PermissionTreeNode[];

  if (target.kind === "root-end") {
    if (!canAcceptPermissionChild(null, active.type)) return null;
    newParentId = 0;
    nextTree = [...removeActive(tree), { ...active, parentId: 0 }];
  } else {
    if (found.subtreeIds.has(target.id)) return null; // 防环
    const overFound = findNodeAndSubtree(tree, target.id);
    if (!overFound) return null;
    const over = overFound.node;

    if (target.pos === "inside") {
      if (!canAcceptPermissionChild(over.type, active.type)) return null;
      newParentId = over.id;
      const insertInside = (nodes: PermissionTreeNode[]): PermissionTreeNode[] =>
        nodes.map((n) => {
          if (n.id === over.id) {
            return {
              ...n,
              children: [...(n.children ?? []), { ...active, parentId: newParentId }],
            };
          }
          if (n.children?.length) {
            return { ...n, children: insertInside(n.children) };
          }
          return n;
        });
      nextTree = insertInside(removeActive(tree));
    } else {
      newParentId = over.parentId;
      const parentType = getNodeTypeById(tree, newParentId);
      if (!canAcceptPermissionChild(parentType, active.type)) return null;
      const insertSibling = (nodes: PermissionTreeNode[]): PermissionTreeNode[] => {
        const out: PermissionTreeNode[] = [];
        for (const n of nodes) {
          if (n.id === over.id && target.pos === "before")
            out.push({ ...active, parentId: newParentId });
          out.push(
            n.children?.length
              ? { ...n, children: insertSibling(n.children) }
              : n,
          );
          if (n.id === over.id && target.pos === "after")
            out.push({ ...active, parentId: newParentId });
        }
        return out;
      };
      nextTree = insertSibling(removeActive(tree));
    }
  }

  const allIds = collectAllIds(tree);
  for (const pid of new Set([oldParentId, newParentId])) {
    nextTree = mapChildren(nextTree, pid, allIds, (children) =>
      children.map((c, i) => ({ ...c, sort: i + 1 })),
    );
  }

  const oldMap = new Map<number, PermissionTreeNode>();
  const indexOld = (nodes: PermissionTreeNode[]) => {
    for (const n of nodes) {
      oldMap.set(n.id, n);
      if (n.children?.length) indexOld(n.children);
    }
  };
  indexOld(tree);

  const changed: PermissionSortItem[] = [];
  const walk = (nodes: PermissionTreeNode[]) => {
    for (const n of nodes) {
      const old = oldMap.get(n.id);
      if (old && (old.sort !== n.sort || old.parentId !== n.parentId)) {
        changed.push({ id: n.id, parentId: n.parentId, sort: n.sort });
      }
      if (n.children?.length) walk(n.children);
    }
  };
  walk(nextTree);
  return { newTree: nextTree, changed };
}

function zoneFromPointer(
  pointerY: number,
  overRect: { top: number; height: number },
  overIsExpandedWithChildren: boolean,
  canDropInside: boolean,
): DropZone {
  const ratio = (pointerY - overRect.top) / Math.max(overRect.height, 1);
  if (!canDropInside) {
    return ratio < 0.5 ? "before" : "after";
  }
  if (overIsExpandedWithChildren) {
    return ratio < 0.3 ? "before" : "inside";
  }
  if (ratio < 0.25) return "before";
  if (ratio > 0.75) return "after";
  return "inside";
}

function posFromRects(
  activeRect: { top: number; height: number } | null | undefined,
  overRect: { top: number; height: number },
): "before" | "after" {
  if (!activeRect) return "after";
  return activeRect.top + activeRect.height / 2 <
    overRect.top + overRect.height / 2
    ? "before"
    : "after";
}

function sameDropTarget(a: DropTarget | null, b: DropTarget | null): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "root-end") return true;
  return b.kind === "row" && a.id === b.id && a.pos === b.pos;
}

const snapOverlayToCursor: Modifier = ({
  activatorEvent,
  draggingNodeRect,
  overlayNodeRect,
  transform,
}) => {
  if (!draggingNodeRect || !activatorEvent) return transform;
  const coords = getEventCoordinates(activatorEvent);
  if (!coords) return transform;
  const overlayHeight = overlayNodeRect?.height ?? 36;
  return {
    ...transform,
    x: transform.x + (coords.x - draggingNodeRect.left) - 24,
    y: transform.y + (coords.y - draggingNodeRect.top) - overlayHeight / 2,
  };
};

// ---- 组件 ----

export function PermissionTreeTable({
  tree,
  loading,
  togglingId,
  canAdd = true,
  canSave = true,
  canSort = true,
  canToggle = true,
  canDelete = true,
  onEdit,
  onAddChild,
  onDelete,
  onToggleStatus,
  onReorder,
}: {
  tree: PermissionTreeNode[] | null;
  loading: boolean;
  togglingId: number | null;
  canAdd?: boolean;
  canSave?: boolean;
  canSort?: boolean;
  canToggle?: boolean;
  canDelete?: boolean;
  onEdit: (node: PermissionTreeNode) => void;
  onAddChild: (parent: PermissionTreeNode) => void;
  onDelete: (node: PermissionTreeNode) => void;
  onToggleStatus: (node: PermissionTreeNode, nextStatus: PermissionStatus) => void;
  onReorder: (items: PermissionSortItem[]) => Promise<void>;
}) {
  const [localTree, setLocalTree] = useState<PermissionTreeNode[]>(tree ?? []);
  const [prevTree, setPrevTree] = useState(tree);
  // 进入默认全部收起，refresh 间保持用户已展开集合。
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const [reordering, setReordering] = useState(false);

  if (prevTree !== tree) {
    setPrevTree(tree);
    setLocalTree(tree ?? []);
  }

  const [activeId, setActiveId] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const livePointerYRef = useRef<number | null>(null);

  useEffect(() => {
    if (activeId == null) return;
    const onMove = (ev: PointerEvent) => {
      livePointerYRef.current = ev.clientY;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [activeId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const totalCount = useMemo(() => collectAllIds(localTree).size, [localTree]);
  const activeSubtree = useMemo(
    () => (activeId != null ? findNodeAndSubtree(localTree, activeId) : null),
    [localTree, activeId],
  );
  const activeNode = activeSubtree?.node ?? null;
  const activeDescendantCount = activeSubtree ? activeSubtree.subtreeIds.size - 1 : 0;

  const effectiveExpanded = useMemo(() => {
    if (activeId == null || !expanded.has(activeId)) return expanded;
    const next = new Set(expanded);
    next.delete(activeId);
    return next;
  }, [expanded, activeId]);

  const flat = useMemo(
    () => flattenVisible(localTree, effectiveExpanded),
    [localTree, effectiveExpanded],
  );

  const hoverExpandId =
    dropTarget?.kind === "row" && dropTarget.pos === "inside"
      ? dropTarget.id
      : null;

  useEffect(() => {
    if (hoverExpandId == null || activeId == null) return;
    if (activeSubtree?.subtreeIds.has(hoverExpandId)) return;
    if (expanded.has(hoverExpandId)) return;
    const targetNode = findNodeAndSubtree(localTree, hoverExpandId)?.node;
    if (!targetNode?.children?.length) return;
    const timer = window.setTimeout(() => {
      setExpanded((prev) => {
        if (prev.has(hoverExpandId)) return prev;
        const next = new Set(prev);
        next.add(hoverExpandId);
        return next;
      });
    }, 550);
    return () => window.clearTimeout(timer);
  }, [hoverExpandId, activeId, activeSubtree, expanded, localTree]);

  const collisionDetection: CollisionDetection = useCallback(
    (args) => {
      const blocked = activeSubtree?.subtreeIds;
      const validContainers = blocked
        ? args.droppableContainers.filter((c) => {
            if (c.id === ROOT_END_ID) return true;
            return !blocked.has(Number(c.id));
          })
        : args.droppableContainers;
      if (args.pointerCoordinates) {
        return pointerWithin({ ...args, droppableContainers: validContainers });
      }
      return closestCenter({ ...args, droppableContainers: validContainers });
    },
    [activeSubtree],
  );

  function resolveDropTarget(
    e: Pick<DragMoveEvent, "active" | "over">,
  ): DropTarget | null {
    const { over } = e;
    if (!over || !activeNode) return null;
    if (over.id === ROOT_END_ID) {
      return canAcceptPermissionChild(null, activeNode.type)
        ? { kind: "root-end" }
        : null;
    }
    const overId = Number(over.id);
    if (activeSubtree?.subtreeIds.has(overId)) return null;
    const overNode = findNodeAndSubtree(localTree, overId)?.node;
    if (!overNode) return null;

    const canDropInside = canAcceptPermissionChild(overNode.type, activeNode.type);
    const overParentType = getNodeTypeById(localTree, overNode.parentId);
    const canDropSibling = canAcceptPermissionChild(overParentType, activeNode.type);

    if (!canDropInside && !canDropSibling) return null;

    const overIsExpandedWithChildren = Boolean(
      overNode.children?.length && effectiveExpanded.has(overId),
    );
    const pointerY = livePointerYRef.current;
    let pos: DropZone =
      pointerY != null
        ? zoneFromPointer(
            pointerY,
            over.rect,
            overIsExpandedWithChildren,
            canDropInside,
          )
        : posFromRects(e.active.rect.current.translated, over.rect);

    if (pos === "inside" && !canDropInside) {
      pos = posFromRects(e.active.rect.current.translated, over.rect);
    }
    if ((pos === "before" || pos === "after") && !canDropSibling) {
      pos = "inside";
    }
    return { kind: "row", id: overId, pos };
  }

  function updateDropTarget(next: DropTarget | null) {
    setDropTarget((prev) => (sameDropTarget(prev, next) ? prev : next));
  }

  function toggleExpand(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function expandAll() {
    setExpanded(new Set(collectAllIds(localTree)));
  }
  function collapseAll() {
    setExpanded(new Set());
  }

  function clearDragState() {
    setActiveId(null);
    setDropTarget(null);
    livePointerYRef.current = null;
  }

  function onDragStart(e: DragStartEvent) {
    setActiveId(Number(e.active.id));
    livePointerYRef.current = getEventCoordinates(e.activatorEvent)?.y ?? null;
  }
  function onDragMove(e: DragMoveEvent) {
    updateDropTarget(resolveDropTarget(e));
  }
  function onDragOver(e: DragOverEvent) {
    updateDropTarget(resolveDropTarget(e));
  }
  async function onDragEnd(e: DragEndEvent) {
    if (!canSort || reordering) {
      clearDragState();
      return;
    }
    const target = resolveDropTarget(e);
    const draggedId = Number(e.active.id);
    clearDragState();
    if (!target) return;
    if (target.kind === "row" && target.id === draggedId) return;

    const result = computeMove(localTree, draggedId, target);
    if (!result) {
      toast.error("不允许移动到该层级下");
      return;
    }
    if (result.changed.length === 0) return;

    const oldTree = localTree;
    setLocalTree(result.newTree);
    if (target.kind === "row" && target.pos === "inside") {
      setExpanded((prev) => {
        if (prev.has(target.id)) return prev;
        const next = new Set(prev);
        next.add(target.id);
        return next;
      });
    }
    setReordering(true);
    try {
      await onReorder(result.changed);
    } catch {
      setLocalTree(oldTree);
      toast.error("移动失败，已还原");
    } finally {
      setReordering(false);
    }
  }

  const isAnyDragging = activeId != null;
  const allowRootDrop = activeNode
    ? canAcceptPermissionChild(null, activeNode.type)
    : false;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={clearDragState}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border/75 bg-surface shadow-xs">
        <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              共 {totalCount} 项 · {localTree.length} 个顶级
            </span>
            {reordering && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand">
                <Loader2 className="size-3 animate-spin" />
                保存排序中…
              </span>
            )}
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={expandAll} className="h-7 text-xs">
              展开全部
            </Button>
            <Button variant="ghost" size="sm" onClick={collapseAll} className="h-7 text-xs">
              收起全部
            </Button>
          </div>
        </div>

        {/* 表头 */}
        <div className="sticky top-0 z-10 grid grid-cols-[2rem_1fr_4.5rem_3.5rem_6rem] items-center border-b border-border/60 bg-background/40 px-4 py-2 text-[11px] font-medium text-muted-foreground lg:grid-cols-[2rem_minmax(0,1.2fr)_minmax(0,1fr)_4.5rem_4rem_6.5rem]">
          <span />
          <span>权限节点</span>
          <span className="hidden lg:block">路径 / 权限码</span>
          <span>策略</span>
          <span>状态</span>
          <span className="text-right">操作</span>
        </div>

        {/* 行 */}
        <div className="flex flex-1 flex-col overflow-auto">
          {loading ? (
            <div className="flex flex-col">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[2rem_1fr_4.5rem_3.5rem_6rem] items-center gap-2 border-b px-4 py-2 lg:grid-cols-[2rem_minmax(0,1.2fr)_minmax(0,1fr)_4.5rem_4rem_6.5rem]"
                >
                  <Skeleton className="h-4 w-4" />
                  <Skeleton className="h-6 w-44" />
                  <Skeleton className="hidden h-5 w-36 lg:block" />
                  <Skeleton className="h-5 w-10" />
                  <Skeleton className="h-5 w-9" />
                  <Skeleton className="h-5 w-16" />
                </div>
              ))}
            </div>
          ) : localTree.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border text-muted-foreground">
                <Shield className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-foreground">暂无权限节点</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  新建一个顶级目录或菜单开始组织权限树。
                </p>
              </div>
            </div>
          ) : (
            <>
              <SortableContext
                items={flat.map((f) => f.node.id)}
                strategy={verticalListSortingStrategy}
              >
                {flat.map(({ node, depth }) => {
                  const rowDropPos =
                    dropTarget?.kind === "row" && dropTarget.id === node.id
                      ? dropTarget.pos
                      : null;
                  return (
                    <SortableRow
                      key={node.id}
                      node={node}
                      depth={depth}
                      expanded={effectiveExpanded.has(node.id)}
                      hasChildren={!!node.children?.length}
                      isAnyDragging={isAnyDragging}
                      dropPos={rowDropPos}
                      reordering={reordering}
                      canAdd={canAdd}
                      canSave={canSave}
                      canSort={canSort}
                      canToggle={canToggle}
                      canDelete={canDelete}
                      toggling={togglingId === node.id}
                      descendantCount={
                        activeId === node.id ? activeDescendantCount : 0
                      }
                      onToggleExpand={() => toggleExpand(node.id)}
                      onEdit={() => onEdit(node)}
                      onAddChild={() => onAddChild(node)}
                      onDelete={() => onDelete(node)}
                      onToggleStatus={(next) => onToggleStatus(node, next)}
                    />
                  );
                })}
              </SortableContext>
              <RootEndDropZone
                isAnyDragging={isAnyDragging && allowRootDrop}
                isOver={dropTarget?.kind === "root-end"}
              />
            </>
          )}
        </div>
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <DragOverlay
            zIndex={100}
            dropAnimation={null}
            modifiers={[snapOverlayToCursor]}
            style={{ width: "max-content", height: "auto" }}
          >
            {activeNode && (
              <div className="pointer-events-none inline-flex max-w-80 items-center gap-2 rounded-lg border border-brand bg-surface px-3 py-2 text-xs font-medium text-foreground shadow-xl">
                {activeNode.type !== "ACTION" && (
                  <IconChip name={activeNode.icon ?? ""} />
                )}
                <span
                  className={cn(
                    "shrink-0 rounded border px-1.5 py-0 text-[10px] font-medium",
                    TYPE_META[activeNode.type].badgeClass,
                  )}
                >
                  {TYPE_META[activeNode.type].label}
                </span>
                <span className="truncate">{activeNode.name}</span>
                {activeDescendantCount > 0 && (
                  <span className="shrink-0 rounded-full bg-brand/12 px-1.5 py-0.5 text-[10px] font-medium text-brand">
                    含 {activeDescendantCount} 项
                  </span>
                )}
              </div>
            )}
          </DragOverlay>,
          document.body,
        )}
    </DndContext>
  );
}

function RootEndDropZone({
  isAnyDragging,
  isOver,
}: {
  isAnyDragging: boolean;
  isOver: boolean;
}) {
  const { setNodeRef } = useDroppable({ id: ROOT_END_ID });
  return (
    <div
      ref={setNodeRef}
      className="flex min-h-12 flex-1 shrink-0 items-start justify-center px-4 py-3 transition-colors"
    >
      {isAnyDragging && (
        <div
          className={cn(
            "flex w-full items-center justify-center rounded-lg border border-dashed py-2.5 text-xs transition-colors",
            isOver
              ? "border-brand bg-brand/10 font-medium text-brand"
              : "border-border/75 text-muted-foreground/80",
          )}
        >
          {isOver ? "松手移至顶级末尾" : "拖到此处移至顶级末尾"}
        </div>
      )}
    </div>
  );
}

function IconChip({ name }: { name: string }) {
  if (!name) return null;
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border text-brand">
      <MenuIcon name={name} className="h-3.5 w-3.5" />
    </span>
  );
}

function SortableRow({
  node,
  depth,
  expanded,
  hasChildren,
  isAnyDragging,
  dropPos,
  reordering,
  canAdd,
  canSave,
  canSort,
  canToggle,
  canDelete,
  toggling,
  descendantCount,
  onToggleExpand,
  onEdit,
  onAddChild,
  onDelete,
  onToggleStatus,
}: {
  node: PermissionTreeNode;
  depth: number;
  expanded: boolean;
  hasChildren: boolean;
  isAnyDragging: boolean;
  dropPos: DropZone | null;
  reordering: boolean;
  canAdd: boolean;
  canSave: boolean;
  canSort: boolean;
  canToggle: boolean;
  canDelete: boolean;
  toggling: boolean;
  descendantCount: number;
  onToggleExpand: () => void;
  onEdit: () => void;
  onAddChild: () => void;
  onDelete: () => void;
  onToggleStatus: (nextStatus: PermissionStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({
    id: node.id,
    disabled: reordering || !canSort,
  });

  const typeMeta = TYPE_META[node.type] ?? TYPE_META.MENU;
  const modeMeta = ACCESS_MODE_META[node.accessMode] ?? ACCESS_MODE_META.ROLE;
  const inheritedDisabled = node.status === "1" && !node.effectiveEnabled;
  const isAction = node.type === "ACTION";

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "group relative grid shrink-0 grid-cols-[2rem_1fr_4.5rem_3.5rem_6rem] items-center border-b border-border/50 px-4 py-1.5 transition-colors lg:grid-cols-[2rem_minmax(0,1.2fr)_minmax(0,1fr)_4.5rem_4rem_6.5rem]",
        !isAnyDragging && "hover:bg-brand/[0.04]",
        isDragging && "border-dashed border-brand/55 bg-brand/5 opacity-55",
        dropPos === "inside" && "bg-brand/10 ring-1 ring-inset ring-brand/60",
      )}
    >
      {(dropPos === "before" || dropPos === "after") && (
        <div
          style={{ left: 44 + depth * 20 }}
          className={cn(
            "pointer-events-none absolute right-4 z-10 h-0.5 bg-brand",
            dropPos === "before" ? "top-0 -translate-y-1/2" : "bottom-0 translate-y-1/2",
          )}
        >
          <span className="absolute -left-1 top-1/2 size-2 -translate-y-1/2 rounded-full bg-brand" />
        </div>
      )}

      {/* 拖把手 */}
      <button
        type="button"
        disabled={reordering || !canSort}
        {...attributes}
        {...listeners}
        title={canSort ? "拖拽排序" : "无排序权限"}
        className="flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:text-foreground active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="拖拽排序"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* 权限节点：类型徽标 + 图标 + 名称 + 继承停用提示 */}
      <div
        className={cn(
          "flex min-w-0 items-center gap-1.5",
          !node.effectiveEnabled && "opacity-60",
        )}
        style={{ paddingLeft: depth * 20 }}
      >
        <button
          type="button"
          onClick={onToggleExpand}
          className={cn(
            "flex h-6 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground",
            !hasChildren && "invisible",
          )}
          aria-label={expanded ? "收起" : "展开"}
        >
          <ChevronRight
            className={cn(
              "h-3.5 w-3.5 transition-transform",
              expanded && "rotate-90",
            )}
          />
        </button>
        {!isAction && <IconChip name={node.icon ?? ""} />}
        <span
          className={cn(
            "shrink-0 rounded border px-1.5 py-0 text-[10px] font-medium",
            typeMeta.badgeClass,
          )}
        >
          {typeMeta.label}
        </span>
        <span className="truncate text-sm font-medium">{node.name}</span>
        {inheritedDisabled && (
          <span className="shrink-0 rounded bg-muted px-1.5 py-0 text-[10px] text-muted-foreground">
            父级已停用
          </span>
        )}
        {isDragging && descendantCount > 0 && (
          <span className="shrink-0 rounded-full bg-brand/12 px-1.5 py-0.5 text-[10px] font-medium text-brand">
            含 {descendantCount} 项
          </span>
        )}
      </div>

      {/* 路径 / 权限码 */}
      <div
        className={cn(
          "hidden min-w-0 flex-col justify-center pr-2 lg:flex",
          !node.effectiveEnabled && "opacity-60",
        )}
      >
        {isAction ? (
          <span className="truncate font-mono text-xs text-foreground/85">
            {node.code || "-"}
          </span>
        ) : (
          <>
            <span className="truncate font-mono text-xs text-muted-foreground">
              {node.path || "-"}
            </span>
            {node.type === "ROUTE" && node.activeMenu && (
              <span className="truncate font-mono text-[10px] text-muted-foreground/75">
                高亮: {node.activeMenu}
              </span>
            )}
          </>
        )}
      </div>

      {/* 访问策略 */}
      <div className={cn(!node.effectiveEnabled && "opacity-60")}>
        <Badge variant={modeMeta.variant}>{modeMeta.label}</Badge>
      </div>

      {/* 启停状态（仅改目标自身） */}
      <div className="flex items-center">
        <Switch
          checked={node.status === "1"}
          disabled={toggling || reordering || !canToggle}
          onCheckedChange={(c) => onToggleStatus(c ? "1" : "0")}
          aria-label={node.status === "1" ? `停用 ${node.name}` : `启用 ${node.name}`}
        />
      </div>

      {/* 操作 */}
      <div
        className={cn(
          "flex justify-end gap-0.5 transition-opacity",
          isAnyDragging
            ? "pointer-events-none opacity-0"
            : "opacity-60 group-hover:opacity-100",
        )}
      >
        {canSave && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onEdit}
            aria-label="编辑"
            title="编辑"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        )}
        {canAdd &&
          (!isAction ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={onAddChild}
              aria-label="新增子节点"
              title="新增子节点"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <span className="h-7 w-7" aria-hidden="true" />
          ))}
        {canDelete && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={onDelete}
            aria-label="删除"
            title="删除"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

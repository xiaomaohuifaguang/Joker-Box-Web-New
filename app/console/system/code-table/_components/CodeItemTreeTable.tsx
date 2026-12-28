"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronRight,
  GripVertical,
  Layers,
  Loader2,
  Pencil,
  Plus,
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
import { cn } from "@/lib/utils";
import type { CodeItem } from "@/types";

const ROOT_END_ID = "__root_end__" as const;

type DropZone = "before" | "inside" | "after";
type DropTarget =
  | { kind: "row"; id: string; pos: DropZone }
  | { kind: "root-end" };

// ---- 纯函数：移动计算（string id，根 parentId = ""）----
// 树构建见 lib/codeTableTree.ts buildCodeItemTree（由调用方组树后传入）。

function collectAllIds(
  nodes: CodeItem[],
  acc: Set<string> = new Set(),
): Set<string> {
  for (const n of nodes) {
    acc.add(n.id);
    if (n.children?.length) collectAllIds(n.children, acc);
  }
  return acc;
}

function flattenVisible(
  nodes: CodeItem[],
  expanded: Set<string>,
  depth = 0,
  acc: { node: CodeItem; depth: number }[] = [],
): { node: CodeItem; depth: number }[] {
  for (const n of nodes) {
    acc.push({ node: n, depth });
    if (n.children?.length && expanded.has(n.id))
      flattenVisible(n.children, expanded, depth + 1, acc);
  }
  return acc;
}

// 不可变替换某父级的子数组。根判定：parentId 为空或不是任何真实节点 id（兼容 null / "" / "0" 等根标记）。
function mapChildren(
  nodes: CodeItem[],
  parentId: string,
  allIds: Set<string>,
  updater: (children: CodeItem[]) => CodeItem[],
): CodeItem[] {
  if (!parentId || !allIds.has(parentId)) return updater(nodes);
  return nodes.map((n) => {
    if (n.id === parentId) return { ...n, children: updater(n.children ?? []) };
    if (n.children?.length)
      return { ...n, children: mapChildren(n.children, parentId, allIds, updater) };
    return n;
  });
}

function findNodeAndSubtree(
  nodes: CodeItem[],
  id: string,
): { node: CodeItem; subtreeIds: Set<string> } | null {
  for (const n of nodes) {
    if (n.id === id) return { node: n, subtreeIds: collectAllIds([n]) };
    if (n.children?.length) {
      const r = findNodeAndSubtree(n.children, id);
      if (r) return r;
    }
  }
  return null;
}

// 拖拽移动：树形模式支持三区落点（before/inside/after）与顶级末尾（root-end）；
// 扁平模式仅触发 before/after。拖整棵子树只改 active 自身 parentId/sort；重算受影响兄弟 sort；防环。
function computeMove(
  tree: CodeItem[],
  activeId: string,
  target: DropTarget,
): { newTree: CodeItem[]; changed: CodeItem[] } | null {
  const found = findNodeAndSubtree(tree, activeId);
  if (!found) return null;
  const active = found.node;

  const allIds = collectAllIds(tree);
  const oldParentId = active.parentId && allIds.has(active.parentId) ? active.parentId : "";

  const removeActive = (nodes: CodeItem[]): CodeItem[] =>
    nodes
      .filter((n) => n.id !== activeId)
      .map((n) =>
        n.children?.length
          ? { ...n, children: removeActive(n.children) }
          : n,
      );

  let newParentId: string;
  let nextTree: CodeItem[];

  if (target.kind === "root-end") {
    newParentId = "";
    nextTree = [...removeActive(tree), { ...active, parentId: newParentId }];
  } else {
    if (found.subtreeIds.has(target.id)) return null; // 防环
    const overFound = findNodeAndSubtree(tree, target.id);
    if (!overFound) return null;
    const over = overFound.node;

    if (target.pos === "inside") {
      newParentId = over.id;
      const insertInside = (nodes: CodeItem[]): CodeItem[] =>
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
      newParentId = over.parentId && allIds.has(over.parentId) ? over.parentId : "";
      const insertSibling = (nodes: CodeItem[]): CodeItem[] => {
        const out: CodeItem[] = [];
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

  for (const pid of new Set([oldParentId, newParentId])) {
    nextTree = mapChildren(nextTree, pid, allIds, (children) =>
      children.map((c, i) => ({ ...c, sort: i + 1 })),
    );
  }

  const oldMap = new Map<string, CodeItem>();
  const indexOld = (nodes: CodeItem[]) => {
    for (const n of nodes) {
      oldMap.set(n.id, n);
      if (n.children?.length) indexOld(n.children);
    }
  };
  indexOld(tree);
  const changed: CodeItem[] = [];
  const walk = (nodes: CodeItem[]) => {
    for (const n of nodes) {
      const old = oldMap.get(n.id);
      if (
        old &&
        (old.sort !== n.sort || (old.parentId ?? "") !== (n.parentId ?? ""))
      ) {
        changed.push({ ...n });
      }
      if (n.children?.length) walk(n.children);
    }
  };
  walk(nextTree);
  return { newTree: nextTree, changed };
}

// 指针落点判定：扁平模式两区（前/后）；树形模式三区（前/子项/后），已展开且有子行的父节点仅给「前/子项」。
function zoneFromPointer(
  pointerY: number,
  overRect: { top: number; height: number },
  allowInside: boolean,
  overIsExpandedWithChildren: boolean,
): DropZone {
  const ratio = (pointerY - overRect.top) / Math.max(overRect.height, 1);
  if (!allowInside) {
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

// 将拖拽幽灵胶囊精准吸附到光标旁，避免长行或偏移产生飞出感。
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

export function CodeItemTreeTable({
  tree,
  loading,
  isTree,
  dragDisabled = false,
  canAdd = true,
  canEdit = true,
  canDelete = true,
  onEdit,
  onAddChild,
  onDelete,
  onReorder,
}: {
  tree: CodeItem[];
  loading: boolean;
  isTree: boolean;
  dragDisabled?: boolean;
  canAdd?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit: (item: CodeItem) => void;
  onAddChild: (parent: CodeItem) => void;
  onDelete: (item: CodeItem) => void;
  onReorder: (changed: CodeItem[]) => Promise<void>;
}) {
  // 本地树（乐观更新）：随 prop 同步（prop 已是组好的树）。
  const [localTree, setLocalTree] = useState<CodeItem[]>(tree);
  const [prevTree, setPrevTree] = useState(tree);
  // 展开集合：树形码表进入默认全部收起，用户手动展开后在静默刷新间保留状态。
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [reordering, setReordering] = useState(false);

  if (prevTree !== tree) {
    setPrevTree(tree);
    setLocalTree(tree);
  }

  const [activeId, setActiveId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  // 拖拽期实时记录视口 clientY，避免 @dnd-kit 的 scrollAdjustedTranslate 叠加滚动偏移导致落点漂移。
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

  const canDrag = !reordering && !dragDisabled && canEdit;
  const totalCount = useMemo(() => collectAllIds(localTree).size, [localTree]);
  const activeSubtree = useMemo(
    () => (activeId != null ? findNodeAndSubtree(localTree, activeId) : null),
    [localTree, activeId],
  );
  const activeNode = activeSubtree?.node ?? null;
  const activeDescendantCount = activeSubtree ? activeSubtree.subtreeIds.size - 1 : 0;

  // 树形模式拖拽进行中临时收起被拖节点子树，避免穿过自己子孙并保持单行占位清晰。
  const effectiveExpanded = useMemo(() => {
    if (!isTree || activeId == null || !expanded.has(activeId)) return expanded;
    const next = new Set(expanded);
    next.delete(activeId);
    return next;
  }, [isTree, expanded, activeId]);

  const flat = useMemo(
    () =>
      isTree
        ? flattenVisible(localTree, effectiveExpanded)
        : localTree.map((node) => ({ node, depth: 0 })),
    [isTree, localTree, effectiveExpanded],
  );

  // 树形模式悬停自动展开：指针停留在未展开父行「子项」区域 550ms 后自动展开。
  const hoverExpandId =
    isTree && dropTarget?.kind === "row" && dropTarget.pos === "inside"
      ? dropTarget.id
      : null;

  useEffect(() => {
    if (!isTree || hoverExpandId == null || activeId == null) return;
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
  }, [isTree, hoverExpandId, activeId, activeSubtree, expanded, localTree]);

  // 自定义碰撞检测：过滤自身与子孙防环；有指针坐标时用 pointerWithin（移出表格即取消），键盘回退 closestCenter。
  const collisionDetection: CollisionDetection = useCallback(
    (args) => {
      const blocked = activeSubtree?.subtreeIds;
      const validContainers = blocked
        ? args.droppableContainers.filter((c) => {
            if (c.id === ROOT_END_ID) return isTree;
            return !blocked.has(String(c.id));
          })
        : args.droppableContainers;
      if (args.pointerCoordinates) {
        return pointerWithin({ ...args, droppableContainers: validContainers });
      }
      return closestCenter({ ...args, droppableContainers: validContainers });
    },
    [activeSubtree, isTree],
  );

  function resolveDropTarget(
    e: Pick<DragMoveEvent, "active" | "over">,
  ): DropTarget | null {
    const { over } = e;
    if (!over) return null;
    if (over.id === ROOT_END_ID) return isTree ? { kind: "root-end" } : null;
    const overId = String(over.id);
    if (activeSubtree?.subtreeIds.has(overId)) return null;
    const overNode = findNodeAndSubtree(localTree, overId)?.node;
    const overIsExpandedWithChildren = Boolean(
      isTree && overNode?.children?.length && effectiveExpanded.has(overId),
    );
    const pointerY = livePointerYRef.current;
    const pos: DropZone =
      pointerY != null
        ? zoneFromPointer(pointerY, over.rect, isTree, overIsExpandedWithChildren)
        : posFromRects(e.active.rect.current.translated, over.rect);
    return { kind: "row", id: overId, pos };
  }

  function updateDropTarget(next: DropTarget | null) {
    setDropTarget((prev) => (sameDropTarget(prev, next) ? prev : next));
  }

  function toggleExpand(id: string) {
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
    if (!canDrag) return;
    setActiveId(String(e.active.id));
    livePointerYRef.current = getEventCoordinates(e.activatorEvent)?.y ?? null;
  }
  function onDragMove(e: DragMoveEvent) {
    updateDropTarget(resolveDropTarget(e));
  }
  function onDragOver(e: DragOverEvent) {
    updateDropTarget(resolveDropTarget(e));
  }
  async function onDragEnd(e: DragEndEvent) {
    if (!canDrag) {
      clearDragState();
      return;
    }
    const target = resolveDropTarget(e);
    const draggedId = String(e.active.id);
    clearDragState();
    if (!target) return;
    if (target.kind === "row" && target.id === draggedId) return;

    const result = computeMove(localTree, draggedId, target);
    if (!result) {
      toast.error("无法移动到自身或其子项下");
      return;
    }
    if (result.changed.length === 0) return;

    const oldTree = localTree;
    setLocalTree(result.newTree); // 乐观更新
    if (isTree && target.kind === "row" && target.pos === "inside") {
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
      setLocalTree(oldTree); // 回滚
      toast.error("移动失败，已还原");
    } finally {
      setReordering(false);
    }
  }

  const isAnyDragging = activeId != null;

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
        {/* 视图工具条 */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {isTree
                ? `共 ${totalCount} 项 · ${localTree.length} 个顶级`
                : `共 ${totalCount} 项`}
            </span>
            {dragDisabled && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                筛选状态下暂不支持拖拽排序
              </span>
            )}
            {reordering && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand">
                <Loader2 className="size-3 animate-spin" />
                保存排序中…
              </span>
            )}
          </div>
          {isTree && (
            <div className="flex shrink-0 gap-1">
              <Button variant="ghost" size="sm" onClick={expandAll} className="h-7 text-xs">
                展开全部
              </Button>
              <Button variant="ghost" size="sm" onClick={collapseAll} className="h-7 text-xs">
                收起全部
              </Button>
            </div>
          )}
        </div>

        {/* 表头 */}
        <div className="sticky top-0 z-10 grid grid-cols-[2rem_1fr_5rem_6rem] items-center border-b border-border/60 bg-background/40 px-4 py-2 text-[11px] font-medium text-muted-foreground lg:grid-cols-[2rem_1fr_10rem_4rem_5rem_6.5rem]">
          <span />
          <span>标签</span>
          <span className="hidden lg:block">值</span>
          <span className="hidden lg:block">排序</span>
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
                  className="grid shrink-0 grid-cols-[2rem_1fr_5rem_6rem] items-center gap-2 border-b px-4 py-2 lg:grid-cols-[2rem_1fr_10rem_4rem_5rem_6.5rem]"
                >
                  <Skeleton className="h-4 w-4" />
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="hidden h-5 w-20 lg:block" />
                  <Skeleton className="hidden h-5 w-10 lg:block" />
                  <Skeleton className="h-5 w-8" />
                  <Skeleton className="h-5 w-16" />
                </div>
              ))}
            </div>
          ) : localTree.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border text-muted-foreground">
                <Layers className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-foreground">暂无码表项</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {canAdd ? "新建一个码表项开始。" : "当前码表下暂无码表项。"}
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
                      isTree={isTree}
                      expanded={effectiveExpanded.has(node.id)}
                      hasChildren={!!node.children?.length}
                      isAnyDragging={isAnyDragging}
                      dropPos={rowDropPos}
                      canDrag={canDrag}
                      dragDisabled={dragDisabled}
                      canAdd={canAdd}
                      canEdit={canEdit}
                      canDelete={canDelete}
                      descendantCount={
                        activeId === node.id ? activeDescendantCount : 0
                      }
                      onToggleExpand={() => toggleExpand(node.id)}
                      onEdit={() => onEdit(node)}
                      onAddChild={() => onAddChild(node)}
                      onDelete={() => onDelete(node)}
                    />
                  );
                })}
              </SortableContext>
              {isTree && (
                <RootEndDropZone
                  isAnyDragging={isAnyDragging}
                  isOver={dropTarget?.kind === "root-end"}
                />
              )}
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
                <span className="truncate">{activeNode.label}</span>
                {activeNode.value && (
                  <span className="max-w-32 truncate font-mono text-[11px] text-muted-foreground">
                    {activeNode.value}
                  </span>
                )}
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

function SortableRow({
  node,
  depth,
  isTree,
  expanded,
  hasChildren,
  isAnyDragging,
  dropPos,
  canDrag,
  dragDisabled,
  canAdd,
  canEdit,
  canDelete,
  descendantCount,
  onToggleExpand,
  onEdit,
  onAddChild,
  onDelete,
}: {
  node: CodeItem;
  depth: number;
  isTree: boolean;
  expanded: boolean;
  hasChildren: boolean;
  isAnyDragging: boolean;
  dropPos: DropZone | null;
  canDrag: boolean;
  dragDisabled: boolean;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  descendantCount: number;
  onToggleExpand: () => void;
  onEdit: () => void;
  onAddChild: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({
    id: node.id,
    disabled: !canDrag,
  });
  const enabled = node.status === "1";

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "group relative grid shrink-0 grid-cols-[2rem_1fr_5rem_6rem] items-center border-b border-border/50 px-4 py-1.5 transition-colors lg:grid-cols-[2rem_1fr_10rem_4rem_5rem_6.5rem]",
        !isAnyDragging && "hover:bg-brand/[0.04]",
        isDragging && "border-dashed border-brand/55 bg-brand/5 opacity-55",
        dropPos === "inside" && "bg-brand/10 ring-1 ring-inset ring-brand/60",
      )}
    >
      {(dropPos === "before" || dropPos === "after") && (
        <div
          style={{ left: isTree ? 44 + depth * 20 : 44 }}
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
        disabled={!canDrag}
        {...attributes}
        {...listeners}
        title={
          dragDisabled
            ? "筛选状态下暂不支持拖拽排序"
            : !canEdit
              ? "无排序权限"
              : "拖拽排序"
        }
        className="flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:text-foreground active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-35"
        aria-label="拖拽排序"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* 标签（树形缩进 + 箭头；扁平不占箭头空间） */}
      <div
        className="flex min-w-0 items-center gap-1.5"
        style={isTree ? { paddingLeft: depth * 20 } : undefined}
      >
        {isTree && (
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
        )}
        <span className="truncate text-sm font-medium">{node.label}</span>
        {isDragging && descendantCount > 0 && (
          <span className="shrink-0 rounded-full bg-brand/12 px-1.5 py-0.5 text-[10px] font-medium text-brand">
            含 {descendantCount} 项
          </span>
        )}
      </div>

      {/* 值 */}
      <div className="hidden truncate font-mono text-xs text-muted-foreground lg:block">
        {node.value}
      </div>

      {/* 排序 */}
      <div className="hidden font-mono text-xs tabular-nums text-muted-foreground lg:block">
        {node.sort}
      </div>

      {/* 状态 */}
      <div>
        <Badge variant={enabled ? "success" : "outline"}>
          {enabled ? "启用" : "停用"}
        </Badge>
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
        {canEdit && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onEdit}
            aria-label="编辑"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        )}
        {isTree && canAdd && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onAddChild}
            aria-label="新增子项"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        )}
        {canDelete && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={onDelete}
            aria-label="删除"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {dropPos === "inside" && (
        <span className="pointer-events-none absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-medium text-primary-foreground shadow-sm">
          松手设为子项
        </span>
      )}
    </div>
  );
}

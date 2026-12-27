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
import type { MenuNode } from "@/types";
import { MenuIcon } from "@/components/menuIcons";

const ROOT_END_ID = "__root_end__" as const;

type DropZone = "before" | "inside" | "after";
type DropTarget =
  | { kind: "row"; id: number; pos: DropZone }
  | { kind: "root-end" };

// ---- 纯函数：树的遍历与移动计算 ----

function collectAllIds(
  nodes: MenuNode[],
  acc: Set<number> = new Set(),
): Set<number> {
  for (const n of nodes) {
    acc.add(n.id);
    if (n.children?.length) collectAllIds(n.children, acc);
  }
  return acc;
}

// 扁平化可见树（按展开状态），保留 depth 用于缩进。
function flattenVisible(
  nodes: MenuNode[],
  expanded: Set<number>,
  depth = 0,
  acc: { node: MenuNode; depth: number }[] = [],
): { node: MenuNode; depth: number }[] {
  for (const n of nodes) {
    acc.push({ node: n, depth });
    if (n.children?.length && expanded.has(n.id))
      flattenVisible(n.children, expanded, depth + 1, acc);
  }
  return acc;
}

// 不可变替换某父级的子数组。根判定：parentId 不是任何真实节点 id（-1/-2/0 等根标记都不是真实 id）。
function mapChildren(
  nodes: MenuNode[],
  parentId: number,
  allIds: Set<number>,
  updater: (children: MenuNode[]) => MenuNode[],
): MenuNode[] {
  if (!allIds.has(parentId)) return updater(nodes);
  return nodes.map((n) => {
    if (n.id === parentId) return { ...n, children: updater(n.children ?? []) };
    if (n.children?.length)
      return { ...n, children: mapChildren(n.children, parentId, allIds, updater) };
    return n;
  });
}

// 查找节点 + 其子树 id 集合。
function findNodeAndSubtree(
  nodes: MenuNode[],
  id: number,
): { node: MenuNode; subtreeIds: Set<number> } | null {
  for (const n of nodes) {
    if (n.id === id) return { node: n, subtreeIds: collectAllIds([n]) };
    if (n.children?.length) {
      const r = findNodeAndSubtree(n.children, id);
      if (r) return r;
    }
  }
  return null;
}

// 拖拽移动：支持三区落点（before/inside/after）与顶级末尾（root-end）。
// 拖整棵子树时只改 active 自身的 parentId/sort，子孙 parentId 不变。
// 重算受影响父级兄弟的 sort（dense 1..N）；非法（环/未找到）返回 null。
function computeMove(
  tree: MenuNode[],
  activeId: number,
  target: DropTarget,
  rootParentId: number,
): { newTree: MenuNode[]; changed: MenuNode[] } | null {
  const found = findNodeAndSubtree(tree, activeId);
  if (!found) return null;
  const active = found.node;
  const oldParentId = active.parentId;

  const removeActive = (nodes: MenuNode[]): MenuNode[] =>
    nodes
      .filter((n) => n.id !== activeId)
      .map((n) =>
        n.children?.length
          ? { ...n, children: removeActive(n.children) }
          : n,
      );

  let newParentId: number;
  let nextTree: MenuNode[];

  if (target.kind === "root-end") {
    newParentId = rootParentId;
    nextTree = [...removeActive(tree), { ...active, parentId: newParentId }];
  } else {
    if (found.subtreeIds.has(target.id)) return null; // 防环
    const overFound = findNodeAndSubtree(tree, target.id);
    if (!overFound) return null;
    const over = overFound.node;

    if (target.pos === "inside") {
      newParentId = over.id;
      const insertInside = (nodes: MenuNode[]): MenuNode[] =>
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
      const insertSibling = (nodes: MenuNode[]): MenuNode[] => {
        const out: MenuNode[] = [];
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

  // 重算受影响父级兄弟的 sort。allIds 用于判断根（parentId 非真实节点 id 即根）。
  const allIds = collectAllIds(tree);
  for (const pid of new Set([oldParentId, newParentId])) {
    nextTree = mapChildren(nextTree, pid, allIds, (children) =>
      children.map((c, i) => ({ ...c, sort: i + 1 })),
    );
  }

  // 收集变化节点（与原树对比 sort/parentId）
  const oldMap = new Map<number, MenuNode>();
  const indexOld = (nodes: MenuNode[]) => {
    for (const n of nodes) {
      oldMap.set(n.id, n);
      if (n.children?.length) indexOld(n.children);
    }
  };
  indexOld(tree);
  const changed: MenuNode[] = [];
  const walk = (nodes: MenuNode[]) => {
    for (const n of nodes) {
      const old = oldMap.get(n.id);
      if (old && (old.sort !== n.sort || old.parentId !== n.parentId))
        changed.push({ ...n });
      if (n.children?.length) walk(n.children);
    }
  };
  walk(nextTree);
  return { newTree: nextTree, changed };
}

// 根据指针 Y 在目标行内的相对位置判定三区落点：前 / 子级 / 后。
// 已展开且有可见子行的父节点只给「前 / 子级」，避免底线跨过子孙造成歧义。
function zoneFromPointer(
  pointerY: number,
  overRect: { top: number; height: number },
  overIsExpandedWithChildren: boolean,
): DropZone {
  const ratio = (pointerY - overRect.top) / Math.max(overRect.height, 1);
  if (overIsExpandedWithChildren) {
    return ratio < 0.3 ? "before" : "inside";
  }
  if (ratio < 0.25) return "before";
  if (ratio > 0.75) return "after";
  return "inside";
}

// 无指针坐标（键盘操作）时回退为矩形中线判定。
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

export function MenuTreeTable({
  rootParentId,
  tree,
  loading,
  onEdit,
  onAddChild,
  onDelete,
  onReorder,
}: {
  rootParentId: number;
  tree: MenuNode[] | null;
  loading: boolean;
  onEdit: (node: MenuNode) => void;
  onAddChild: (parent: MenuNode) => void;
  onDelete: (node: MenuNode) => void;
  onReorder: (changed: MenuNode[]) => Promise<void>;
}) {
  // 本地树（乐观更新）：随 prop 同步。
  const [localTree, setLocalTree] = useState<MenuNode[]>(tree ?? []);
  const [prevTree, setPrevTree] = useState(tree);
  // 展开集合：进入默认全部收起，用户手动展开后在 refresh 间保持状态。
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const [reordering, setReordering] = useState(false);

  if (prevTree !== tree) {
    setPrevTree(tree);
    setLocalTree(tree ?? []);
  }

  const [activeId, setActiveId] = useState<number | null>(null);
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

  const totalCount = useMemo(() => collectAllIds(localTree).size, [localTree]);
  const activeSubtree = useMemo(
    () => (activeId != null ? findNodeAndSubtree(localTree, activeId) : null),
    [localTree, activeId],
  );
  const activeNode = activeSubtree?.node ?? null;
  const activeDescendantCount = activeSubtree ? activeSubtree.subtreeIds.size - 1 : 0;

  // 拖拽进行中临时收起被拖节点子树，避免穿过自己子孙并保持单行占位清晰。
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

  // 悬停自动展开：指针停留在未展开的父行「子菜单」区域 550ms 后自动展开。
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

  // 自定义碰撞检测：过滤自身与子孙防环；有指针坐标时用 pointerWithin（移出表格即取消），键盘回退 closestCenter。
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
    if (!over) return null;
    if (over.id === ROOT_END_ID) return { kind: "root-end" };
    const overId = Number(over.id);
    if (activeSubtree?.subtreeIds.has(overId)) return null;
    const overNode = findNodeAndSubtree(localTree, overId)?.node;
    const overIsExpandedWithChildren = Boolean(
      overNode?.children?.length && effectiveExpanded.has(overId),
    );
    const pointerY = livePointerYRef.current;
    const pos: DropZone =
      pointerY != null
        ? zoneFromPointer(pointerY, over.rect, overIsExpandedWithChildren)
        : posFromRects(e.active.rect.current.translated, over.rect);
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
    if (reordering) {
      clearDragState();
      return;
    }
    const target = resolveDropTarget(e);
    const draggedId = Number(e.active.id);
    clearDragState();
    if (!target) return;
    if (target.kind === "row" && target.id === draggedId) return;

    const result = computeMove(localTree, draggedId, target, rootParentId);
    if (!result) {
      toast.error("无法移动到自身或其子菜单下");
      return;
    }
    if (result.changed.length === 0) return;

    const oldTree = localTree;
    setLocalTree(result.newTree); // 乐观更新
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
        <div className="sticky top-0 z-10 grid grid-cols-[2rem_1fr_5rem_6rem] items-center border-b border-border/60 bg-background/40 px-4 py-2 text-[11px] font-medium text-muted-foreground lg:grid-cols-[2rem_1fr_13rem_5rem_7.5rem_6.5rem]">
          <span />
          <span>菜单</span>
          <span className="hidden lg:block">路径</span>
          <span>白名单</span>
          <span className="hidden lg:block">更新时间</span>
          <span className="text-right">操作</span>
        </div>

        {/* 行 */}
        <div className="flex flex-1 flex-col overflow-auto">
          {loading ? (
            <div className="flex flex-col">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[2rem_1fr_5rem_6rem] items-center gap-2 border-b px-4 py-2 lg:grid-cols-[2rem_1fr_13rem_5rem_7.5rem_6.5rem]"
                >
                  <Skeleton className="h-4 w-4" />
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="hidden h-5 w-24 lg:block" />
                  <Skeleton className="h-5 w-8" />
                  <Skeleton className="hidden h-5 w-20 lg:block" />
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
                <p className="text-sm font-medium text-foreground">暂无菜单</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  新建一个顶级菜单开始组织导航。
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
              <RootEndDropZone
                isAnyDragging={isAnyDragging}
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
                <IconChip name={activeNode.icon} />
                <span className="truncate">{activeNode.name}</span>
                {activeNode.path && (
                  <span className="max-w-32 truncate font-mono text-[11px] text-muted-foreground">
                    {activeNode.path}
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
          {isOver ? "松手移至顶级菜单末尾" : "拖到此处移至顶级菜单末尾"}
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
  descendantCount,
  onToggleExpand,
  onEdit,
  onAddChild,
  onDelete,
}: {
  node: MenuNode;
  depth: number;
  expanded: boolean;
  hasChildren: boolean;
  isAnyDragging: boolean;
  dropPos: DropZone | null;
  reordering: boolean;
  descendantCount: number;
  onToggleExpand: () => void;
  onEdit: () => void;
  onAddChild: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({
    id: node.id,
    disabled: reordering,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "group relative grid shrink-0 grid-cols-[2rem_1fr_5rem_6rem] items-center border-b border-border/50 px-4 py-1.5 transition-colors lg:grid-cols-[2rem_1fr_13rem_5rem_7.5rem_6.5rem]",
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
        disabled={reordering}
        {...attributes}
        {...listeners}
        className="flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:text-foreground active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="拖拽排序"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* 菜单：图标 + 名称（签名：忠实导航项预览），树形缩进 */}
      <div
        className="flex min-w-0 items-center gap-1.5"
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
        <IconChip name={node.icon} />
        <span className="truncate text-sm font-medium">{node.name}</span>
        {isDragging && descendantCount > 0 && (
          <span className="shrink-0 rounded-full bg-brand/12 px-1.5 py-0.5 text-[10px] font-medium text-brand">
            含 {descendantCount} 项
          </span>
        )}
      </div>

      {/* 路径 */}
      <div className="hidden truncate font-mono text-xs text-muted-foreground lg:block">
        {node.path}
      </div>

      {/* 白名单 */}
      <div>
        <Badge variant={node.whiteList === "1" ? "info" : "outline"}>
          {node.whiteList === "1" ? "是" : "否"}
        </Badge>
      </div>

      {/* 更新时间 */}
      <div className="hidden truncate text-xs text-muted-foreground lg:block tabular-nums">
        {node.updateTime}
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
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onEdit}
          aria-label="编辑"
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onAddChild}
          aria-label="新增子菜单"
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-destructive"
          onClick={onDelete}
          aria-label="删除"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {dropPos === "inside" && (
        <span className="pointer-events-none absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-medium text-primary-foreground shadow-sm">
          松手设为子菜单
        </span>
      )}
    </div>
  );
}

"use client";

import { useMemo, useState, type DragEvent } from "react";
import type { Edge } from "@xyflow/react";
import {
  ArrowRight,
  GripVertical,
  Layers,
  ListTree,
  PanelLeftClose,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  APPLY_NODE,
  PROCESS_NODE_LIST,
  PROCESS_NODE_REGISTRY,
  type KindMeta,
  type ProcessFlowNode,
  type ProcessNodeKind,
} from "@/components/process-flow/nodes";

export interface ProcessValidationSets {
  errorNodes: Set<string>;
  warningNodes: Set<string>;
  errorEdges: Set<string>;
  warningEdges: Set<string>;
}

export function ProcessLeftDrawer({
  nodes,
  edges,
  editing,
  validationSets,
  hasErrors,
  selectedNodeId,
  selectedEdgeId,
  activeTab,
  onTabChange,
  onSelectNode,
  onSelectEdge,
  onDragStartNode,
  onClose,
}: {
  nodes: ProcessFlowNode[];
  edges: Edge[];
  editing: boolean;
  validationSets: ProcessValidationSets;
  hasErrors: boolean;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  activeTab: "palette" | "outline";
  onTabChange: (tab: "palette" | "outline") => void;
  onSelectNode: (id: string) => void;
  onSelectEdge: (id: string) => void;
  onDragStartNode: (e: DragEvent, kind: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");

  // 搜索过滤 + 分组（保持 REGISTRY 内 group 顺序）。申请节点作为预设挂「任务」组，固定排首。
  const groupedPalette = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: Array<KindMeta | typeof APPLY_NODE> = PROCESS_NODE_LIST.filter(
      (m) => !q || m.label.toLowerCase().includes(q),
    );
    if (!q || APPLY_NODE.label.toLowerCase().includes(q)) list.push(APPLY_NODE);
    const groups = new Map<string, typeof list>();
    for (const m of list) groups.set(m.group, [...(groups.get(m.group) ?? []), m]);
    const TASK_ORDER = [APPLY_NODE.kind, "userTask", "ccNode", "serviceTask"];
    const taskGroup = groups.get("任务");
    if (taskGroup) {
      taskGroup.sort((a, b) => {
        const ra = TASK_ORDER.indexOf(a.kind);
        const rb = TASK_ORDER.indexOf(b.kind);
        return (ra === -1 ? TASK_ORDER.length : ra) - (rb === -1 ? TASK_ORDER.length : rb);
      });
    }
    return [...groups.entries()];
  }, [search]);

  const nodeLabelById = useMemo(
    () => new Map(nodes.map((n) => [n.id, n.data.label || n.id])),
    [nodes],
  );

  const existsUnique = (kind: string) => {
    if (kind === APPLY_NODE.kind) return nodes.some((n) => n.id === APPLY_NODE.nodeId);
    const meta = PROCESS_NODE_REGISTRY[kind as ProcessNodeKind];
    return Boolean(meta?.unique && nodes.some((n) => n.type === kind));
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 flex-col gap-2 border-b border-border/70 p-2.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-xs font-semibold text-foreground">
            {activeTab === "palette" ? "节点库" : "流程大纲"}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="收起节点面板"
            className="inline-flex items-center gap-1 rounded-md border border-border/75 bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand/50 hover:text-foreground"
          >
            <PanelLeftClose className="size-3.5" />
            收起
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted/65 p-0.5">
          <button
            type="button"
            onClick={() => onTabChange("palette")}
            className={cn(
              "flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors",
              activeTab === "palette"
                ? "bg-surface text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Layers className="size-3.5" />
            节点库
          </button>
          <button
            type="button"
            onClick={() => onTabChange("outline")}
            className={cn(
              "flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors",
              activeTab === "outline"
                ? "bg-surface text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <ListTree className="size-3.5" />
            大纲
            {hasErrors && <span className="size-1.5 rounded-full bg-error" aria-label="有错误" />}
          </button>
        </div>

        {activeTab === "palette" && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索节点类型"
              aria-label="搜索节点类型"
              className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-3 text-xs outline-none transition-colors focus:border-brand"
            />
          </div>
        )}
      </div>

      {activeTab === "palette" ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-3">
            {groupedPalette.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">无匹配节点</p>
            ) : (
              groupedPalette.map(([group, items]) => (
                <div key={group}>
                  <div className="mb-1.5 px-0.5 text-[11px] font-medium text-muted-foreground">
                    {group}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {items.map((meta) => {
                      const Icon = meta.icon;
                      const placed = existsUnique(meta.kind);
                      const draggable = !placed && editing;
                      return (
                        <div
                          key={meta.kind}
                          draggable={draggable}
                          onDragStart={(e) => {
                            if (!draggable) {
                              e.preventDefault();
                              return;
                            }
                            onDragStartNode(e, meta.kind);
                          }}
                          title={meta.label}
                          className={cn(
                            "flex select-none items-center gap-2 rounded-lg border border-border/80 bg-background px-2.5 py-2 text-left text-xs transition-colors",
                            draggable
                              ? "cursor-grab hover:border-brand/55 hover:bg-brand/5 active:cursor-grabbing"
                              : "cursor-not-allowed opacity-55",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-6 shrink-0 items-center justify-center rounded-md",
                              meta.iconChip,
                            )}
                          >
                            <Icon className="size-3.5" />
                          </span>
                          <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                            {meta.label}
                          </span>
                          {placed ? (
                            <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                              已放
                            </span>
                          ) : (
                            <GripVertical className="size-3.5 shrink-0 text-muted-foreground/75" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="shrink-0 border-t border-border/60 bg-background/50 px-3 py-2 text-[11px] leading-snug text-muted-foreground">
            拖入画布放置；落在线上自动插入 · Delete 删除
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-2.5">
          <div>
            <div className="mb-1.5 flex items-center justify-between px-1.5 text-[11px] font-medium text-muted-foreground">
              <span>节点</span>
              <span className="font-mono text-[10px] tabular-nums">{nodes.length}</span>
            </div>
            <div className="space-y-0.5">
              {nodes.map((n) => {
                const kind = (n.type as ProcessNodeKind) ?? "serviceTask";
                const meta = PROCESS_NODE_REGISTRY[kind];
                const Icon = meta.icon;
                const active = selectedNodeId === n.id;
                const hasErr = validationSets.errorNodes.has(n.id);
                const hasWarn = !hasErr && validationSets.warningNodes.has(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onSelectNode(n.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                      active
                        ? "bg-brand/10 font-medium text-brand"
                        : "text-foreground/90 hover:bg-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded",
                        meta.iconChip,
                      )}
                    >
                      <Icon className="size-3" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{n.data.label || meta.label}</span>
                    {hasErr && (
                      <span className="size-2 shrink-0 rounded-full bg-error" aria-label="有错误" />
                    )}
                    {hasWarn && (
                      <span className="size-2 shrink-0 rounded-full bg-warning" aria-label="有警告" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between px-1.5 text-[11px] font-medium text-muted-foreground">
              <span>连线</span>
              <span className="font-mono text-[10px] tabular-nums">{edges.length}</span>
            </div>
            <div className="space-y-0.5">
              {edges.length === 0 ? (
                <p className="px-2 py-2 text-[11px] text-muted-foreground">暂无连线</p>
              ) : (
                edges.map((e) => {
                  const active = selectedEdgeId === e.id;
                  const hasErr = validationSets.errorEdges.has(e.id);
                  const hasWarn = !hasErr && validationSets.warningEdges.has(e.id);
                  const labelText = typeof e.label === "string" && e.label.trim() ? e.label.trim() : null;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => onSelectEdge(e.id)}
                      className={cn(
                        "flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[11px] transition-colors",
                        active
                          ? "bg-brand/10 font-medium text-brand"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {labelText ? (
                        <span className="min-w-0 flex-1 truncate">{labelText}</span>
                      ) : (
                        <>
                          <span className="truncate">{nodeLabelById.get(e.source) ?? e.source}</span>
                          <ArrowRight className="size-3 shrink-0 opacity-60" />
                          <span className="min-w-0 flex-1 truncate">
                            {nodeLabelById.get(e.target) ?? e.target}
                          </span>
                        </>
                      )}
                      {hasErr && (
                        <span className="size-2 shrink-0 rounded-full bg-error" aria-label="有错误" />
                      )}
                      {hasWarn && (
                        <span className="size-2 shrink-0 rounded-full bg-warning" aria-label="有警告" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useMemo } from "react";
import { ConnectionMode, ReactFlow } from "@xyflow/react";
// 前台路由不经过设计器，库样式要自己带（与设计器里的同名 import 由打包器去重）。
import "@xyflow/react/dist/style.css";
import { useIsDark } from "@/hooks/useIsDark";
import type { ProcessRawData, ProcessTrack } from "@/types";
import {
  processNodeTypes,
  type ProcessFlowNode,
  type ProcessNodeData,
} from "./nodes";
import {
  applyEdgeVisual,
  canvasBackdropColor,
  DEFAULT_EDGE_OPTIONS,
  edgeColors,
  edgesFromRaw,
  nodeSizeFor,
  nodesFromRaw,
} from "./flow-utils";
import { computeEdgeRoutes } from "./routing";
import { FlowRouteContext, processEdgeTypes } from "./ProcessEdge";
import { FlowCanvasChrome } from "./FlowChrome";

// 流程图只读画布（前台流程预览/流程追踪用）。rawData 持久化了节点 position，直接 fitView 还原，不做重排。
// 与设计器共享 V3-B2 顶线双区节点、正交避障引擎（含交叉微断桥）与磨砂控件条/语义缩略图。
// **父容器必须显式定高**（ReactFlow 撑满父级，父级不定高则画布塌成 0）。
export function ProcessFlowCanvas({
  rawData,
  track,
  selectedNodeId,
  clickableNodeIds,
  onNodeClick,
  onPaneClick,
  className,
}: {
  /** 流程定义画布数据（ProcessDefinition.rawData） */
  rawData?: ProcessRawData;
  /** 流程追踪信息（ProcessInstance.processTrack）；不传=纯预览 */
  track?: ProcessTrack;
  /** 记录面板选中的节点 id（注入 __selected 中性 ring） */
  selectedNodeId?: string | null;
  /** 有处理记录的节点 id 集合（注入 cursor-pointer 可点性提示） */
  clickableNodeIds?: ReadonlySet<string>;
  /** 节点点击（流程追踪面板联动用；不传则不可点） */
  onNodeClick?: (nodeId: string) => void;
  /** 空白点击（清除节点选中、面板回流程时间线） */
  onPaneClick?: () => void;
  /** 外层容器类名（必须含确定高度，如 h-[70vh]） */
  className?: string;
}) {
  const isDark = useIsDark();
  const colors = useMemo(() => edgeColors(isDark), [isDark]);
  const canvasBgCss = useMemo(() => canvasBackdropColor(isDark), [isDark]);

  // 节点：rawData 还原 + 初始尺寸提示（防只读受控画布 MiniMap 空白）+ 追踪态注入。
  const nodes = useMemo(() => {
    const list = nodesFromRaw(rawData);
    const done = new Set(track?.doneNodeIds ?? []);
    const active = new Set(track?.activeNodeIds ?? []);
    const current = track?.currentNodeId;
    return list.map((n) => {
      const { w, h } = nodeSizeFor(n);
      const sized: ProcessFlowNode = { ...n, initialWidth: w, initialHeight: h };
      const withClick =
        clickableNodeIds != null && clickableNodeIds.has(n.id)
          ? { ...sized, className: "cursor-pointer" }
          : sized;
      const data: ProcessNodeData = { ...n.data };
      if (track) {
        if (current === n.id) {
          data.__active = true;
          data.__current = true;
          data.__trackState = "current";
        } else if (active.has(n.id)) {
          data.__active = true;
          data.__trackState = "active";
        } else if (done.has(n.id)) {
          data.__done = true;
          data.__trackState = "done";
        } else {
          data.__trackState = "pending";
        }
      }
      if (selectedNodeId === n.id) data.__selected = true;
      return { ...withClick, data };
    });
  }, [rawData, track, selectedNodeId, clickableNodeIds]);

  // 边：追踪优先（已走过且指向活跃节点→蓝流向动效 > 已走过绿 > 默认分支紫 > 常态）。
  const edges = useMemo(() => {
    const passed = new Set(track?.passedEdgeIds ?? []);
    const active = new Set(track?.activeNodeIds ?? []);
    if (track?.currentNodeId) active.add(track.currentNodeId);
    return edgesFromRaw(rawData, nodes).map((e) => {
      if (passed.has(e.id) && active.has(e.target)) {
        return applyEdgeVisual(e, "hover-insert", colors);
      }
      if (passed.has(e.id)) return applyEdgeVisual(e, "done", colors);
      if (e.data?.isDefault === true) return applyEdgeVisual(e, "default", colors);
      return applyEdgeVisual(e, "base", colors);
    });
  }, [rawData, nodes, track, colors]);

  // 批量计算全部边的正交避障路由，与设计器呈现完全一致。
  const routes = useMemo(() => computeEdgeRoutes(nodes, edges), [nodes, edges]);
  const routeCtx = useMemo(() => ({ routes, canvasBgCss }), [routes, canvasBgCss]);

  return (
    <div className={className}>
      <FlowRouteContext.Provider value={routeCtx}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={processNodeTypes}
          edgeTypes={processEdgeTypes}
          connectionMode={ConnectionMode.Loose}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          onNodeClick={(_, n) => onNodeClick?.(n.id)}
          onPaneClick={onPaneClick}
          defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
          fitView
          proOptions={{ hideAttribution: true }}
          style={{ backgroundColor: canvasBgCss }}
          className="flow-readonly bg-background"
        >
          <FlowCanvasChrome
            minimapNodeColor={
              track
                ? (n) => {
                    const d = n.data as ProcessNodeData;
                    if (d.__current || d.__active) return colors.active;
                    if (d.__done) return colors.done;
                    return "color-mix(in oklab, var(--muted-foreground) 45%, var(--border))";
                  }
                : undefined
            }
          />
        </ReactFlow>
      </FlowRouteContext.Provider>
    </div>
  );
}

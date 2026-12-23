"use client";

import { createContext, useContext } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  useReactFlow,
  type EdgeProps,
  type EdgeTypes,
} from "@xyflow/react";
import { cn } from "@/lib/utils";
import {
  EDGE_ERROR_DARK,
  EDGE_ERROR_LIGHT,
  EDGE_WARNING_DARK,
  EDGE_WARNING_LIGHT,
  TRACK_DONE_DARK,
  TRACK_DONE_LIGHT,
} from "./flow-utils";
import type { ProcessEdgeData } from "./nodes";
import { simplifyPoints, type Point, type RoutedEdge } from "./routing";

// 画布级路由上下文：由外层（ProcessDesigner / ProcessFlowCanvas）一次性批量算好全部边路由，
// 避免每条边独立重复建网格，并让边之间实现同侧分槽与平行分轨。
export interface FlowRouteContextValue {
  routes: ReadonlyMap<string, RoutedEdge>;
  /** 聚焦模式下被淡化的边 id（EdgeLabelRenderer 在独立 portal 中，需同步淡化） */
  dimmedEdges?: ReadonlySet<string> | null;
  /** 编辑态允许拖拽中间线段手动微调；只读态不传 */
  onWaypointsChange?: (edgeId: string, waypoints: Point[] | undefined) => void;
}

export const FlowRouteContext = createContext<FlowRouteContextValue>({
  routes: new Map(),
});

// 自定义正交避障连线组件（设计器 + 前台预览/追踪共用）：
// - 消费 FlowRouteContext 的 A* 避障路径（兜底回退 smoothstep）
// - HTML EdgeLabelRenderer 渲染主题自适应胶囊标签（告别暗色刺眼白底与虚线穿字）
// - 编辑态选中时支持直接拖动正交中间线段微调走线，双击重置为自动避障路由
function ProcessEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  data,
  selected,
  style,
  markerEnd,
  interactionWidth = 24,
}: EdgeProps) {
  const { routes, dimmedEdges, onWaypointsChange } = useContext(FlowRouteContext);
  const { screenToFlowPosition } = useReactFlow();
  const route = routes.get(id);
  const edgeData = (data ?? {}) as ProcessEdgeData;
  const isDefault = edgeData.isDefault === true;
  const isDimmed = dimmedEdges?.has(id) ?? false;

  let edgePath: string;
  let labelX: number;
  let labelY: number;

  if (route) {
    edgePath = route.path;
    labelX = route.labelX;
    labelY = route.labelY;
  } else {
    const [fallbackPath, fx, fy] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 8,
    });
    edgePath = fallbackPath;
    labelX = fx;
    labelY = fy;
  }

  const labelText =
    typeof label === "string" && label.trim() !== ""
      ? label
      : isDefault
        ? "默认"
        : "";

  // 编辑态且选中：把可拖动的中间直段（下标 1 .. pts.length - 3）暴露为微调拖拽手柄。
  const canDragSegments = Boolean(selected && onWaypointsChange && route && route.points.length >= 4);
  const pts = route?.points ?? [];

  function startSegmentDrag(segIndex: number, isHorizontal: boolean, e: React.PointerEvent) {
    if (!onWaypointsChange || !route) return;
    e.stopPropagation();
    e.preventDefault();

    const initialPts = route.points.map((p) => ({ ...p }));
    const startFlow = screenToFlowPosition({ x: e.clientX, y: e.clientY });

    const onMove = (ev: PointerEvent) => {
      const cur = screenToFlowPosition({ x: ev.clientX, y: ev.clientY });
      const next = initialPts.map((p) => ({ ...p }));
      if (isHorizontal) {
        const dy = cur.y - startFlow.y;
        next[segIndex].y += dy;
        next[segIndex + 1].y += dy;
      } else {
        const dx = cur.x - startFlow.x;
        next[segIndex].x += dx;
        next[segIndex + 1].x += dx;
      }
      // 只存内部折点（去掉起终点），simplify 保持干净。
      const inner = simplifyPoints(next).slice(1, -1);
      if (inner.length > 0) {
        onWaypointsChange(id, inner);
      }
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  // 根据连线当前描边色同步标签语义色（选中蓝 > 错误红 > 警告琥珀 > 追踪已走过绿 > 默认分支紫 > 常态跟随主题）。
  const strokeColor = typeof style?.stroke === "string" ? style.stroke : undefined;
  const isError = strokeColor === EDGE_ERROR_LIGHT || strokeColor === EDGE_ERROR_DARK;
  const isWarning = strokeColor === EDGE_WARNING_LIGHT || strokeColor === EDGE_WARNING_DARK;
  const isDone = strokeColor === TRACK_DONE_LIGHT || strokeColor === TRACK_DONE_DARK;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={style}
        markerEnd={markerEnd}
        interactionWidth={interactionWidth}
      />

      {/* 编辑态选中时，中间直段支持直接拖动微调走线；双击清除手动折点回退自动避障 */}
      {canDragSegments &&
        pts.slice(1, -2).map((a, idx) => {
          const segIndex = idx + 1;
          const b = pts[segIndex + 1];
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          if (len < 16) return null;
          const isHoriz = Math.abs(a.y - b.y) < 1;
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2;
          return (
            <g key={segIndex}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="transparent"
                strokeWidth={14}
                className={isHoriz ? "cursor-ns-resize" : "cursor-ew-resize"}
                onPointerDown={(e) => startSegmentDrag(segIndex, isHoriz, e)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onWaypointsChange?.(id, undefined);
                }}
              />
              {/* 小巧的中点把手圆片，提示该段可拖动调整 */}
              <circle
                cx={midX}
                cy={midY}
                r={3.5}
                className={cn(
                  "fill-background stroke-[1.5]",
                  isHoriz ? "cursor-ns-resize" : "cursor-ew-resize",
                )}
                style={{ stroke: strokeColor ?? "var(--brand)" }}
                onPointerDown={(e) => startSegmentDrag(segIndex, isHoriz, e)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onWaypointsChange?.(id, undefined);
                }}
              />
            </g>
          );
        })}

      {/* 主题自适应胶囊标签：不透明底遮挡下方连线（默认分支紫虚线也不再穿字），明暗与 11 套预设自动协调 */}
      {labelText && (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            className={cn(
              "nodrag nopan pointer-events-none absolute left-0 top-0 transition-opacity duration-150",
              isDimmed && "opacity-35",
            )}
          >
            <span
              className={cn(
                "inline-flex max-w-36 items-center truncate rounded-sm border px-1.5 py-0.5 text-[11px] font-medium leading-none shadow-2xs transition-colors",
                selected
                  ? "border-blue-500/50 bg-background text-blue-600 dark:border-blue-400/60 dark:text-blue-400"
                  : isError
                    ? "border-error/60 bg-background text-error"
                    : isWarning
                      ? "border-warning/60 bg-background text-warning"
                      : isDone
                        ? "border-emerald-500/45 bg-background text-emerald-600 dark:border-emerald-400/55 dark:text-emerald-400"
                        : isDefault
                          ? "border-purple-500/40 bg-background text-purple-600 dark:border-purple-400/50 dark:text-purple-300"
                          : "border-border bg-background/95 text-foreground",
              )}
            >
              {labelText}
            </span>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

// 模块级稳定引用（React Flow edgeTypes 契约，避免渲染期重建）。
export const processEdgeTypes: EdgeTypes = {
  process: ProcessEdgeComponent,
};

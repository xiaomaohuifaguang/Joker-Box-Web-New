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
import { Plus } from "lucide-react";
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
import {
  sideNormal,
  simplifyPoints,
  type Point,
  type PortSide,
} from "./routing";
import type { RoutedEdge } from "./routing";

// 画布级路由上下文：由外层（ProcessDesigner / ProcessFlowCanvas）一次性批量算好全部边路由，
// 避免每条边独立重复建网格，并让边之间实现同侧分槽与平行分轨。
export interface FlowRouteContextValue {
  routes: ReadonlyMap<string, RoutedEdge>;
  /** 聚焦模式下被淡化的边 id（EdgeLabelRenderer 在独立 portal 中，需同步淡化） */
  dimmedEdges?: ReadonlySet<string> | null;
  /** 画布背景色（用于绘制连线交叉微断桥护边） */
  canvasBgCss?: string;
  /** 当前悬停的边 id（编辑态用于显示中点 + 快捷插入） */
  hoverEdgeId?: string | null;
  /** 正在打开 + 插入菜单的边 id（钉住按钮与高亮） */
  activeInsertEdgeId?: string | null;
  /** 拖节点压边命中的边 id（显示「松手插入此处」胶囊） */
  dropTargetEdgeId?: string | null;
  /** 编辑态允许拖拽任意线段手动微调；只读态不传 */
  onWaypointsChange?: (edgeId: string, waypoints: Point[] | undefined) => void;
  /** 开始拖动线段前记录撤销快照 */
  onWaypointsDragStart?: () => void;
  onEdgeEnter?: (edgeId: string) => void;
  onEdgeLeave?: () => void;
  onOpenEdgeInsert?: (edgeId: string, clientX: number, clientY: number) => void;
}

export const FlowRouteContext = createContext<FlowRouteContextValue>({
  routes: new Map(),
});

// 计算拖动任意线段后的内部 waypoints（兼容 2 点直线、3 点 L 形、4+ 点折线）。
function computeDraggedWaypoints(
  initialPts: Point[],
  segIndex: number,
  isHoriz: boolean,
  dx: number,
  dy: number,
  sourceSide: PortSide,
  targetSide: PortSide,
): Point[] | undefined {
  const n = initialPts.length;
  if (n < 2) return undefined;

  if (n === 2) {
    const [a, b] = initialPts;
    if (isHoriz) {
      if (Math.abs(dy) < 4) return undefined;
      const span = Math.abs(b.x - a.x);
      const stub = Math.min(22, Math.max(12, span * 0.22));
      const sgn = b.x >= a.x ? 1 : -1;
      const targetY = Math.round(a.y + dy);
      return [
        { x: Math.round(a.x + sgn * stub), y: Math.round(a.y) },
        { x: Math.round(a.x + sgn * stub), y: targetY },
        { x: Math.round(b.x - sgn * stub), y: targetY },
        { x: Math.round(b.x - sgn * stub), y: Math.round(b.y) },
      ];
    }
    if (Math.abs(dx) < 4) return undefined;
    const span = Math.abs(b.y - a.y);
    const stub = Math.min(22, Math.max(12, span * 0.22));
    const sgn = b.y >= a.y ? 1 : -1;
    const targetX = Math.round(a.x + dx);
    return [
      { x: Math.round(a.x), y: Math.round(a.y + sgn * stub) },
      { x: targetX, y: Math.round(a.y + sgn * stub) },
      { x: targetX, y: Math.round(b.y - sgn * stub) },
      { x: Math.round(b.x), y: Math.round(b.y - sgn * stub) },
    ];
  }

  if (n === 3) {
    const [a, corner, b] = initialPts;
    if (segIndex === 0) {
      if (isHoriz) {
        if (Math.abs(dy) < 4) return undefined;
        const sn = sideNormal(sourceSide);
        const sStub = { x: Math.round(a.x + sn.x * 18), y: Math.round(a.y + sn.y * 18) };
        const targetY = Math.round(a.y + dy);
        return [sStub, { x: sStub.x, y: targetY }, { x: Math.round(b.x), y: targetY }];
      }
      if (Math.abs(dx) < 4) return undefined;
      const sn = sideNormal(sourceSide);
      const sStub = { x: Math.round(a.x + sn.x * 18), y: Math.round(a.y + sn.y * 18) };
      const targetX = Math.round(a.x + dx);
      return [sStub, { x: targetX, y: sStub.y }, { x: targetX, y: Math.round(b.y) }];
    }
    if (segIndex === 1) {
      if (isHoriz) {
        if (Math.abs(dy) < 4) return undefined;
        const en = sideNormal(targetSide);
        const eStub = { x: Math.round(b.x + en.x * 18), y: Math.round(b.y + en.y * 18) };
        const targetY = Math.round(corner.y + dy);
        return [{ x: Math.round(a.x), y: targetY }, { x: eStub.x, y: targetY }, eStub];
      }
      if (Math.abs(dx) < 4) return undefined;
      const en = sideNormal(targetSide);
      const eStub = { x: Math.round(b.x + en.x * 18), y: Math.round(b.y + en.y * 18) };
      const targetX = Math.round(corner.x + dx);
      return [{ x: targetX, y: Math.round(a.y) }, { x: targetX, y: eStub.y }, eStub];
    }
  }

  const next = initialPts.map((p) => ({ ...p }));
  if (isHoriz) {
    next[segIndex].y += dy;
    next[segIndex + 1].y += dy;
  } else {
    next[segIndex].x += dx;
    next[segIndex + 1].x += dx;
  }
  const inner = simplifyPoints(next).slice(1, -1);
  return inner.length > 0 ? inner : undefined;
}

// 自定义正交避障连线组件（设计器 + 前台预览/追踪共用）：
// - 消费 FlowRouteContext 的 A* 避障路径 + 底层交叉微断桥护边
// - 全形态正交拖线（2 点直线 / 3 点 L 形 / 4+ 点折线），双击抓手还原自动路由
// - 主题自适应胶囊标签 + 编辑态悬停无漂移 + 快捷插入（选中态隐藏防撞抓手）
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
  const {
    routes,
    dimmedEdges,
    canvasBgCss,
    hoverEdgeId,
    activeInsertEdgeId,
    dropTargetEdgeId,
    onWaypointsChange,
    onWaypointsDragStart,
    onEdgeEnter,
    onEdgeLeave,
    onOpenEdgeInsert,
  } = useContext(FlowRouteContext);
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
      borderRadius: 14,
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

  const isDropTarget = dropTargetEdgeId === id;
  const isInsertActive = activeInsertEdgeId === id;
  const showPlusBtn = Boolean(
    onOpenEdgeInsert &&
      !isDropTarget &&
      !selected &&
      (hoverEdgeId === id || isInsertActive),
  );

  // 全形态支持拖线：2 点直线、3 点 L 形、4+ 点折线均暴露可拖药丸抓手。
  const pts = route?.points ?? [];
  const canDragSegments = Boolean(selected && onWaypointsChange && route && pts.length >= 2);
  const draggableIndices: number[] = [];
  if (canDragSegments) {
    if (pts.length === 2) {
      draggableIndices.push(0);
    } else if (pts.length === 3) {
      draggableIndices.push(0, 1);
    } else {
      for (let i = 1; i <= pts.length - 3; i++) draggableIndices.push(i);
    }
  }

  function startSegmentDrag(
    segIndex: number,
    isHoriz: boolean,
    e: React.PointerEvent,
  ) {
    if (!onWaypointsChange || !route) return;
    e.stopPropagation();
    e.preventDefault();
    onWaypointsDragStart?.();

    const initialPts = route.points.map((p) => ({ ...p }));
    const startFlow = screenToFlowPosition({ x: e.clientX, y: e.clientY });

    const onMove = (ev: PointerEvent) => {
      const cur = screenToFlowPosition({ x: ev.clientX, y: ev.clientY });
      const waypoints = computeDraggedWaypoints(
        initialPts,
        segIndex,
        isHoriz,
        cur.x - startFlow.x,
        cur.y - startFlow.y,
        route.sourceSide,
        route.targetSide,
      );
      onWaypointsChange(id, waypoints);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const renderInsertButton = (compact: boolean) => (
    <button
      type="button"
      data-edge-insert-trigger="true"
      aria-label="在此连线插入节点"
      title={isInsertActive ? "收起插入菜单" : "在此处插入节点"}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onOpenEdgeInsert?.(id, e.clientX, e.clientY);
      }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-blue-600 text-white transition-transform dark:bg-blue-500",
        compact ? "size-4 hover:scale-105" : "size-5 shadow-md hover:scale-110",
        isInsertActive && "rotate-45 ring-2 ring-blue-500/35",
      )}
    >
      <Plus className={compact ? "size-3 stroke-[2.6]" : "size-3.5 stroke-[2.5]"} />
    </button>
  );

  const strokeColor = typeof style?.stroke === "string" ? style.stroke : undefined;
  const isError = strokeColor === EDGE_ERROR_LIGHT || strokeColor === EDGE_ERROR_DARK;
  const isWarning = strokeColor === EDGE_WARNING_LIGHT || strokeColor === EDGE_WARNING_DARK;
  const isDone = strokeColor === TRACK_DONE_LIGHT || strokeColor === TRACK_DONE_DARK;

  const pillToneClass =
    selected || isInsertActive
      ? "border-blue-500/55 bg-card text-blue-600 dark:border-blue-400/65 dark:text-blue-400"
      : isError
        ? "border-error/60 bg-card text-error"
        : isWarning
          ? "border-warning/60 bg-card text-warning"
          : isDone
            ? "border-emerald-500/45 bg-card text-emerald-600 dark:border-emerald-400/55 dark:text-emerald-400"
            : isDefault
              ? "border-purple-500/40 bg-card text-purple-600 dark:border-purple-400/50 dark:text-purple-300"
              : "border-border bg-card text-foreground";

  return (
    <>
      {/* 交叉微断桥护边：主线底层绘制画布同色宽线，正交交叉走线立体分明 */}
      {canvasBgCss && (
        <path
          d={edgePath}
          fill="none"
          stroke={canvasBgCss}
          strokeWidth={5.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none"
        />
      )}

      <BaseEdge
        id={id}
        path={edgePath}
        style={style}
        markerEnd={markerEnd}
        interactionWidth={interactionWidth}
      />

      {draggableIndices.map((segIndex) => {
        const a = pts[segIndex];
        const b = pts[segIndex + 1];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 20) return null;
        const isHoriz = Math.abs(a.y - b.y) < 1;
        let midX = (a.x + b.x) / 2;
        let midY = (a.y + b.y) / 2;
        // 避让标签胶囊与两端 edgeupdater（>= 26px）
        if (labelText && Math.hypot(midX - labelX, midY - labelY) < 28 && len >= 96) {
          const dir = isHoriz ? Math.sign(b.x - a.x) : Math.sign(b.y - a.y);
          const offset = Math.min(len / 2 - 26, 46);
          if (isHoriz) midX = midX - dir * offset;
          else midY = midY - dir * offset;
        }
        return (
          <g key={segIndex} className="nodrag nopan">
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="transparent"
              strokeWidth={16}
              className={isHoriz ? "cursor-ns-resize" : "cursor-ew-resize"}
              onPointerDown={(e) => startSegmentDrag(segIndex, isHoriz, e)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onWaypointsDragStart?.();
                onWaypointsChange?.(id, undefined);
              }}
            />
            <rect
              x={isHoriz ? midX - 8 : midX - 3}
              y={isHoriz ? midY - 3 : midY - 8}
              width={isHoriz ? 16 : 6}
              height={isHoriz ? 6 : 16}
              rx={3}
              className={cn(
                "fill-card stroke-[1.5]",
                isHoriz ? "cursor-ns-resize" : "cursor-ew-resize",
              )}
              style={{ stroke: strokeColor ?? "var(--brand)" }}
              onPointerDown={(e) => startSegmentDrag(segIndex, isHoriz, e)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onWaypointsDragStart?.();
                onWaypointsChange?.(id, undefined);
              }}
            />
          </g>
        );
      })}

      <EdgeLabelRenderer>
        {isDropTarget ? (
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            className="nodrag nopan pointer-events-none absolute left-0 top-0"
          >
            <span className="inline-flex items-center whitespace-nowrap rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-medium text-white shadow-md dark:bg-blue-500">
              松手插入此处
            </span>
          </div>
        ) : labelText && showPlusBtn ? (
          <div
            data-edge-insert-trigger="true"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            onPointerEnter={() => onEdgeEnter?.(id)}
            onPointerLeave={() => onEdgeLeave?.()}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className={cn(
              "nodrag nopan pointer-events-auto absolute left-0 top-0 z-10 inline-flex items-center gap-1 rounded-full border py-0.5 pl-2 pr-0.5 text-[11px] font-medium leading-none shadow-sm transition-colors",
              pillToneClass,
            )}
          >
            <span className="max-w-32 truncate">{labelText}</span>
            {renderInsertButton(true)}
          </div>
        ) : (
          <>
            {labelText && (
              <div
                style={{
                  transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                }}
                onPointerEnter={onOpenEdgeInsert ? () => onEdgeEnter?.(id) : undefined}
                onPointerLeave={onOpenEdgeInsert ? () => onEdgeLeave?.() : undefined}
                className={cn(
                  "nodrag nopan absolute left-0 top-0 transition-opacity duration-150",
                  onOpenEdgeInsert ? "pointer-events-auto" : "pointer-events-none",
                  isDimmed && "opacity-35",
                )}
              >
                <span
                  className={cn(
                    "inline-flex max-w-36 items-center truncate rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none shadow-2xs transition-colors",
                    pillToneClass,
                  )}
                >
                  {labelText}
                </span>
              </div>
            )}

            {/* 外层 div 仅负责 translate 定位，内层 button 承载 rotate/scale 动画，避免 Tailwind v4 独立变换属性导致漂移 */}
            {showPlusBtn && (
              <div
                data-edge-insert-trigger="true"
                style={{
                  transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                }}
                onPointerEnter={() => onEdgeEnter?.(id)}
                onPointerLeave={() => onEdgeLeave?.()}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                className="nodrag nopan pointer-events-auto absolute left-0 top-0 z-10"
              >
                {renderInsertButton(false)}
              </div>
            )}
          </>
        )}
      </EdgeLabelRenderer>
    </>
  );
}

// 模块级稳定引用（React Flow edgeTypes 契约，避免渲染期重建）。
export const processEdgeTypes: EdgeTypes = {
  process: ProcessEdgeComponent,
};

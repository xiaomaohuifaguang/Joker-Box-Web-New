import { MarkerType, type Edge } from "@xyflow/react";
import { type ProcessEdgeData, type ProcessFlowNode } from "./nodes";
import {
  buildNodeBox,
  getNodeDimensions,
  normalizePortSide,
  pickBestPorts,
  type PortSide,
} from "./routing";

// rawData（保存的结构）↔ React Flow nodes/edges 的纯函数转换 + 共享视觉规则。
// 设计器（编辑/查看）与前台流程预览/追踪（ProcessFlowCanvas）共用；
// 保存路径（stripNode/stripEdge/buildRawData）留在 ProcessDesigner.tsx。

// ===== 画布「接线图」信号色系统 =====
// 刻意不跟随各主题品牌色：选中/带电=工程蓝、已走过=绿、默认分支=紫，保证 11 套预设 × 明暗下语义恒定可预期；
// 画布背景、网格、标签胶囊、MiniMap 遮罩、Controls 边框则一律跟随主题 CSS token（见 FlowChrome / ProcessEdge / flow.css）。
export const EDGE_BASE_LIGHT = "#8b95a5";
export const EDGE_BASE_DARK = "#6b7280";
export const EDGE_ACTIVE_LIGHT = "#2563eb";
export const EDGE_ACTIVE_DARK = "#60a5fa";
export const EDGE_DEFAULT_LIGHT = "#9333ea";
export const EDGE_DEFAULT_DARK = "#c084fc";
export const TRACK_DONE_LIGHT = "#16a34a";
export const TRACK_DONE_DARK = "#4ade80";
// 预校验·错误/警告连线专用红/琥珀（SVG marker 需要具体 hex）。
export const EDGE_ERROR_LIGHT = "#dc2626";
export const EDGE_ERROR_DARK = "#f87171";
export const EDGE_WARNING_LIGHT = "#d97706";
export const EDGE_WARNING_DARK = "#fbbf24";

export function edgeColors(isDark: boolean) {
  return {
    base: isDark ? EDGE_BASE_DARK : EDGE_BASE_LIGHT,
    active: isDark ? EDGE_ACTIVE_DARK : EDGE_ACTIVE_LIGHT,
    default: isDark ? EDGE_DEFAULT_DARK : EDGE_DEFAULT_LIGHT,
    done: isDark ? TRACK_DONE_DARK : TRACK_DONE_LIGHT,
    error: isDark ? EDGE_ERROR_DARK : EDGE_ERROR_LIGHT,
    warning: isDark ? EDGE_WARNING_DARK : EDGE_WARNING_LIGHT,
  };
}

// 工作台画布微沉底色唯一真源（画布底板与连线交叉微断桥护边共用，11 套预设 × 明暗自动适配）。
export function canvasBackdropColor(isDark: boolean): string {
  return isDark
    ? "color-mix(in oklab, var(--background) 85%, black)"
    : "color-mix(in oklab, var(--background) 92%, var(--foreground) 4%)";
}

export const DEFAULT_EDGE_OPTIONS = { interactionWidth: 24 };

export function createEdge(source: string, target: string, base?: Partial<Edge>): Edge {
  return {
    // edge id 须符合 NCName（BPMN id 是 xsd:ID）：字母/下划线开头，不含 > 等标记字符。
    id: `e_${source}_${target}`,
    source,
    target,
    // 统一走自定义避障正交边（ProcessEdge）；type 是渲染细节，保存 stripEdge 剥离，加载由此补回。
    type: "process",
    ...base,
  } as Edge;
}

/** 节点尺寸（布局/对齐/只读画布 initialSize 唯一权威，与 nodes.tsx 固定 CSS 尺寸一致）。 */
export function nodeSizeFor(n: ProcessFlowNode): { w: number; h: number } {
  return getNodeDimensions(n);
}

/** 计算一条边在给定节点布局下应使用的起止端口（尊重 portLocked 手动选口）。 */
export function resolveEdgePorts(
  edge: Edge,
  nodeById: ReadonlyMap<string, ProcessFlowNode>,
): { sourceHandle?: PortSide; targetHandle?: PortSide } {
  const src = nodeById.get(edge.source);
  const tgt = nodeById.get(edge.target);
  if (!src || !tgt) {
    return {
      sourceHandle: normalizePortSide(edge.sourceHandle) ?? undefined,
      targetHandle: normalizePortSide(edge.targetHandle) ?? undefined,
    };
  }
  const data = (edge.data ?? {}) as ProcessEdgeData;
  const auto = pickBestPorts(buildNodeBox(src), buildNodeBox(tgt));
  const curSrc = normalizePortSide(edge.sourceHandle);
  const curTgt = normalizePortSide(edge.targetHandle);
  return {
    sourceHandle: data.portLocked && curSrc ? curSrc : auto.sourceSide,
    targetHandle: data.portLocked && curTgt ? curTgt : auto.targetSide,
  };
}

/** 设计器与前台预览/追踪共用的连线视觉状态计算（消除两处重复样式逻辑）。 */
export type EdgeVisualState =
  | "hover-insert"
  | "selected"
  | "error"
  | "warning"
  | "done"
  | "default"
  | "base";

export function applyEdgeVisual(
  e: Edge,
  state: EdgeVisualState,
  colors: ReturnType<typeof edgeColors>,
  extraClassName?: string,
): Edge {
  const isDefault = e.data?.isDefault === true;

  if (state === "hover-insert") {
    return {
      ...e,
      className: ["flow-edge-animated", extraClassName].filter(Boolean).join(" ") || undefined,
      animated: true,
      style: { stroke: colors.active, strokeWidth: 2.5 },
      markerEnd: { type: MarkerType.ArrowClosed, width: 13, height: 13, color: colors.active },
    };
  }

  if (state === "selected") {
    return {
      ...e,
      className: extraClassName,
      style: {
        stroke: colors.active,
        strokeWidth: 2.4,
        ...(isDefault ? { strokeDasharray: "7 4" } : {}),
      },
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: colors.active },
    };
  }

  if (state === "error") {
    return {
      ...e,
      className: extraClassName,
      label: e.label ?? (isDefault ? "默认" : undefined),
      style: {
        stroke: colors.error,
        strokeWidth: 2.2,
        ...(isDefault ? { strokeDasharray: "7 4" } : {}),
      },
      markerEnd: { type: MarkerType.ArrowClosed, width: 13, height: 13, color: colors.error },
    };
  }

  if (state === "warning") {
    return {
      ...e,
      className: extraClassName,
      label: e.label ?? (isDefault ? "默认" : undefined),
      style: {
        stroke: colors.warning,
        strokeWidth: 2,
        ...(isDefault ? { strokeDasharray: "7 4" } : {}),
      },
      markerEnd: { type: MarkerType.ArrowClosed, width: 13, height: 13, color: colors.warning },
    };
  }

  if (state === "done") {
    return {
      ...e,
      className: extraClassName,
      label: e.label ?? (isDefault ? "默认" : undefined),
      style: {
        stroke: colors.done,
        strokeWidth: 2.2,
        ...(isDefault ? { strokeDasharray: "7 4" } : {}),
      },
      markerEnd: { type: MarkerType.ArrowClosed, width: 13, height: 13, color: colors.done },
    };
  }

  if (state === "default") {
    return {
      ...e,
      className: extraClassName,
      label: e.label ?? "默认",
      style: { stroke: colors.default, strokeWidth: 1.9, strokeDasharray: "7 4" },
      markerEnd: { type: MarkerType.ArrowClosed, width: 13, height: 13, color: colors.default },
    };
  }

  return {
    ...e,
    className: extraClassName,
    style: { stroke: colors.base, strokeWidth: 1.75 },
    markerEnd: { type: MarkerType.ArrowClosed, width: 13, height: 13, color: colors.base },
  };
}

// rawData（保存的结构）→ React Flow nodes/edges。nodes 直接还原；edges 由 createEdge 补回渲染类型并归一化旧端口。
export function nodesFromRaw(raw: unknown): ProcessFlowNode[] {
  const list = (raw as { nodes?: unknown[] } | undefined)?.nodes;
  return Array.isArray(list) ? (list as ProcessFlowNode[]) : [];
}

export function edgesFromRaw(raw: unknown, nodes: ProcessFlowNode[]): Edge[] {
  const list = (raw as {
    edges?: Array<{
      id?: string;
      source: string;
      target: string;
      sourceHandle?: string;
      targetHandle?: string;
      label?: unknown;
      data?: unknown;
    }>;
  } | undefined)?.edges;
  if (!Array.isArray(list)) return [];

  const byId = new Map(nodes.map((n) => [n.id, n]));
  return list.map((e) => {
    const data = e.data as ProcessEdgeData | undefined;
    const label = e.label ?? data?.label;
    const src = byId.get(e.source);
    const tgt = byId.get(e.target);

    // 归一化旧数据端口（out-top/out-bottom → top/bottom；缺省时按当前方位智能补算）。
    const normSrc = normalizePortSide(e.sourceHandle);
    const normTgt = normalizePortSide(e.targetHandle);
    const auto = src && tgt ? pickBestPorts(buildNodeBox(src), buildNodeBox(tgt)) : null;
    const sourceHandle = normSrc ?? auto?.sourceSide;
    const targetHandle = normTgt ?? auto?.targetSide;

    return createEdge(e.source, e.target, {
      ...(e.id ? { id: e.id } : {}),
      ...(sourceHandle ? { sourceHandle } : {}),
      ...(targetHandle ? { targetHandle } : {}),
      ...(label != null ? { label: label as Edge["label"] } : {}),
      ...(data != null ? { data } : {}),
    });
  });
}

"use client";

import { useStore, type NodeChange } from "@xyflow/react";
import { nodeSizeFor } from "./flow-utils";
import type { ProcessFlowNode } from "./nodes";

export interface HelperGuideLines {
  /** 竖向对齐线（对齐 x 坐标，画布坐标系） */
  vertical?: number;
  /** 横向对齐线（对齐 y 坐标，画布坐标系） */
  horizontal?: number;
}

const SNAP_DISTANCE = 6;

// 单节点拖动时自动对齐其它节点的中心 X/Y（优先中心对齐，其次外缘对齐），
// 返回对齐后的 changes 与当前应绘制的辅助线。从源头消除 3~8px 微错位导致的折线小台阶。
export function applyHelperSnap(
  changes: NodeChange<ProcessFlowNode>[],
  nodes: ProcessFlowNode[],
): { changes: NodeChange<ProcessFlowNode>[]; lines: HelperGuideLines } {
  const dragging = changes.filter(
    (c): c is Extract<NodeChange<ProcessFlowNode>, { type: "position" }> =>
      c.type === "position" && c.dragging === true && c.position != null,
  );
  // 仅单节点拖动时开启磁吸与辅助线，多选批量拖动保持原相对位置。
  if (dragging.length !== 1) return { changes, lines: {} };

  const move = dragging[0];
  const active = nodes.find((n) => n.id === move.id);
  if (!active || !move.position) return { changes, lines: {} };

  const activeSize = nodeSizeFor(active);
  const pos = move.position;
  const aCx = pos.x + activeSize.w / 2;
  const aCy = pos.y + activeSize.h / 2;
  const aRight = pos.x + activeSize.w;
  const aBottom = pos.y + activeSize.h;

  let bestDx = SNAP_DISTANCE + 1;
  let snapX: number | undefined;
  let vertical: number | undefined;

  let bestDy = SNAP_DISTANCE + 1;
  let snapY: number | undefined;
  let horizontal: number | undefined;

  for (const other of nodes) {
    if (other.id === active.id) continue;
    const os = nodeSizeFor(other);
    const oCx = other.position.x + os.w / 2;
    const oCy = other.position.y + os.h / 2;
    const oRight = other.position.x + os.w;
    const oBottom = other.position.y + os.h;

    // 优先中心对齐（差值略加权 -0.5），再看左右/上下边缘对齐。
    const xCandidates: Array<[number, number, number, number]> = [
      [Math.abs(aCx - oCx) - 0.5, oCx - activeSize.w / 2, oCx, Math.abs(aCx - oCx)],
      [Math.abs(pos.x - other.position.x), other.position.x, other.position.x, Math.abs(pos.x - other.position.x)],
      [Math.abs(aRight - oRight), oRight - activeSize.w, oRight, Math.abs(aRight - oRight)],
    ];
    for (const [score, targetX, lineX, rawDist] of xCandidates) {
      if (rawDist <= SNAP_DISTANCE && score < bestDx) {
        bestDx = score;
        snapX = targetX;
        vertical = lineX;
      }
    }

    const yCandidates: Array<[number, number, number, number]> = [
      [Math.abs(aCy - oCy) - 0.5, oCy - activeSize.h / 2, oCy, Math.abs(aCy - oCy)],
      [Math.abs(pos.y - other.position.y), other.position.y, other.position.y, Math.abs(pos.y - other.position.y)],
      [Math.abs(aBottom - oBottom), oBottom - activeSize.h, oBottom, Math.abs(aBottom - oBottom)],
    ];
    for (const [score, targetY, lineY, rawDist] of yCandidates) {
      if (rawDist <= SNAP_DISTANCE && score < bestDy) {
        bestDy = score;
        snapY = targetY;
        horizontal = lineY;
      }
    }
  }

  if (snapX === undefined && snapY === undefined) {
    return { changes, lines: {} };
  }

  const nextChanges = changes.map((c) => {
    if (c !== move || !c.position) return c;
    return {
      ...c,
      position: {
        x: snapX ?? c.position.x,
        y: snapY ?? c.position.y,
      },
    };
  });

  return { changes: nextChanges, lines: { vertical, horizontal } };
}

// 画布辅助对齐线覆盖层（工程蓝细虚线，随 viewport 平移缩放换算到屏幕坐标）。
export function HelperLines({ lines }: { lines: HelperGuideLines }) {
  const [tx, ty, zoom] = useStore((s) => s.transform);
  if (lines.vertical === undefined && lines.horizontal === undefined) return null;

  const vx = lines.vertical !== undefined ? lines.vertical * zoom + tx : undefined;
  const hy = lines.horizontal !== undefined ? lines.horizontal * zoom + ty : undefined;

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
    >
      {vx !== undefined && (
        <line
          x1={vx}
          y1={0}
          x2={vx}
          y2="100%"
          stroke="var(--brand)"
          strokeWidth={1}
          strokeDasharray="4 4"
          opacity={0.75}
        />
      )}
      {hy !== undefined && (
        <line
          x1={0}
          y1={hy}
          x2="100%"
          y2={hy}
          stroke="var(--brand)"
          strokeWidth={1}
          strokeDasharray="4 4"
          opacity={0.75}
        />
      )}
    </svg>
  );
}

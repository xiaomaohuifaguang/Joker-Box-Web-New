"use client";

import {
  getSmoothStepPath,
  Position,
  type ConnectionLineComponentProps,
} from "@xyflow/react";
import { useIsDark } from "@/hooks/useIsDark";
import { edgeColors } from "./flow-utils";

// 所见即所得的正交拉线预览：拖线期间实时展示正交折线 + 实心箭头，
// 与松手后的正交连线形态一致；悬停非法目标时切换错误色虚线提示。
function guessTargetPosition(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  fromPosition: Position,
): Position {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? Position.Left : Position.Right;
  }
  if (Math.abs(dy) > 16) {
    return dy >= 0 ? Position.Top : Position.Bottom;
  }
  switch (fromPosition) {
    case Position.Left:
      return Position.Right;
    case Position.Top:
      return Position.Bottom;
    case Position.Bottom:
      return Position.Top;
    default:
      return Position.Left;
  }
}

export function ProcessConnectionLine({
  fromX,
  fromY,
  fromPosition,
  toX,
  toY,
  toPosition,
  connectionStatus,
}: ConnectionLineComponentProps) {
  const isDark = useIsDark();
  const colors = edgeColors(isDark);
  const invalid = connectionStatus === "invalid";
  const stroke = invalid ? "var(--error)" : colors.active;

  const targetPos =
    connectionStatus != null
      ? toPosition
      : guessTargetPosition(fromX, fromY, toX, toY, fromPosition);

  const [path] = getSmoothStepPath({
    sourceX: fromX,
    sourceY: fromY,
    sourcePosition: fromPosition,
    targetX: toX,
    targetY: toY,
    targetPosition: targetPos,
    borderRadius: 8,
    offset: 18,
  });

  // 按落点进入方向算箭头旋转角度，避免依赖全局 marker id 冲突。
  const arrowAngle =
    targetPos === Position.Left
      ? 0
      : targetPos === Position.Right
        ? 180
        : targetPos === Position.Top
          ? 90
          : -90;

  return (
    <g className="pointer-events-none">
      <path
        d={path}
        fill="none"
        stroke={stroke}
        strokeWidth={2}
        strokeDasharray={invalid ? "5 4" : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        points="-8,-4 0,0 -8,4"
        fill={stroke}
        transform={`translate(${toX}, ${toY}) rotate(${arrowAngle})`}
      />
    </g>
  );
}

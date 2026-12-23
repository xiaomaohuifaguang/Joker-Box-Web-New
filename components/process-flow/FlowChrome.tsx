"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  type Node,
} from "@xyflow/react";

// 设计器与前台预览/追踪共用的画布背景网格 + 缩放控件 + 缩略图。
// 颜色全部基于主题 token（color-mix + var(--*)），11 套预设 × 明暗自动适配，无需硬编码色值。
export function FlowCanvasChrome({
  minimapNodeColor,
}: {
  /** 可选自定义缩略图节点色（如前台追踪按 current/active/done 涂色） */
  minimapNodeColor?: (node: Node) => string;
}) {
  return (
    <>
      <Background
        id="flow-dots"
        variant={BackgroundVariant.Dots}
        gap={24}
        size={1}
        color="color-mix(in oklab, var(--muted-foreground) 34%, transparent)"
      />
      <Background
        id="flow-grid"
        variant={BackgroundVariant.Lines}
        gap={120}
        size={1}
        color="color-mix(in oklab, var(--border) 58%, transparent)"
      />
      <Controls position="bottom-left" />
      <MiniMap
        pannable
        zoomable
        bgColor="var(--surface)"
        maskColor="color-mix(in oklab, var(--background) 72%, transparent)"
        maskStrokeColor="var(--border)"
        maskStrokeWidth={1}
        nodeColor={
          minimapNodeColor ??
          (() => "color-mix(in oklab, var(--muted-foreground) 55%, var(--border))")
        }
      />
    </>
  );
}

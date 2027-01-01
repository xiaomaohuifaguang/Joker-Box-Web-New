"use client";

import { useState } from "react";
import {
  Background,
  BackgroundVariant,
  MiniMap,
  Panel,
  useReactFlow,
  useViewport,
  type Node,
} from "@xyflow/react";
import { Grid3X3, Map as MapIcon, Maximize2, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { APPLY_NODE, PROCESS_NODE_REGISTRY, type ProcessNodeKind } from "./nodes";

// 默认 MiniMap 节点类型语义着色（单一真源直接读 REGISTRY / APPLY_NODE）。
function defaultMinimapNodeColor(n: Node): string {
  if (n.id === APPLY_NODE.nodeId) return APPLY_NODE.minimapColor;
  return PROCESS_NODE_REGISTRY[n.type as ProcessNodeKind]?.minimapColor ?? "#0ea5e9";
}

// 设计器与前台预览/追踪共用的画布背景点阵 + 磨砂水平微胶囊控件条 + 语义着色缩略图。
// 颜色全部基于主题 token（color-mix + var(--*)），11 套预设 × 明暗自动适配。
export function FlowCanvasChrome({
  minimapNodeColor,
}: {
  /** 可选自定义缩略图节点色（如前台追踪按 current/active/done 涂色） */
  minimapNodeColor?: (node: Node) => string;
}) {
  const { zoomIn, zoomOut, zoomTo, fitView } = useReactFlow();
  const { zoom } = useViewport();
  const [gridOn, setGridOn] = useState(true);
  const [minimapOn, setMinimapOn] = useState(true);

  return (
    <>
      {gridOn && (
        <Background
          id="flow-dots"
          variant={BackgroundVariant.Dots}
          gap={26}
          size={1}
          color="color-mix(in oklab, var(--muted-foreground) 22%, transparent)"
        />
      )}

      {/* 磨砂水平微胶囊缩放控件条（与顶栏 Dock 同源） */}
      <Panel position="bottom-left" className="flow-controls-panel !m-3">
        <div className="flex h-9 items-center gap-0.5 rounded-xl border border-border/85 bg-surface/94 px-1 shadow-md backdrop-blur-md">
          <button
            type="button"
            onClick={() => zoomOut({ duration: 180 })}
            title="缩小"
            aria-label="缩小"
            className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Minus className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomTo(1, { duration: 180 })}
            title="点击恢复 100%"
            className="inline-flex h-7 min-w-[46px] items-center justify-center rounded-lg px-1.5 font-mono text-xs tabular-nums text-foreground transition-colors hover:bg-muted"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => zoomIn({ duration: 180 })}
            title="放大"
            aria-label="放大"
            className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
          <span className="mx-0.5 h-4 w-px bg-border/80" aria-hidden />
          <button
            type="button"
            onClick={() => fitView({ padding: 0.18, duration: 240 })}
            title="适应画布"
            aria-label="适应画布"
            className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Maximize2 className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMinimapOn((v) => !v)}
            title={minimapOn ? "隐藏缩略图" : "显示缩略图"}
            aria-label="切换缩略图"
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-lg transition-colors",
              minimapOn
                ? "bg-brand/15 text-brand"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <MapIcon className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setGridOn((v) => !v)}
            title={gridOn ? "隐藏点阵网格" : "显示点阵网格"}
            aria-label="切换网格"
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-lg transition-colors",
              gridOn
                ? "bg-brand/15 text-brand"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Grid3X3 className="size-3.5" />
          </button>
        </div>
      </Panel>

      {minimapOn && (
        <MiniMap
          pannable
          zoomable
          bgColor="var(--surface)"
          maskColor="color-mix(in oklab, var(--background) 70%, transparent)"
          maskStrokeColor="var(--border)"
          maskStrokeWidth={1}
          nodeColor={minimapNodeColor ?? defaultMinimapNodeColor}
          className="!rounded-xl !border-border/85 !shadow-md"
        />
      )}
    </>
  );
}

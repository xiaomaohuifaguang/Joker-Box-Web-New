import type { Edge } from "@xyflow/react";
import type { ProcessFlowNode } from "./nodes";
import { buildNodeBox } from "./routing";

// 流程画布「自动整理」布局引擎（基于 elkjs layered 正交分层算法）：
// - 动态 import elkjs/lib/elk.bundled.js，仅点击「自动整理」时加载，不进首屏 bundle
// - 计入事件/网关下方 NodeLabel 额外高度，避免层间标签与连线碰撞
// - 对齐补偿：按视觉图形中心对齐而非带标签外框中心，消除不同形状高度差带来的微台阶
// - 后处理微调：相邻直连正向节点中心 Y 差 <= 10px 时吸附到同水平线，保证主干道笔直

const ELK_LAYOUT_OPTIONS: Record<string, string> = {
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  "elk.edgeRouting": "ORTHOGONAL",
  "elk.layered.nodePlacement.strategy": "BRANDES_KOEPF",
  "elk.layered.nodePlacement.bk.fixedAlignment": "BALANCED",
  "elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
  "elk.layered.cycleBreaking.strategy": "GREEDY",
  "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
  "elk.spacing.nodeNode": "64",
  "elk.layered.spacing.nodeNodeBetweenLayers": "120",
  "elk.layered.spacing.edgeNodeBetweenLayers": "36",
  "elk.layered.spacing.edgeEdgeBetweenLayers": "22",
  "elk.spacing.edgeNode": "32",
  "elk.padding": "[top=24,left=24,bottom=24,right=24]",
};

type ElkInstance = InstanceType<typeof import("elkjs/lib/elk.bundled.js").default>;
let elkPromise: Promise<ElkInstance> | null = null;

async function getElk(): Promise<ElkInstance> {
  if (!elkPromise) {
    elkPromise = import("elkjs/lib/elk.bundled.js").then((mod) => new mod.default());
  }
  return elkPromise;
}

export async function layoutProcessGraph(
  nodes: ProcessFlowNode[],
  edges: Edge[],
): Promise<ProcessFlowNode[]> {
  if (nodes.length === 0) return nodes;

  const elk = await getElk();
  const boxById = new Map(nodes.map((n) => [n.id, buildNodeBox(n)]));

  const graph = {
    id: "process-root",
    layoutOptions: ELK_LAYOUT_OPTIONS,
    children: nodes.map((n) => {
      const box = boxById.get(n.id)!;
      return {
        id: n.id,
        width: box.w,
        height: box.h + box.labelExtraBottom,
      };
    }),
    edges: edges
      .filter((e) => boxById.has(e.source) && boxById.has(e.target))
      .map((e) => ({
        id: e.id,
        sources: [e.source],
        targets: [e.target],
      })),
  };

  const laid = await elk.layout(graph);
  const posById = new Map<string, { x: number; y: number }>();

  for (const child of laid.children ?? []) {
    const box = boxById.get(child.id);
    if (!box || child.x == null || child.y == null) continue;
    // ELK 按 (h + labelExtraBottom) 居中排布；回写 React Flow position 时向下补 labelExtraBottom/2，
    // 使所有形状（事件 40/44、任务 32、网关 56）的图形中心精确落在同一水平轴上。
    posById.set(child.id, {
      x: Math.round(child.x),
      y: Math.round(child.y + box.labelExtraBottom / 2),
    });
  }

  // 后处理主干道中心对齐：按从左到右顺序，把前驱节点与其最接近水平的正向后继对齐到同一中心 Y
  // （检查同列无碰撞，既拉直 开始→任务→网关→结束 主链路，又绝不造成分支节点重叠）。
  const next = nodes.map((n) => {
    const p = posById.get(n.id);
    return p ? { ...n, position: { ...p } } : n;
  });

  const orderedIds = [...next]
    .sort((a, b) => a.position.x - b.position.x)
    .map((n) => n.id);
  const byId = new Map(next.map((n) => [n.id, n]));

  const overlapsAny = (targetId: string, candY: number) => {
    const t = byId.get(targetId)!;
    const tb = boxById.get(targetId)!;
    const tTop = candY - 12;
    const tBot = candY + tb.h + tb.labelExtraBottom + 12;
    for (const o of next) {
      if (o.id === targetId) continue;
      const ob = boxById.get(o.id)!;
      const horizOverlap =
        t.position.x < o.position.x + ob.w + 16 && t.position.x + tb.w + 16 > o.position.x;
      if (!horizOverlap) continue;
      const oTop = o.position.y - 12;
      const oBot = o.position.y + ob.h + ob.labelExtraBottom + 12;
      if (tTop < oBot && tBot > oTop) return true;
    }
    return false;
  };

  for (const id of orderedIds) {
    const src = byId.get(id);
    if (!src) continue;
    const sBox = boxById.get(id)!;
    const sCy = src.position.y + sBox.h / 2;

    const forwardTargets = edges
      .filter((e) => e.source === id)
      .map((e) => byId.get(e.target))
      .filter((t): t is ProcessFlowNode => t != null && t.position.x > src.position.x);
    if (forwardTargets.length === 0) continue;

    // 选中心 Y 最接近前驱的正向后继（单出边直接对齐，多出边网关则拉直主直行分支）。
    let bestTgt: ProcessFlowNode | null = null;
    let bestDiff = 28;
    for (const tgt of forwardTargets) {
      const tBox = boxById.get(tgt.id)!;
      const diff = Math.abs(tgt.position.y + tBox.h / 2 - sCy);
      if (diff > 0 && diff <= bestDiff) {
        bestDiff = diff;
        bestTgt = tgt;
      }
    }
    if (!bestTgt) continue;

    const tBox = boxById.get(bestTgt.id)!;
    const candY = Math.round(sCy - tBox.h / 2);
    if (!overlapsAny(bestTgt.id, candY)) {
      bestTgt.position = { ...bestTgt.position, y: candY };
    }
  }

  return next;
}

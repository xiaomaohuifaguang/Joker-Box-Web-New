import type { Edge } from "@xyflow/react";
import {
  PROCESS_NODE_REGISTRY,
  type NodeShape,
  type ProcessEdgeData,
  type ProcessFlowNode,
  type ProcessNodeKind,
} from "./nodes";

// 流程图正交避障布线引擎（纯 TS，无 React/DOM 依赖；设计器与前台预览/追踪共用）：
//   1. 四向动态选口（考虑 dx/dy，回边自动外绕而非穿体；支持手动锁定 portLocked）
//   2. 同侧多边分槽（按对端坐标排序均匀错开，避免箭头与线头重叠）
//   3. 稀疏正交网格（Hanan Grid）+ A* 避障寻路（节点+下方标签包围盒避让、拐点惩罚、平行分轨、交叉惩罚）
//   4. 微错位拉直（<=6px 消小台阶）+ 手动折点（waypoints）兼容 + 最长水平段标签落位

export type PortSide = "top" | "right" | "bottom" | "left";

export interface Point {
  x: number;
  y: number;
}

export interface NodeBox {
  id: string;
  kind: ProcessNodeKind;
  shape: NodeShape;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  /** 事件/网关图形下方外挂 NodeLabel 的额外占位高度，避免连线穿过文字 */
  labelExtraBottom: number;
}

export interface RoutedEdge {
  /** 简化后的正交折线顶点（含起终点） */
  points: Point[];
  /** 带圆角的 SVG path d 字符串 */
  path: string;
  /** 标签最优锚点（最长直线段中点，水平优先） */
  labelX: number;
  labelY: number;
  /** 实际使用的起止端口朝向 */
  sourceSide: PortSide;
  targetSide: PortSide;
  /** 是否使用了用户手动拖出来的折点 */
  isManual: boolean;
}

const NODE_PAD = 16;
const STUB_LEN = 18;
const OUTER_MARGIN = 36;
const SNAP_EPS = 6;
const CORNER_RADIUS = 14;

const BEND_COST = 90;
const OVERLAP_COST = 360;
const CROSS_COST = 55;
const OBSTACLE_COST = 100_000;

/** 兼容旧数据的锚点 ID 映射（旧版网关 out-top/out-bottom → top/bottom）。 */
export function normalizePortSide(handleId?: string | null): PortSide | null {
  if (!handleId) return null;
  if (handleId === "out-top" || handleId === "top") return "top";
  if (handleId === "out-bottom" || handleId === "bottom") return "bottom";
  if (handleId === "left" || handleId === "right") return handleId;
  return null;
}

/** 节点实测/默认外框尺寸（与 nodes.tsx 固定尺寸保持严格一致）。 */
export function getNodeDimensions(n: ProcessFlowNode): { w: number; h: number } {
  const kind = (n.type as ProcessNodeKind) ?? "serviceTask";
  const shape = PROCESS_NODE_REGISTRY[kind]?.shape ?? "task";
  const fallback =
    shape === "task"
      ? { w: 204, h: 70 }
      : shape === "gateway"
        ? { w: 60, h: 60 }
        : kind === "endEvent"
          ? { w: 48, h: 48 }
          : { w: 44, h: 44 };
  return {
    w: n.measured?.width ?? fallback.w,
    h: n.measured?.height ?? fallback.h,
  };
}

export function buildNodeBox(n: ProcessFlowNode): NodeBox {
  const kind = (n.type as ProcessNodeKind) ?? "serviceTask";
  const shape = PROCESS_NODE_REGISTRY[kind]?.shape ?? "task";
  const { w, h } = getNodeDimensions(n);
  return {
    id: n.id,
    kind,
    shape,
    x: n.position.x,
    y: n.position.y,
    w,
    h,
    cx: n.position.x + w / 2,
    cy: n.position.y + h / 2,
    labelExtraBottom: shape === "task" ? 0 : 22,
  };
}

/** 根据源/目标节点相对方位，智能选择最优起止端口方向（覆盖正向、纵向、回流场景）。 */
export function pickBestPorts(
  src: NodeBox,
  tgt: NodeBox,
): { sourceSide: PortSide; targetSide: PortSide } {
  const dx = tgt.cx - src.cx;
  const dy = tgt.cy - src.cy;
  const horizGap = Math.abs(dx) - (src.w + tgt.w) / 2;

  // 1. 正向（目标在源右侧）
  if (dx > 0 && horizGap >= -8) {
    // 网关上下扇出：纵向明显偏离时改走上/下尖角，避免多分支挤在右尖角。
    if (src.shape === "gateway") {
      if (dy < -36) return { sourceSide: "top", targetSide: "left" };
      if (dy > 36) return { sourceSide: "bottom", targetSide: "left" };
      return { sourceSide: "right", targetSide: "left" };
    }
    // 水平几乎重叠、纵向落差很大 → 竖向直连更短更自然。
    if (horizGap < 20 && Math.abs(dy) > (src.h + tgt.h) / 2 + 28) {
      return dy > 0
        ? { sourceSide: "bottom", targetSide: "top" }
        : { sourceSide: "top", targetSide: "bottom" };
    }
    return { sourceSide: "right", targetSide: "left" };
  }

  // 2. 纵向排列（水平投影高度重叠）
  if (horizGap < -8 && Math.abs(dy) >= (src.h + tgt.h) / 2 + 8) {
    return dy > 0
      ? { sourceSide: "bottom", targetSide: "top" }
      : { sourceSide: "top", targetSide: "bottom" };
  }

  // 3. 回边 / 驳回环（目标在源左侧）
  // 源在目标明显上方 → 走顶部外绕（top → top），避开下方主干道与左侧入边；
  // 源在目标明显下方或同排 → 走底部外绕（bottom → bottom），避免从右口出发再穿体回折。
  if (dy > 28) {
    return { sourceSide: "top", targetSide: "top" };
  }
  return { sourceSide: "bottom", targetSide: "bottom" };
}

export function sideNormal(side: PortSide): Point {
  switch (side) {
    case "right":
      return { x: 1, y: 0 };
    case "left":
      return { x: -1, y: 0 };
    case "bottom":
      return { x: 0, y: 1 };
    case "top":
      return { x: 0, y: -1 };
  }
}

function portPointOnBox(box: NodeBox, side: PortSide, offset: number): Point {
  switch (side) {
    case "right":
      return { x: box.x + box.w, y: box.cy + offset };
    case "left":
      return { x: box.x, y: box.cy + offset };
    case "bottom":
      return { x: box.cx + offset, y: box.y + box.h };
    case "top":
      return { x: box.cx + offset, y: box.y };
  }
}

/** 计算节点某条边上多条连接的分槽偏移量（任务矩形可沿边均匀分散，菱形/圆保持贴近顶点）。 */
function computeSideOffsets(
  box: NodeBox,
  side: PortSide,
  count: number,
): number[] {
  if (count <= 1) return [0];
  // 菱形尖角/小圆不适合大范围平移附着点，只做极小错位；任务矩形按边长均匀分槽。
  const maxSpan =
    box.shape === "task"
      ? side === "left" || side === "right"
        ? Math.min(10, (count - 1) * 5)
        : Math.min(44, (count - 1) * 14)
      : Math.min(6, (count - 1) * 3);
  const step = count > 1 ? (maxSpan * 2) / (count - 1) : 0;
  return Array.from({ length: count }, (_, i) => -maxSpan + i * step);
}

interface HSeg {
  y: number;
  x1: number;
  x2: number;
}
interface VSeg {
  x: number;
  y1: number;
  y2: number;
}

interface ObstacleRect {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function segmentHitsObstacle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: ObstacleRect[],
): boolean {
  if (Math.abs(y1 - y2) < 0.5) {
    const lo = Math.min(x1, x2);
    const hi = Math.max(x1, x2);
    for (const o of obstacles) {
      if (y1 > o.top && y1 < o.bottom && hi > o.left && lo < o.right) {
        return true;
      }
    }
    return false;
  }
  const lo = Math.min(y1, y2);
  const hi = Math.max(y1, y2);
  for (const o of obstacles) {
    if (x1 > o.left && x1 < o.right && hi > o.top && lo < o.bottom) {
      return true;
    }
  }
  return false;
}

function segmentOverlapAndCrossCost(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  hSegs: HSeg[],
  vSegs: VSeg[],
): number {
  let cost = 0;
  if (Math.abs(y1 - y2) < 0.5) {
    const lo = Math.min(x1, x2);
    const hi = Math.max(x1, x2);
    for (const h of hSegs) {
      if (Math.abs(h.y - y1) < 6 && Math.min(hi, h.x2) - Math.max(lo, h.x1) > 4) {
        cost += OVERLAP_COST;
      }
    }
    for (const v of vSegs) {
      if (v.x > lo + 2 && v.x < hi - 2 && y1 > v.y1 + 2 && y1 < v.y2 - 2) {
        cost += CROSS_COST;
      }
    }
  } else {
    const lo = Math.min(y1, y2);
    const hi = Math.max(y1, y2);
    for (const v of vSegs) {
      if (Math.abs(v.x - x1) < 6 && Math.min(hi, v.y2) - Math.max(lo, v.y1) > 4) {
        cost += OVERLAP_COST;
      }
    }
    for (const h of hSegs) {
      if (h.y > lo + 2 && h.y < hi - 2 && x1 > h.x1 + 2 && x1 < h.x2 - 2) {
        cost += CROSS_COST;
      }
    }
  }
  return cost;
}

/** 轻量二叉最小堆（给 A* 用，避免 Array.sort 开销）。 */
class MinHeap {
  private data: Array<{ key: number; f: number }> = [];
  get size() {
    return this.data.length;
  }
  push(key: number, f: number) {
    const d = this.data;
    d.push({ key, f });
    let i = d.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (d[p].f <= d[i].f) break;
      [d[p], d[i]] = [d[i], d[p]];
      i = p;
    }
  }
  pop(): number {
    const d = this.data;
    const top = d[0].key;
    const last = d.pop()!;
    if (d.length > 0) {
      d[0] = last;
      let i = 0;
      const n = d.length;
      while (true) {
        let smallest = i;
        const l = i * 2 + 1;
        const r = l + 1;
        if (l < n && d[l].f < d[smallest].f) smallest = l;
        if (r < n && d[r].f < d[smallest].f) smallest = r;
        if (smallest === i) break;
        [d[i], d[smallest]] = [d[smallest], d[i]];
        i = smallest;
      }
    }
    return top;
  }
}

function dedupeSorted(values: number[], pinned: number[]): number[] {
  const all = [...values, ...pinned].sort((a, b) => a - b);
  const res: number[] = [];
  for (const v of all) {
    const isPinned = pinned.some((p) => Math.abs(p - v) < 0.01);
    if (res.length === 0) {
      res.push(v);
      continue;
    }
    const prev = res[res.length - 1];
    if (Math.abs(v - prev) < 2) {
      // 保留精确的 pinned 坐标（起终点外引桩），否则合并去重。
      if (isPinned && !pinned.some((p) => Math.abs(p - prev) < 0.01)) {
        res[res.length - 1] = v;
      }
      continue;
    }
    res.push(v);
  }
  return res;
}

function nearestIndex(sorted: number[], value: number): number {
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < sorted.length; i++) {
    const d = Math.abs(sorted[i] - value);
    if (d < bestDiff) {
      bestDiff = d;
      best = i;
    }
  }
  return best;
}

/** 稀疏正交网格 A* 寻路：在 startStub → endStub 间求折角最少、避开节点且尽量分轨的正交路径。 */
function routeOrthogonalAStar(
  startPort: Point,
  startStub: Point,
  startSide: PortSide,
  endStub: Point,
  endPort: Point,
  endSide: PortSide,
  boxes: NodeBox[],
  obstacles: ObstacleRect[],
  hSegs: HSeg[],
  vSegs: VSeg[],
): Point[] {
  // 1. 构造稀疏 Hanan 网格（仅取节点外框边界 + 走廊中线 + 外部高速通道 + 起终点外引桩）
  const rawXs: number[] = [];
  const rawYs: number[] = [];
  let minX = Math.min(startStub.x, endStub.x);
  let maxX = Math.max(startStub.x, endStub.x);
  let minY = Math.min(startStub.y, endStub.y);
  let maxY = Math.max(startStub.y, endStub.y);

  for (const b of boxes) {
    const l = b.x - NODE_PAD;
    const r = b.x + b.w + NODE_PAD;
    const t = b.y - NODE_PAD;
    const bt = b.y + b.h + b.labelExtraBottom + NODE_PAD;
    rawXs.push(l, r);
    rawYs.push(t, bt);
    if (l < minX) minX = l;
    if (r > maxX) maxX = r;
    if (t < minY) minY = t;
    if (bt > maxY) maxY = bt;
  }

  rawXs.push(minX - OUTER_MARGIN, maxX + OUTER_MARGIN);
  rawYs.push(minY - OUTER_MARGIN, maxY + OUTER_MARGIN);

  // 相邻边界间补走廊中线（让折线自然居中在两列/两行节点正中，而非贴着某个节点边缘走）
  const baseXs = dedupeSorted(rawXs, [startStub.x, endStub.x]);
  const baseYs = dedupeSorted(rawYs, [startStub.y, endStub.y]);
  const midXs: number[] = [];
  const midYs: number[] = [];
  for (let i = 0; i < baseXs.length - 1; i++) {
    if (baseXs[i + 1] - baseXs[i] >= 24) midXs.push((baseXs[i] + baseXs[i + 1]) / 2);
  }
  for (let i = 0; i < baseYs.length - 1; i++) {
    if (baseYs[i + 1] - baseYs[i] >= 24) midYs.push((baseYs[i] + baseYs[i + 1]) / 2);
  }

  const xs = dedupeSorted([...baseXs, ...midXs], [startStub.x, endStub.x]);
  const ys = dedupeSorted([...baseYs, ...midYs], [startStub.y, endStub.y]);

  const nx = xs.length;
  const ny = ys.length;
  const sx = nearestIndex(xs, startStub.x);
  const sy = nearestIndex(ys, startStub.y);
  const gx = nearestIndex(xs, endStub.x);
  const gy = nearestIndex(ys, endStub.y);

  // 状态编码：((iy * nx + ix) * 2 + dir)，dir: 0=水平进入，1=垂直进入
  const totalStates = nx * ny * 2;
  const gScore = new Float64Array(totalStates).fill(Infinity);
  const parent = new Int32Array(totalStates).fill(-1);
  const closed = new Uint8Array(totalStates);
  const heap = new MinHeap();

  const initDir = startSide === "left" || startSide === "right" ? 0 : 1;
  const startState = (sy * nx + sx) * 2 + initDir;
  gScore[startState] = 0;
  const h0 = Math.abs(xs[gx] - xs[sx]) + Math.abs(ys[gy] - ys[sy]);
  heap.push(startState, h0);

  const goalDir = endSide === "left" || endSide === "right" ? 0 : 1;
  let reachedState = -1;

  const DIRS: ReadonlyArray<[number, number, number]> = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 1],
    [0, -1, 1],
  ];

  const startNormal = sideNormal(startSide);

  while (heap.size > 0) {
    const cur = heap.pop();
    if (closed[cur]) continue;
    closed[cur] = 1;

    const dir = cur & 1;
    const cell = cur >> 1;
    const ix = cell % nx;
    const iy = (cell - ix) / nx;

    if (ix === gx && iy === gy) {
      reachedState = cur;
      break;
    }

    const cx = xs[ix];
    const cy = ys[iy];
    const curG = gScore[cur];

    for (const [ddx, ddy, nextDir] of DIRS) {
      const nix = ix + ddx;
      const niy = iy + ddy;
      if (nix < 0 || nix >= nx || niy < 0 || niy >= ny) continue;

      const nextState = (niy * nx + nix) * 2 + nextDir;
      if (closed[nextState]) continue;

      const nxCoord = xs[nix];
      const nyCoord = ys[niy];
      const dist = Math.abs(nxCoord - cx) + Math.abs(nyCoord - cy);

      let stepCost = dist;
      if (nextDir !== dir) stepCost += BEND_COST;

      // 从起桩第一步直接反折冲回源节点时施加额外惩罚，引导自然顺势拐出。
      if (
        ix === sx &&
        iy === sy &&
        ddx === -startNormal.x &&
        ddy === -startNormal.y
      ) {
        stepCost += BEND_COST * 2;
      }

      if (segmentHitsObstacle(cx, cy, nxCoord, nyCoord, obstacles)) {
        stepCost += OBSTACLE_COST;
      } else {
        stepCost += segmentOverlapAndCrossCost(cx, cy, nxCoord, nyCoord, hSegs, vSegs);
      }

      // 到达终点桩时若朝向与目标端口不顺接，补一次拐弯代价，让 A* 优先选顺滑进港方向。
      if (nix === gx && niy === gy && nextDir !== goalDir) {
        stepCost += BEND_COST * 0.6;
      }

      const candG = curG + stepCost;
      if (candG < gScore[nextState]) {
        gScore[nextState] = candG;
        parent[nextState] = cur;
        const h = Math.abs(xs[gx] - nxCoord) + Math.abs(ys[gy] - nyCoord);
        heap.push(nextState, candG + h);
      }
    }
  }

  const gridPts: Point[] = [];
  if (reachedState !== -1) {
    let cur = reachedState;
    while (cur !== -1) {
      const cell = cur >> 1;
      const ix = cell % nx;
      const iy = (cell - ix) / nx;
      gridPts.push({ x: xs[ix], y: ys[iy] });
      cur = parent[cur];
    }
    gridPts.reverse();
  } else {
    gridPts.push(startStub, { x: endStub.x, y: startStub.y }, endStub);
  }

  return simplifyPoints([startPort, ...gridPts, endPort]);
}

/** 合并共线冗余中间点，保证正交路径最简。 */
export function simplifyPoints(pts: Point[]): Point[] {
  const dedup: Point[] = [];
  for (const p of pts) {
    const last = dedup[dedup.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 0.5) {
      dedup.push(p);
    }
  }
  if (dedup.length <= 2) return dedup;

  const out: Point[] = [dedup[0]];
  for (let i = 1; i < dedup.length - 1; i++) {
    const a = out[out.length - 1];
    const b = dedup[i];
    const c = dedup[i + 1];
    const sameX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
    const sameY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
    if (sameX || sameY) continue;
    out.push(b);
  }
  out.push(dedup[dedup.length - 1]);
  return out;
}

/** 把正交折线顶点序列转为圆角 SVG path（拐角半径自动钳制，不会过冲）。 */
export function buildRoundedPath(points: Point[], radius = CORNER_RADIUS): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  const cmds: string[] = [`M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);

    if (l1 < 0.5 || l2 < 0.5) {
      cmds.push(`L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`);
      continue;
    }
    const r = Math.min(radius, l1 / 2, l2 / 2);
    const p1x = curr.x - (v1x / l1) * r;
    const p1y = curr.y - (v1y / l1) * r;
    const p2x = curr.x + (v2x / l2) * r;
    const p2y = curr.y + (v2y / l2) * r;

    cmds.push(`L ${p1x.toFixed(1)} ${p1y.toFixed(1)}`);
    cmds.push(`Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`);
  }
  const last = points[points.length - 1];
  cmds.push(`L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`);
  return cmds.join(" ");
}

/** 选最长直线段的中点放标签（水平段加权 1.35×，中文横向标签阅读更自然且避开节点边缘）。 */
export function pickLabelPosition(points: Point[]): Point {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return points[0];

  let bestScore = -1;
  let bestMid: Point = {
    x: (points[0].x + points[points.length - 1].x) / 2,
    y: (points[0].y + points[points.length - 1].y) / 2,
  };

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const isHoriz = Math.abs(a.y - b.y) < 1;
    // 中间段优先于首尾引出段，防止标签压住菱形/任务边缘。
    const isInterior = points.length > 2 && i > 0 && i < points.length - 2;
    const score = len * (isHoriz ? 1.35 : 1) * (isInterior ? 1.15 : 1);
    if (score > bestScore) {
      bestScore = score;
      bestMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  }
  return bestMid;
}

/** 根据手动拖动的中间折点重构正交路径（首尾与节点端口严格保持正交衔接，且不强制过长引出桩防回折）。 */
function buildManualPoints(
  startPort: Point,
  startSide: PortSide,
  waypoints: Point[],
  endPort: Point,
  endSide: PortSide,
): Point[] {
  const sn = sideNormal(startSide);
  const en = sideNormal(endSide);
  const first = waypoints[0];
  const last = waypoints[waypoints.length - 1];

  // 仅当首/尾折点没有顺着端口法向位于外侧时，才补一个短引出桩防穿体。
  const firstAhead =
    (first.x - startPort.x) * sn.x + (first.y - startPort.y) * sn.y > 4;
  const lastAhead =
    (last.x - endPort.x) * en.x + (last.y - endPort.y) * en.y > 4;

  const raw: Point[] = [startPort];
  let prev = startPort;
  if (!firstAhead) {
    const sStub = { x: startPort.x + sn.x * STUB_LEN, y: startPort.y + sn.y * STUB_LEN };
    raw.push(sStub);
    prev = sStub;
  }

  const connectOrthogonal = (from: Point, to: Point, preferHoriz: boolean) => {
    if (Math.abs(from.x - to.x) < 0.5 || Math.abs(from.y - to.y) < 0.5) {
      raw.push(to);
    } else if (preferHoriz) {
      raw.push({ x: to.x, y: from.y }, to);
    } else {
      raw.push({ x: from.x, y: to.y }, to);
    }
  };

  let preferHoriz = startSide === "left" || startSide === "right";
  for (const wp of waypoints) {
    connectOrthogonal(prev, wp, preferHoriz);
    prev = wp;
    preferHoriz = !preferHoriz;
  }

  if (!lastAhead) {
    const eStub = { x: endPort.x + en.x * STUB_LEN, y: endPort.y + en.y * STUB_LEN };
    connectOrthogonal(prev, eStub, endSide === "top" || endSide === "bottom");
    raw.push(endPort);
  } else {
    connectOrthogonal(prev, endPort, endSide === "top" || endSide === "bottom");
  }

  return simplifyPoints(raw);
}

/** 批量计算画布所有连线的正交避障路径（含同侧分槽与平行分轨）。 */
export function computeEdgeRoutes(
  nodes: ProcessFlowNode[],
  edges: Edge[],
): Map<string, RoutedEdge> {
  const result = new Map<string, RoutedEdge>();
  if (edges.length === 0 || nodes.length === 0) return result;

  const boxes = nodes.map(buildNodeBox);
  const boxById = new Map(boxes.map((b) => [b.id, b]));
  // 正在拖动的节点（dragging=true）暂不作为避障障碍：
  // 1) 拖节点压到连线上准备「自动插入」时，连线不会实时躲开光标导致无法命中；
  // 2) 拖动途经其它连线时不引起无关连线剧烈抖动，松手落定后再自动绕避。
  const draggingIds = new Set(nodes.filter((n) => n.dragging).map((n) => n.id));
  const obstacleBoxes = draggingIds.size > 0 ? boxes.filter((b) => !draggingIds.has(b.id)) : boxes;
  const obstacles: ObstacleRect[] = obstacleBoxes.map((b) => ({
    id: b.id,
    left: b.x - (NODE_PAD - 2),
    right: b.x + b.w + (NODE_PAD - 2),
    top: b.y - (NODE_PAD - 2),
    bottom: b.y + b.h + b.labelExtraBottom + (NODE_PAD - 2),
  }));

  // 第一步：为每条边确定实际使用的起止端口（尊重用户 portLocked / 显式 handle；否则自动选口）
  interface EdgePlan {
    edge: Edge;
    src: NodeBox;
    tgt: NodeBox;
    sourceSide: PortSide;
    targetSide: PortSide;
    isForward: boolean;
    dist: number;
  }

  const plans: EdgePlan[] = [];
  for (const edge of edges) {
    const src = boxById.get(edge.source);
    const tgt = boxById.get(edge.target);
    if (!src || !tgt) continue;
    const data = (edge.data ?? {}) as ProcessEdgeData;
    const auto = pickBestPorts(src, tgt);
    const explicitSrc = normalizePortSide(edge.sourceHandle);
    const explicitTgt = normalizePortSide(edge.targetHandle);
    const sourceSide = data.portLocked && explicitSrc ? explicitSrc : (explicitSrc ?? auto.sourceSide);
    const targetSide = data.portLocked && explicitTgt ? explicitTgt : (explicitTgt ?? auto.targetSide);

    plans.push({
      edge,
      src,
      tgt,
      sourceSide,
      targetSide,
      isForward: tgt.cx >= src.cx,
      dist: Math.hypot(tgt.cx - src.cx, tgt.cy - src.cy),
    });
  }

  // 第二步：同侧多边分槽（按对端中心坐标排序，避免同口交叉与箭头堆叠）
  const groupEndpoints = new Map<string, Array<{ edgeId: string; role: "src" | "tgt"; sortKey: number }>>();
  for (const p of plans) {
    const sKey = `${p.src.id}:${p.sourceSide}`;
    const tKey = `${p.tgt.id}:${p.targetSide}`;
    const sSort = p.sourceSide === "left" || p.sourceSide === "right" ? p.tgt.cy : p.tgt.cx;
    const tSort = p.targetSide === "left" || p.targetSide === "right" ? p.src.cy : p.src.cx;
    groupEndpoints.set(sKey, [...(groupEndpoints.get(sKey) ?? []), { edgeId: p.edge.id, role: "src", sortKey: sSort }]);
    groupEndpoints.set(tKey, [...(groupEndpoints.get(tKey) ?? []), { edgeId: p.edge.id, role: "tgt", sortKey: tSort }]);
  }

  const srcOffset = new Map<string, number>();
  const tgtOffset = new Map<string, number>();
  const srcStubExtra = new Map<string, number>();
  const tgtStubExtra = new Map<string, number>();

  for (const [key, items] of groupEndpoints) {
    items.sort((a, b) => a.sortKey - b.sortKey);
    const [nodeId, side] = key.split(":") as [string, PortSide];
    const box = boxById.get(nodeId)!;
    const offsets = computeSideOffsets(box, side, items.length);
    items.forEach((item, idx) => {
      const extraStub = items.length > 1 ? idx * 8 : 0;
      if (item.role === "src") {
        srcOffset.set(item.edgeId, offsets[idx]);
        srcStubExtra.set(item.edgeId, extraStub);
      } else {
        tgtOffset.set(item.edgeId, offsets[idx]);
        tgtStubExtra.set(item.edgeId, extraStub);
      }
    });
  }

  // 第三步：按「正向短边优先、回边在后」依次布线，记录已占线段供后续边自动分轨。
  const ordered = [...plans].sort((a, b) => {
    if (a.isForward !== b.isForward) return a.isForward ? -1 : 1;
    return a.dist - b.dist;
  });

  const hSegs: HSeg[] = [];
  const vSegs: VSeg[] = [];

  for (const p of ordered) {
    const sOff = srcOffset.get(p.edge.id) ?? 0;
    const tOff = tgtOffset.get(p.edge.id) ?? 0;
    const startPort = portPointOnBox(p.src, p.sourceSide, sOff);
    const endPortRaw = portPointOnBox(p.tgt, p.targetSide, tOff);

    // 箭头终点向外退 1px，尖端紧贴节点边框外沿，不被圆角/描边吞掉。
    const en = sideNormal(p.targetSide);
    const endPort: Point = { x: endPortRaw.x + en.x * 1, y: endPortRaw.y + en.y * 1 };
    const sn = sideNormal(p.sourceSide);

    const data = (p.edge.data ?? {}) as ProcessEdgeData;
    let points: Point[];
    let isManual = false;

    if (Array.isArray(data.waypoints) && data.waypoints.length > 0) {
      points = buildManualPoints(startPort, p.sourceSide, data.waypoints, endPort, p.targetSide);
      isManual = true;
    } else {
      // 微错位拉直快速通道：对向直连、无中间障碍且偏差 <= SNAP_EPS → 画一条笔直干脆的直线。
      const isOpposingHoriz =
        (p.sourceSide === "right" && p.targetSide === "left" && endPort.x > startPort.x + 8) ||
        (p.sourceSide === "left" && p.targetSide === "right" && startPort.x > endPort.x + 8);
      const isOpposingVert =
        (p.sourceSide === "bottom" && p.targetSide === "top" && endPort.y > startPort.y + 8) ||
        (p.sourceSide === "top" && p.targetSide === "bottom" && startPort.y > endPort.y + 8);

      const otherObstacles = obstacles.filter((o) => o.id !== p.src.id && o.id !== p.tgt.id);

      if (
        isOpposingHoriz &&
        Math.abs(startPort.y - endPort.y) <= SNAP_EPS &&
        !segmentHitsObstacle(startPort.x, endPort.y, endPort.x, endPort.y, otherObstacles)
      ) {
        const y = (startPort.y + endPort.y) / 2;
        points = [
          { x: startPort.x, y },
          { x: endPort.x, y },
        ];
      } else if (
        isOpposingVert &&
        Math.abs(startPort.x - endPort.x) <= SNAP_EPS &&
        !segmentHitsObstacle(endPort.x, startPort.y, endPort.x, endPort.y, otherObstacles)
      ) {
        const x = (startPort.x + endPort.x) / 2;
        points = [
          { x, y: startPort.y },
          { x, y: endPort.y },
        ];
      } else {
        const sLen = STUB_LEN + (srcStubExtra.get(p.edge.id) ?? 0);
        const tLen = STUB_LEN + (tgtStubExtra.get(p.edge.id) ?? 0);
        const startStub: Point = { x: startPort.x + sn.x * sLen, y: startPort.y + sn.y * sLen };
        const endStub: Point = { x: endPortRaw.x + en.x * tLen, y: endPortRaw.y + en.y * tLen };

        points = routeOrthogonalAStar(
          startPort,
          startStub,
          p.sourceSide,
          endStub,
          endPort,
          p.targetSide,
          obstacleBoxes,
          obstacles,
          hSegs,
          vSegs,
        );
      }
    }

    // 登记本边线段，供后续边做重叠与交叉感知。
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      if (Math.abs(a.y - b.y) < 0.5) {
        hSegs.push({ y: a.y, x1: Math.min(a.x, b.x), x2: Math.max(a.x, b.x) });
      } else if (Math.abs(a.x - b.x) < 0.5) {
        vSegs.push({ x: a.x, y1: Math.min(a.y, b.y), y2: Math.max(a.y, b.y) });
      }
    }

    const label = pickLabelPosition(points);
    result.set(p.edge.id, {
      points,
      path: buildRoundedPath(points),
      labelX: label.x,
      labelY: label.y,
      sourceSide: p.sourceSide,
      targetSide: p.targetSide,
      isManual,
    });
  }

  return result;
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  ConnectionMode,
  addEdge,
  reconnectEdge,
  useNodesState,
  useEdgesState,
  useReactFlow,
  useUpdateNodeInternals,
  type Connection,
  type Edge,
  type EdgeChange,
  type FinalConnectionState,
  type NodeChange,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowLeft,
  Database,
  GitBranch,
  Layers,
  ListTree,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Redo2,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Trash2,
  Undo2,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { cn, randomId } from "@/lib/utils";
import { useAccess } from "@/hooks/useAccess";
import { useIsDark } from "@/hooks/useIsDark";
import { PERM } from "@/lib/permission-codes";
import {
  addProcessDefinition,
  getProcessDefinitionInfo,
  saveProcessDefinition,
  validateProcessDefinition,
} from "@/lib/api/process";
import { getPublishedForms } from "@/lib/api/dynamicForm";
import { notifyApiError } from "@/lib/api";
import { PROCESS_TYPES, DEFAULT_PROCESS_TYPE } from "@/lib/process-types";
import {
  PERMISSION_SCOPE,
  type DynamicFormPublishedVersion,
  ProcessGatewayConditionNode,
  ProcessRawData,
  ProcessValidationIssue,
  ProcessValidationResult,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
} from "@/components/ui/context-menu";
import { ProcessDataDialog } from "./ProcessDataDialog";
import { ProcessLeftDrawer } from "./ProcessLeftDrawer";
import { ProcessRunPanel } from "./ProcessRunPanel";
import {
  APPLY_NODE,
  FlowNodeInteractionContext,
  PROCESS_NODE_REGISTRY,
  hitEdgeIdAt,
  nextKindLabel,
  processNodeContextHandler,
  processNodeTypes,
  summarizePoolBrief,
  type ProcessFlowNode,
  type ProcessNodeData,
  type ProcessNodeKind,
  type ProcessEdgeData,
} from "@/components/process-flow/nodes";
import {
  applyEdgeVisual,
  canvasBackdropColor,
  createEdge,
  edgesFromRaw,
  nodeSizeFor,
  nodesFromRaw,
  resolveEdgePorts,
  edgeColors,
  DEFAULT_EDGE_OPTIONS,
} from "@/components/process-flow/flow-utils";
import { layoutProcessGraph } from "@/components/process-flow/layout";
import {
  buildNodeBox,
  computeEdgeRoutes,
  normalizePortSide,
  pickBestPorts,
  type Point,
} from "@/components/process-flow/routing";
import { FlowRouteContext, processEdgeTypes } from "@/components/process-flow/ProcessEdge";
import { ProcessConnectionLine } from "@/components/process-flow/ProcessConnectionLine";
import { FlowCanvasChrome } from "@/components/process-flow/FlowChrome";
import {
  applyHelperSnap,
  HelperLines,
  type HelperGuideLines,
} from "@/components/process-flow/HelperLines";
import { InspectorSection, CompactMetaHeader } from "./InspectorPrimitives";
import { parseCsvIds, useCandidateUserNames } from "./CandidateSelects";
import { cloneCandidatePool, normalizeCandidatePool } from "./CandidatePoolEditor";
import { CcNodeConfig } from "./CcNodeConfig";
import { ScopeCandidateFields } from "./ScopeCandidateFields";
import { UserTaskConfig } from "./UserTaskConfig";
import { ServiceTaskConfig } from "./ServiceTaskConfig";
import { InheritMainFormField } from "./InheritMainFormField";
import { GatewayConditionEditor } from "./GatewayConditionEditor";
import {
  ProcessValidationPanel,
  validationFieldHighlight,
} from "./ProcessValidationPanel";

const initialNodes: ProcessFlowNode[] = [
  { id: "start", type: "startEvent", position: { x: 100, y: 140 }, data: { label: "开始" } },
  { id: "end", type: "endEvent", position: { x: 560, y: 140 }, data: { label: "结束" } },
];
const initialEdges: Edge[] = [];
const EMPTY_PAYLOAD: Record<string, unknown> = {};
const MAX_HISTORY = 30;
const PICKER_NODE_KINDS: ProcessNodeKind[] = [
  "userTask",
  "ccNode",
  "serviceTask",
  "exclusiveGateway",
  "inclusiveGateway",
  "parallelGateway",
];

interface GraphSnapshot {
  nodes: ProcessFlowNode[];
  edges: Edge[];
}

interface PickerMenuState {
  kind: "edge-insert" | "node-append";
  targetId: string;
  x: number;
  y: number;
}

function cloneSnapshot(nodes: ProcessFlowNode[], edges: Edge[]): GraphSnapshot {
  return {
    nodes: nodes.map((n) => ({
      ...n,
      dragging: false,
      position: { ...n.position },
      data: structuredClone(n.data),
    })),
    edges: edges.map((e) => ({
      ...e,
      data: e.data != null ? structuredClone(e.data) : undefined,
    })),
  };
}

function defaultNodeData(kind: ProcessNodeKind, nodes: ProcessFlowNode[]): ProcessNodeData {
  return {
    label: nextKindLabel(kind, nodes),
    ...(kind === "userTask"
      ? {
          assigneeStrategy: "specified",
          approvalMode: "single",
          actionButtons: "pass",
        }
      : {}),
  };
}

// 生成节点 id 后缀：randomId() 去连字符；crypto.randomUUID 是安全上下文(Secure Context)限定 API，
// nginx 部署后走 http://<内网IP/域名> 非安全上下文时没有它（randomId 内已兜底时间戳+随机数）。结果仍以 n_ 字母开头、仅字母数字，符合 NCName。
function newNodeIdSuffix(): string {
  return randomId().replace(/-/g, "");
}

// 已下线的 24 个旧平铺选人字段（保存前顺带清理老草稿残留，不留脏键）。
const LEGACY_POOL_KEYS = new Set([
  "candidateUsers", "candidateRoles", "candidateGroups", "candidateDepts",
  "transferUsers", "transferRoles", "transferGroups", "transferDepts",
  "delegateUsers", "delegateRoles", "delegateGroups", "delegateDepts",
  "copyUsers", "copyRoles", "copyGroups", "copyDepts",
  "addSignUsers", "addSignRoles", "addSignGroups", "addSignDepts",
  "ccUsers", "ccRoles", "ccGroups", "ccDepts",
]);

const POOL_OBJECT_KEYS = new Set<string>([
  "candidatePool",
  "transferPool",
  "delegatePool",
  "copyPool",
  "addSignPool",
  "ccPool",
]);

// 保存前剥离节点运行时字段（__active/__names/selected/dragging/measured 等）与旧平铺脏键，只留业务结构。
function stripNode(n: ProcessFlowNode) {
  const { selected, dragging, measured, ...rest } = n as ProcessFlowNode & {
    selected?: boolean;
    dragging?: boolean;
    measured?: unknown;
  };
  void selected;
  void dragging;
  void measured;
  const raw = (rest.data ?? {}) as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k.startsWith("__") || LEGACY_POOL_KEYS.has(k)) continue;
    if (POOL_OBJECT_KEYS.has(k)) {
      const normalized = normalizeCandidatePool(v as ProcessNodeData["candidatePool"]);
      if (normalized) data[k] = normalized;
      continue;
    }
    data[k] = v;
  }
  return { ...rest, data };
}

// 归一化自定义条件树：同级按下标写 sort；CONDITION 补 category=FORM_FIELD；AND/OR 递归 children。
// stripEdge 保存时调用，保证 ruleTree 必传字段显式入库（不依赖 UI 是否触发过 onChange）。
function normalizeConditionTree(nodes: ProcessGatewayConditionNode[]): ProcessGatewayConditionNode[] {
  return nodes.map((n, i) =>
    n.nodeType === "CONDITION"
      ? { ...n, category: n.category ?? "FORM_FIELD", sort: i }
      : { ...n, sort: i, children: normalizeConditionTree(n.children ?? []) },
  );
}

// 保存前剥离连线：只留语义字段（id/source/target/handle/label/data），剥掉 style/markerEnd/selected。
// 排他/包容网关出边：仅分叉场景（出线数 >= 2）按源节点类型归一化条件字段；
// 单出线汇聚网关豁免条件，不注入默认空 ruleTree（并清理遗留空条件键）。
function stripEdge(e: Edge, sourceKind?: string, sourceOutCount = 0) {
  const isConditionalGateway = sourceKind === "exclusiveGateway" || sourceKind === "inclusiveGateway";
  const isBranchingGateway = isConditionalGateway && sourceOutCount >= 2;
  let data = e.data;
  if (isBranchingGateway) {
    const d = (e.data ?? {}) as ProcessEdgeData;
    const isDefault = d.isDefault ?? false;
    const conditionType = isDefault ? undefined : (d.conditionType ?? "CUSTOM");
    const nativeExpression =
      !isDefault && conditionType === "NATIVE" ? (d.nativeExpression ?? "${false}") : undefined;
    // CUSTOM：ruleTree 归一化（sort/category 补全）；默认分支或 NATIVE 时置空（与 nativeExpression 互斥）。
    const ruleTree =
      !isDefault && conditionType === "CUSTOM"
        ? normalizeConditionTree(d.ruleTree ?? [{ nodeType: "AND", children: [] }])
        : undefined;
    data = { ...d, isDefault, conditionType, nativeExpression, ruleTree };
  } else if (isConditionalGateway && data) {
    const {
      isDefault: _d,
      conditionType: _c,
      nativeExpression: _n,
      ruleTree: _r,
      ...rest
    } = data as ProcessEdgeData;
    void _d;
    void _c;
    void _n;
    void _r;
    data = Object.keys(rest).length > 0 ? rest : undefined;
  }
  return {
    id: e.id,
    source: e.source,
    target: e.target,
    ...(e.sourceHandle ? { sourceHandle: e.sourceHandle } : {}),
    ...(e.targetHandle ? { targetHandle: e.targetHandle } : {}),
    ...(e.label != null ? { label: e.label } : {}),
    ...(data != null ? { data } : {}),
  };
}

// 序列化当前画布为 rawData（保存 + 预校验 + 查看数据共用，保证所见即所存）。
function buildRawData(nodes: ProcessFlowNode[], edges: Edge[]): ProcessRawData {
  const outCountByNode = new Map<string, number>();
  for (const e of edges) outCountByNode.set(e.source, (outCountByNode.get(e.source) ?? 0) + 1);
  const typeByNode = new Map(nodes.map((n) => [n.id, n.type]));
  return {
    nodes: nodes.map(stripNode),
    edges: edges.map((e) => stripEdge(e, typeByNode.get(e.source), outCountByNode.get(e.source) ?? 0)),
  };
}

// 流程设计画布：顶栏（返回 + 元信息 + 查看数据 + 模拟运行 + 保存）+ 三栏。
// 左栏节点面板：可拖拽调宽（ResizablePanel）+ 分组 + 滚动 + 搜索（为后续多节点扩展）；右栏固定 w-72：属性配置 / 模拟运行 二选一。
// 删除节点：节点右键弹菜单（固定定位于光标）选「删除」，或键盘 Delete/Backspace（deleteKeyCode）；连带删相关连线。
// 编辑/新增（readOnly=false）：「查看数据」+「模拟运行」+「保存」。查看（readOnly=true）：仅「查看数据」。
export function ProcessDesigner({
  id,
  version,
  readOnly = false,
  autoValidate = false,
  onBack,
  onSaved,
}: {
  id: number | null;
  version?: string;
  readOnly?: boolean;
  /** 列表页发布失败跳「前往编辑修复」时自动执行一次预校验，直接标出错误项 */
  autoValidate?: boolean;
  onBack: () => void;
  onSaved?: (newId: number) => void;
}) {
  return (
    <ReactFlowProvider>
      <DesignerInner
        id={id}
        version={version}
        readOnly={readOnly}
        autoValidate={autoValidate}
        onBack={onBack}
        onSaved={onSaved}
      />
    </ReactFlowProvider>
  );
}

function DesignerInner({
  id,
  version,
  readOnly,
  autoValidate,
  onBack,
  onSaved,
}: {
  id: number | null;
  version?: string;
  readOnly: boolean;
  autoValidate: boolean;
  onBack: () => void;
  onSaved?: (newId: number) => void;
}) {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canSave = hasPerm(PERM.process.definition.save);
  const [nodes, setNodes, onNodesChange] = useNodesState<ProcessFlowNode>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [processKey, setProcessKey] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState(DEFAULT_PROCESS_TYPE);
  const [description, setDescription] = useState("");
  // 流程表单绑定（rawData.data.globalFormBinding）：formId + formVersion 两级。
  const [formId, setFormId] = useState("");
  const [formVersion, setFormVersion] = useState("");
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<ProcessValidationResult | null>(null);
  // 点击校验错误项时，高亮并滚动到右侧面板对应配置项（手工切换选中时清空）。
  const [highlightField, setHighlightField] = useState<string | null>(null);
  // 每次点击校验项递增，确保重复点同一条目也能重新展开已折叠分节/重开操作规则弹窗。
  const [highlightSeq, setHighlightSeq] = useState(0);
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const [dataOpen, setDataOpen] = useState(false);
  // 方案 B3 浮岛显隐：默认收起左右面板，最大化画布视野（只读/模拟态左入口彻底隐藏）。
  const [leftOpen, setLeftOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<"palette" | "outline">("palette");
  const [rightOpen, setRightOpen] = useState(false);
  // 节点右键菜单：{nodeId, x, y} 打开固定定位菜单。
  const [menu, setMenu] = useState<{ nodeId: string; x: number; y: number } | null>(null);
  // 模拟运行：null=未运行；{running} 运行中 / 已结束（running=false）。activeIds=画布高亮节点。
  const [sim, setSim] = useState<{ running: boolean; runKey: number; activeIds: string[] } | null>(null);
  // 拖节点插入连线：当前拖动命中的 edge id（高亮提示「松手插入此处」）。
  const [hoverEdgeId, setHoverEdgeId] = useState<string | null>(null);
  // 悬停连线显示 + 快捷插入（与 drag-on-edge 的 hoverEdgeId 隔离，180ms 离开缓冲防断焦）。
  const [edgeHoverId, setEdgeHoverId] = useState<string | null>(null);
  const [pickerMenu, setPickerMenu] = useState<PickerMenuState | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const pickerMenuRef = useRef<HTMLDivElement>(null);
  const edgeLeaveTimerRef = useRef<number | null>(null);
  // 悬停聚焦：当前悬停的节点/连线（选中态由 selectedNode/selectedEdge 派生，悬停优先）。
  const [hoverFocus, setHoverFocus] = useState<{ kind: "node" | "edge"; id: string } | null>(null);
  // 一键整理布局：整理中 flag。
  const [layouting, setLayouting] = useState(false);
  // 统一撤销 / 重做历史栈（上限 30 步，合并单一状态防 React 19 Strict Mode updater 双压栈）。
  const [history, setHistory] = useState<{ past: GraphSnapshot[]; future: GraphSnapshot[] }>({
    past: [],
    future: [],
  });
  const historyRef = useRef(history);
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const dragSnapRef = useRef<GraphSnapshot | null>(null);
  useEffect(() => {
    historyRef.current = history;
  }, [history]);
  useEffect(() => {
    nodesRef.current = nodes;
    edgesRef.current = edges;
  }, [nodes, edges]);
  const pushHistory = useCallback((explicitSnap?: GraphSnapshot) => {
    const snap = explicitSnap ?? cloneSnapshot(nodesRef.current, edgesRef.current);
    setHistory((h) => ({
      past: h.past.length >= MAX_HISTORY ? [...h.past.slice(h.past.length - MAX_HISTORY + 1), snap] : [...h.past, snap],
      future: [],
    }));
  }, []);
  // 正在拖拽连线（显示所有合法锚点 + 暂停 focus dim，方便瞄准目标节点）。
  const [isConnecting, setIsConnecting] = useState(false);
  // 拖动节点时的中心/边缘对齐参考线（松手清空）。
  const [helperLines, setHelperLines] = useState<HelperGuideLines>({});
  // 右栏上下文：点空白（onPaneClick）显流程配置；点节点（有 selectedNode）显节点配置。
  const [paneActive, setPaneActive] = useState(false);
  const { screenToFlowPosition, getEdge, fitView } = useReactFlow();
  const updateNodeInternals = useUpdateNodeInternals();

  const editing = !readOnly && !sim;
  const activeInsertEdgeId = pickerMenu?.kind === "edge-insert" ? pickerMenu.targetId : null;

  const onEdgeEnter = useCallback((edgeId: string) => {
    if (edgeLeaveTimerRef.current != null) {
      window.clearTimeout(edgeLeaveTimerRef.current);
      edgeLeaveTimerRef.current = null;
    }
    setEdgeHoverId(edgeId);
  }, []);

  const onEdgeLeave = useCallback(() => {
    if (edgeLeaveTimerRef.current != null) {
      window.clearTimeout(edgeLeaveTimerRef.current);
    }
    edgeLeaveTimerRef.current = window.setTimeout(() => {
      edgeLeaveTimerRef.current = null;
      setEdgeHoverId(null);
    }, 180);
  }, []);

  useEffect(() => {
    return () => {
      if (edgeLeaveTimerRef.current != null) window.clearTimeout(edgeLeaveTimerRef.current);
    };
  }, []);

  const handleUndo = useCallback(() => {
    const { past, future } = historyRef.current;
    if (past.length === 0) return;
    const target = past[past.length - 1];
    const current = cloneSnapshot(nodesRef.current, edgesRef.current);
    setHistory({ past: past.slice(0, -1), future: [...future, current] });
    setNodes(target.nodes);
    setEdges(target.edges);
    requestAnimationFrame(() => updateNodeInternals(target.nodes.map((n) => n.id)));
  }, [setNodes, setEdges, updateNodeInternals]);

  const handleRedo = useCallback(() => {
    const { past, future } = historyRef.current;
    if (future.length === 0) return;
    const target = future[future.length - 1];
    const current = cloneSnapshot(nodesRef.current, edgesRef.current);
    setHistory({ past: [...past, current], future: future.slice(0, -1) });
    setNodes(target.nodes);
    setEdges(target.edges);
    requestAnimationFrame(() => updateNodeInternals(target.nodes.map((n) => n.id)));
  }, [setNodes, setEdges, updateNodeInternals]);

  useEffect(() => {
    if (!editing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.key.toLowerCase() === "z" && e.shiftKey) ||
        e.key.toLowerCase() === "y"
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editing, handleUndo, handleRedo]);

  useEffect(() => {
    if (!pickerMenu) return;
    const onPointer = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el) return;
      if (pickerMenuRef.current?.contains(el)) return;
      if (el.closest("[data-edge-insert-trigger]")) return;
      setPickerMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerMenu(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [pickerMenu]);

  // 清空/换表单/换版本后重置依赖主表单的配置：
  //   节点「继承主表单字段」勾选 + 字段权限（失去前提）；网关出边 CUSTOM 的 ruleTree（字段=主表单字段，已失效）。
  const resetNodesInheritMainForm = useCallback(() => {
    setNodes((nds) =>
      nds.map((n) =>
        n.data.inheritMainForm || (n.data.fieldPermissions?.length ?? 0) > 0
          ? { ...n, data: { ...n.data, inheritMainForm: false, fieldPermissions: [] } }
          : n,
      ),
    );
    setEdges((eds) =>
      eds.map((e) =>
        ((e.data?.ruleTree as unknown[] | undefined)?.length ?? 0) > 0
          ? { ...e, data: { ...e.data, ruleTree: undefined } }
          : e,
      ),
    );
  }, [setNodes, setEdges]);

  // 加载详情（编辑/查看，id!=null）：拉 info 回填元信息 + 画布（nodes/edges 由 rawData 还原）。
  // loading 初值在 state 声明算好（id!=null 即 true），effect 只做异步拉取——避免 effect 内同步 setState（见通用坑）。
  const [loading, setLoading] = useState(id != null);
  useEffect(() => {
    if (id == null) return;
    let cancelled = false;
    getProcessDefinitionInfo(id, version)
      .then((info) => {
        if (cancelled) return;
        setProcessKey(info.processKey ?? "");
        setName(info.processName ?? "");
        // 旧数据 processCategory 可能为空——按默认分类回填显示（保存时落 "default"）。
        setCategory(info.processCategory || DEFAULT_PROCESS_TYPE);
        setDescription(info.processDescription ?? "");
        const raw = info.rawData;
        const ns = nodesFromRaw(raw);
        const effNodes = ns.length > 0 ? ns : initialNodes;
        const effEdges = edgesFromRaw(raw, effNodes);
        const effName = info.processName ?? "";
        const effCat = info.processCategory || DEFAULT_PROCESS_TYPE;
        const effDesc = info.processDescription ?? "";
        const effFormId = info.globalFormBinding?.formId ?? "";
        const effFormVersion = info.globalFormBinding?.formVersion ?? "";
        setNodes(effNodes);
        setEdges(effEdges);
        setFormId(effFormId);
        setFormVersion(effFormVersion);
        // 列表页发布失败点「前往编辑修复」进入：加载完自动跑一次预校验标出全部问题（需 save 权）。
        if (autoValidate && !readOnly && canSave) {
          void validateProcessDefinition({
            id,
            processName: effName.trim(),
            processCategory: effCat.trim() || DEFAULT_PROCESS_TYPE,
            processDescription: effDesc.trim() || undefined,
            rawData: buildRawData(effNodes, effEdges),
            globalFormBinding: { formId: effFormId, formVersion: effFormVersion },
          })
            .then((res) => {
              if (!cancelled) setValidationResult(res);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (!cancelled) notifyApiError(err, "加载失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, version, autoValidate, readOnly, canSave, setNodes, setEdges]);

  // 构造 add/save 接口的完整请求体（保存 + 查看数据共用——查看数据看的就是接口真正发送的 body）。
  // 编辑态（id!=null）额外带 id，与 saveProcessDefinition 的入参一致；新建态无 id，与 addProcessDefinition 一致。
  function buildPayload() {
    return {
      ...(id != null ? { id } : {}),
      processName: name.trim(),
      processCategory: category.trim() || DEFAULT_PROCESS_TYPE,
      processDescription: description.trim() || undefined,
      rawData: buildRawData(nodes, edges),
      // 全局表单绑定：与 processName 同级（payload 顶层，不在 rawData 里）。
      globalFormBinding: { formId, formVersion },
    };
  }

  // 画布发布预校验（只读不落库）：主动调 POST /processDefinition/validate，展示全量错误/警告并标亮画布。
  async function runValidate() {
    if (validating) return;
    setValidating(true);
    try {
      const res = await validateProcessDefinition(buildPayload());
      setValidationResult(res);
      if (res.valid && res.warnings.length === 0) {
        toast.success("校验通过，可发布");
      } else if (res.valid) {
        toast.warning(`校验通过，但有 ${res.warnings.length} 项警告`);
      } else {
        toast.error(
          `发现 ${res.errors.length} 项错误${res.warnings.length > 0 ? `、${res.warnings.length} 项警告` : ""}`,
        );
      }
    } catch (err) {
      notifyApiError(err, "校验失败");
    } finally {
      setValidating(false);
    }
  }

  // 选中节点/连线并聚焦画布（大纲直达与校验定位共用）。
  const focusCanvasNode = useCallback(
    (nodeId: string, field: string | null = null) => {
      setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === nodeId })));
      setEdges((eds) => eds.map((e) => (e.selected ? { ...e, selected: false } : e)));
      setPaneActive(false);
      setHighlightField(field);
      setRightOpen(true);
      setTimeout(() => {
        void fitView({ nodes: [{ id: nodeId }], duration: 300, maxZoom: 1.15, padding: 0.8 });
      }, 30);
    },
    [setNodes, setEdges, fitView],
  );

  const focusCanvasEdge = useCallback(
    (edgeId: string, field: string | null = null) => {
      const targetEdge = edges.find((e) => e.id === edgeId);
      setNodes((nds) => nds.map((n) => (n.selected ? { ...n, selected: false } : n)));
      setEdges((eds) => eds.map((e) => ({ ...e, selected: e.id === edgeId })));
      setPaneActive(false);
      setHighlightField(field);
      setRightOpen(true);
      if (targetEdge) {
        setTimeout(() => {
          void fitView({
            nodes: [{ id: targetEdge.source }, { id: targetEdge.target }],
            duration: 300,
            maxZoom: 1.15,
            padding: 0.6,
          });
        }, 30);
      }
    },
    [edges, setNodes, setEdges, fitView],
  );

  // 点击校验条目定位：选中对应节点/连线并视角聚焦，右侧打开对应面板并高亮定位到出错字段。
  const locateIssue = useCallback(
    (issue: ProcessValidationIssue) => {
      setHighlightSeq((s) => s + 1);
      if (issue.scope === "NODE" && issue.targetId) {
        focusCanvasNode(issue.targetId, issue.field ?? null);
        return;
      }
      if (issue.scope === "EDGE" && issue.targetId) {
        focusCanvasEdge(issue.targetId, issue.field ?? null);
        return;
      }
      setNodes((nds) => nds.map((n) => (n.selected ? { ...n, selected: false } : n)));
      setEdges((eds) => eds.map((e) => (e.selected ? { ...e, selected: false } : e)));
      setPaneActive(true);
      setHighlightField(issue.field ?? null);
      setRightOpen(true);
    },
    [focusCanvasNode, focusCanvasEdge, setNodes, setEdges],
  );

  // 保存：id==null 新建（add，成功后留设计器并切 URL 为 ?design=newId）/ id!=null 修改（save，留在当前页）。
  async function save() {
    if (!name.trim()) {
      toast.error("请先在「流程配置」填写流程名称");
      setPaneActive(true); // 引导用户到流程配置
      setRightOpen(true);
      return;
    }
    setSaving(true);
    try {
      const payload = buildPayload();
      if (id == null) {
        const created = await addProcessDefinition(payload);
        if (created?.processKey) setProcessKey(created.processKey);
        toast.success("已创建");
        if (created?.id != null) onSaved?.(created.id);
      } else {
        const saved = await saveProcessDefinition({ ...payload, id });
        // 保存后再拉一次 info 接口回显最新只读元数据（如 processKey），失败时回退 save 响应值。
        const refreshed = await getProcessDefinitionInfo(id).catch(() => saved);
        setProcessKey(refreshed?.processKey ?? saved?.processKey ?? "");
        toast.success("已保存");
      }
    } catch (err) {
      notifyApiError(err, "保存失败");
    } finally {
      setSaving(false);
    }
  }

  // 单条连线校验：source/target 端口权限 + maxOut/maxIn + 自连 + 重复。
  // ignoreEdgeId=校验时排除的边（插入拆分/重连原边用）；extraNode=刚从面板拖入尚未落进 state 闭包的新节点。
  // 返回 null=允许；否则拒绝原因（onConnect/onReconnect/insertIntoEdge toast）。
  const checkLink = useCallback(
    (
      sourceId: string | null,
      targetId: string | null,
      ignoreEdgeId?: string,
      extraNode?: ProcessFlowNode,
    ): string | null => {
      if (!sourceId || !targetId) return "连线无效";
      if (sourceId === targetId) return "不能连接到自身";
      const findNode = (nid: string) =>
        (extraNode && extraNode.id === nid ? extraNode : undefined) ??
        nodes.find((n) => n.id === nid);
      const source = findNode(sourceId);
      const target = findNode(targetId);
      if (!source || !target) return "连线无效";
      const sMeta = PROCESS_NODE_REGISTRY[(source.type as ProcessNodeKind) ?? "serviceTask"];
      const tMeta = PROCESS_NODE_REGISTRY[(target.type as ProcessNodeKind) ?? "serviceTask"];
      if (!sMeta.source) return `「${sMeta.label}」不能作为连线起点`;
      if (!tMeta.target) return `「${tMeta.label}」不能作为连线终点`;
      const pool = edges.filter((e) => e.id !== ignoreEdgeId);
      if (pool.some((e) => e.source === sourceId && e.target === targetId))
        return "两节点间已存在连线";
      if (sMeta.maxOut != null && pool.filter((e) => e.source === sourceId).length >= sMeta.maxOut)
        return `「${sMeta.label}」最多引 ${sMeta.maxOut} 条线`;
      if (tMeta.maxIn != null && pool.filter((e) => e.target === targetId).length >= tMeta.maxIn)
        return `「${tMeta.label}」最多接入 ${tMeta.maxIn} 条线`;
      return null;
    },
    [nodes, edges],
  );

  // 拖拽连线期即时提示（非法目标不高亮）。
  const isValidConnection = useCallback(
    (conn: Edge | Connection) => checkLink(conn.source, conn.target) === null,
    [checkLink],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      const reason = checkLink(connection.source, connection.target);
      if (reason) {
        toast.info(reason);
        return;
      }
      if (!connection.source || !connection.target) return;
      const src = nodes.find((n) => n.id === connection.source);
      const tgt = nodes.find((n) => n.id === connection.target);
      const auto = src && tgt ? pickBestPorts(buildNodeBox(src), buildNodeBox(tgt)) : null;
      const chosenSrc = normalizePortSide(connection.sourceHandle);
      const chosenTgt = normalizePortSide(connection.targetHandle);
      const sourceHandle = chosenSrc ?? auto?.sourceSide;
      const targetHandle = chosenTgt ?? auto?.targetSide;
      // 用户显式挑了与自动推荐不同的锚点时标记 portLocked，后续拖动节点不强行覆盖其意图。
      const portLocked = Boolean(
        auto &&
          ((chosenSrc && chosenSrc !== auto.sourceSide) ||
            (chosenTgt && chosenTgt !== auto.targetSide)),
      );
      pushHistory();
      setEdges((eds) =>
        addEdge(
          createEdge(connection.source!, connection.target!, {
            ...(sourceHandle ? { sourceHandle } : {}),
            ...(targetHandle ? { targetHandle } : {}),
            ...(portLocked ? { data: { portLocked: true } } : {}),
          }),
          eds,
        ),
      );
    },
    [checkLink, nodes, pushHistory, setEdges],
  );

  // 拉线松手在目标节点本体上（未对准小锚点）时自动吸附并按最优端口连线，极大改善连线手感。
  const onConnectEnd = useCallback(
    (event: MouseEvent | TouchEvent, connectionState: FinalConnectionState) => {
      setIsConnecting(false);
      if (!editing || connectionState.isValid || !connectionState.fromNode) return;
      const point = "changedTouches" in event ? event.changedTouches[0] : event;
      if (!point) return;
      const nodeEl = document
        .elementsFromPoint(point.clientX, point.clientY)
        .find((el) => el.classList.contains("react-flow__node")) as HTMLElement | undefined;
      const hitNodeId = nodeEl?.dataset.id;
      if (!hitNodeId || hitNodeId === connectionState.fromNode.id) return;

      const fromId = connectionState.fromNode.id;
      const reason = checkLink(fromId, hitNodeId);
      if (reason) {
        toast.info(reason);
        return;
      }
      const src = nodes.find((n) => n.id === fromId);
      const tgt = nodes.find((n) => n.id === hitNodeId);
      const auto = src && tgt ? pickBestPorts(buildNodeBox(src), buildNodeBox(tgt)) : null;
      const fromSide = normalizePortSide(connectionState.fromHandle?.id);
      const sourceHandle = fromSide ?? auto?.sourceSide;
      const targetHandle = auto?.targetSide;
      const portLocked = Boolean(auto && fromSide && fromSide !== auto.sourceSide);
      pushHistory();
      setEdges((eds) =>
        addEdge(
          createEdge(fromId, hitNodeId, {
            ...(sourceHandle ? { sourceHandle } : {}),
            ...(targetHandle ? { targetHandle } : {}),
            ...(portLocked ? { data: { portLocked: true } } : {}),
          }),
          eds,
        ),
      );
    },
    [editing, checkLink, nodes, pushHistory, setEdges],
  );

  // 选中连线后拖动任一端点重连（换节点或换锚点，保留原边 label/条件配置，清空旧手动折点）。
  const onReconnect = useCallback(
    (oldEdge: Edge, newConn: Connection) => {
      if (!editing) return;
      const reason = checkLink(newConn.source, newConn.target, oldEdge.id);
      if (reason) {
        toast.info(reason);
        return;
      }
      const src = nodes.find((n) => n.id === newConn.source);
      const tgt = nodes.find((n) => n.id === newConn.target);
      const auto = src && tgt ? pickBestPorts(buildNodeBox(src), buildNodeBox(tgt)) : null;
      const sHandle = normalizePortSide(newConn.sourceHandle) ?? auto?.sourceSide ?? null;
      const tHandle = normalizePortSide(newConn.targetHandle) ?? auto?.targetSide ?? null;
      const locked = Boolean(
        auto &&
          ((sHandle && sHandle !== auto.sourceSide) || (tHandle && tHandle !== auto.targetSide)),
      );
      pushHistory();
      setEdges((eds) =>
        reconnectEdge(oldEdge, { ...newConn, sourceHandle: sHandle, targetHandle: tHandle }, eds).map((e) => {
          if (e.source !== newConn.source || e.target !== newConn.target) return e;
          const prevData = (oldEdge.data ?? {}) as ProcessEdgeData;
          return {
            ...e,
            id: `e_${newConn.source}_${newConn.target}`,
            data: {
              ...prevData,
              portLocked: locked || undefined,
              waypoints: undefined,
            },
          };
        }),
      );
    },
    [editing, checkLink, nodes, pushHistory, setEdges],
  );

  // 手动拖动正交线中间段微调走线（传 undefined 即重置为自动避障路由）。
  const updateEdgeWaypoints = useCallback(
    (edgeId: string, waypoints: Point[] | undefined) => {
      setEdges((eds) =>
        eds.map((e) =>
          e.id === edgeId
            ? {
                ...e,
                data: {
                  ...e.data,
                  waypoints,
                  ...(waypoints === undefined ? { portLocked: undefined } : {}),
                },
              }
            : e,
        ),
      );
    },
    [setEdges],
  );

  // 是否可插入连线中间（有进有出的节点：任务/网关；start/end 自动排除）。
  const canInsertKind = useCallback(
    (kind: ProcessNodeKind) => {
      const meta = PROCESS_NODE_REGISTRY[kind];
      return meta.target && meta.source;
    },
    [],
  );

  // 把 nodeId 插入 edgeId 中间：A→B 拆成 A→nodeId（保留原边 label/data 等语义）→ nodeId→B。
  // overrideNodes：顺延下游节点后传入最新节点列表，避免闭包读取顺延前旧坐标导致选口偏差。
  const insertIntoEdge = useCallback(
    (nodeId: string, edgeId: string, droppedNode?: ProcessFlowNode, overrideNodes?: ProcessFlowNode[]) => {
      const edge = getEdge(edgeId);
      if (!edge) return;
      const nodePool = overrideNodes ?? nodes;
      const node = droppedNode ?? nodePool.find((n) => n.id === nodeId);
      if (!node) return;
      if (!canInsertKind((node.type as ProcessNodeKind) ?? "serviceTask")) {
        toast.info("开始/结束节点不能插入连线中间");
        return;
      }
      const r1 = checkLink(edge.source, nodeId, edgeId, droppedNode);
      const r2 = checkLink(nodeId, edge.target, edgeId, droppedNode);
      if (r1 || r2) {
        toast.info(r1 ?? r2 ?? "无法插入");
        return;
      }
      setEdges((eds) =>
        eds.flatMap((e) => {
          if (e.id !== edgeId) return [e];
          const src = nodePool.find((n) => n.id === e.source);
          const tgt = nodePool.find((n) => n.id === e.target);
          const p1 = src ? pickBestPorts(buildNodeBox(src), buildNodeBox(node)) : null;
          const p2 = tgt ? pickBestPorts(buildNodeBox(node), buildNodeBox(tgt)) : null;
          return [
            {
              ...e,
              id: `e_${e.source}_${nodeId}`,
              target: nodeId,
              sourceHandle: p1?.sourceSide ?? e.sourceHandle,
              targetHandle: p1?.targetSide ?? e.targetHandle,
              data: { ...e.data, portLocked: undefined, waypoints: undefined },
            },
            createEdge(nodeId, e.target, {
              ...(p2 ? { sourceHandle: p2.sourceSide, targetHandle: p2.targetSide } : {}),
            }),
          ];
        }),
      );
      toast.success(`已插入「${node.data.label}」`);
    },
    [getEdge, nodes, canInsertKind, checkLink, setEdges],
  );

  // 拖动结束重排未锁定连线的智能端口，并清理直接关联移动节点的陈旧手动折点。
  const reflowEdgePorts = useCallback(
    (moved: ProcessFlowNode[]) => {
      const movedIds = new Set(moved.map((m) => m.id));
      setEdges((eds) => {
        const byId = new Map(nodes.map((n) => [n.id, n]));
        for (const m of moved) byId.set(m.id, m);
        let changed = false;
        const next = eds.map((e) => {
          const { sourceHandle, targetHandle } = resolveEdgePorts(e, byId);
          const sNext = sourceHandle ?? null;
          const tNext = targetHandle ?? null;
          const touchesMoved = movedIds.has(e.source) || movedIds.has(e.target);
          const hasStaleWp =
            touchesMoved && Array.isArray((e.data as ProcessEdgeData | undefined)?.waypoints);
          if (
            (e.sourceHandle ?? null) === sNext &&
            (e.targetHandle ?? null) === tNext &&
            !hasStaleWp
          ) {
            return e;
          }
          changed = true;
          return {
            ...e,
            sourceHandle: sNext,
            targetHandle: tNext,
            ...(hasStaleWp ? { data: { ...e.data, waypoints: undefined } } : {}),
          };
        });
        return changed ? next : eds;
      });
    },
    [nodes, setEdges],
  );

  // ===== 一键整理布局（ELK layered 正交分层，方向 RIGHT）=====
  // 动态 import 懒加载 elkjs，不进首屏 bundle；整理前压入统一撤销栈，整理后重排四向智能端口 + 清空旧手动折点 + fitView。
  async function autoLayout() {
    if (layouting) return;
    setLayouting(true);
    try {
      const laidOut = await layoutProcessGraph(nodes, edges);
      pushHistory();
      setNodes(laidOut);
      // 端口按新坐标重排，并清空旧手动折点/锁口。
      const byId = new Map(laidOut.map((n) => [n.id, n]));
      setEdges((eds) =>
        eds.map((e) => {
          const clean = { ...e, data: { ...e.data, portLocked: undefined, waypoints: undefined } };
          const { sourceHandle, targetHandle } = resolveEdgePorts(clean, byId);
          return { ...clean, sourceHandle: sourceHandle ?? null, targetHandle: targetHandle ?? null };
        }),
      );
      setTimeout(() => fitView({ padding: 0.2, duration: 300 }), 50);
      toast.success("已自动整理布局，可点撤销还原");
    } catch {
      toast.error("自动整理失败");
    } finally {
      setLayouting(false);
    }
  }

  // 多选节点与单选节点（多选时隐藏单节点属性面板与 NodeToolbar，改为显示顶部对齐微条）。
  const selectedNodes = useMemo(
    () => (editing ? nodes.filter((n) => n.selected) : nodes.filter((n) => n.selected).slice(0, 1)),
    [editing, nodes],
  );
  const singleSelectedId = selectedNodes.length === 1 ? selectedNodes[0].id : null;
  const selectedNode = selectedNodes.length === 1 ? selectedNodes[0] : undefined;

  const nodeOutCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of edges) map.set(e.source, (map.get(e.source) ?? 0) + 1);
    return map;
  }, [edges]);

  // 开始节点 id（按 type=startEvent 找，不写死 "start"——rawData 回填的老流程开始节点 id 未必是 start）。
  const startNodeId = useMemo(() => nodes.find((n) => n.type === "startEvent")?.id ?? null, [nodes]);

  // 开始节点 ↔ 申请节点（id=applyNode）双向同步：表单权限（inheritMainForm/fieldPermissions）与发起抄送配置。
  // 改任一节点的受控字段就镜像到另一节点（存在才同步）；其它字段与普通用户任务一律不同步。
  const FORM_CONFIG_KEYS = ["inheritMainForm", "fieldPermissions"] as const;
  const COPY_POOL_KEYS = ["copyScope", "copyPool"] as const;
  function updateSelected(patch: Partial<ProcessNodeData>) {
    if (!selectedNode) return;
    const isStart = selectedNode.type === "startEvent";
    const isApply = selectedNode.id === APPLY_NODE.nodeId;
    const syncTargetId = isStart ? APPLY_NODE.nodeId : isApply ? startNodeId : null;
    const isFormConfig = FORM_CONFIG_KEYS.some((k) => k in patch);
    const isCopyConfig =
      "allowCopy" in patch ||
      "actionButtons" in patch ||
      COPY_POOL_KEYS.some((k) => k in patch);
    const shouldSync = syncTargetId != null && (isFormConfig || isCopyConfig);
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === selectedNode.id) return { ...n, data: { ...n.data, ...patch } };
        if (shouldSync && n.id === syncTargetId) {
          const sub: Partial<ProcessNodeData> = {};
          if ("inheritMainForm" in patch) sub.inheritMainForm = patch.inheritMainForm;
          if ("fieldPermissions" in patch) sub.fieldPermissions = patch.fieldPermissions;

          if (isStart && "allowCopy" in patch) {
            const btns = parseCsvIds(n.data.actionButtons);
            const hasCopy = btns.includes("copy");
            if (patch.allowCopy && !hasCopy) {
              sub.actionButtons = [...btns, "copy"].join(",");
            } else if (!patch.allowCopy && hasCopy) {
              sub.actionButtons = btns.filter((b) => b !== "copy").join(",");
              sub.copyScope = undefined;
              sub.copyPool = undefined;
            }
          }
          if (isApply && "actionButtons" in patch) {
            const nextHasCopy = parseCsvIds(patch.actionButtons).includes("copy");
            sub.allowCopy = nextHasCopy;
            if (!nextHasCopy) {
              sub.copyScope = undefined;
              sub.copyPool = undefined;
            }
          }
          if ("copyScope" in patch) sub.copyScope = patch.copyScope;
          if ("copyPool" in patch) sub.copyPool = cloneCandidatePool(patch.copyPool);
          return Object.keys(sub).length > 0 ? { ...n, data: { ...n.data, ...sub } } : n;
        }
        return n;
      }),
    );
  }

  // 节点名称失焦：空则回退类型默认名（label 是画布/配置共用显示，留空会只剩类型标签）。
  function blurNodeLabel() {
    if (!selectedNode) return;
    if (!(selectedNode.data.label ?? "").trim()) {
      const meta = PROCESS_NODE_REGISTRY[(selectedNode.type as ProcessNodeKind) ?? "serviceTask"];
      updateSelected({ label: meta.label });
    }
  }

  // 选中连线（单选），属性面板编辑它。与节点互斥：点节点/空白时 React Flow 会清掉 edge 选中。
  const selectedEdge = useMemo(() => edges.find((e) => e.selected), [edges]);

  // 更新选中连线的 label（原生字段，线上渲染）/ data（业务字段）。
  // label 双写：既走 React Flow 原生 edge.label（画布渲染），也同步一份 edge.data.label（后端统一从 data 读）。
  // 排他网关出边的「是否默认分支」是单选：把某边设为默认时，同源其它出边的 isDefault 一并清掉。
  function updateSelectedEdge(patch: { label?: string; data?: Partial<ProcessEdgeData> }) {
    if (!selectedEdge) return;
    const settingDefault = patch.data?.isDefault === true;
    setEdges((eds) =>
      eds.map((e) => {
        if (e.id === selectedEdge.id) {
          return {
            ...e,
            ...(patch.label !== undefined ? { label: patch.label === "" ? undefined : patch.label } : {}),
            // label 与 data 合并：patch.data 优先，label 同步进 data.label（空则置 undefined）。
            ...((patch.data !== undefined || patch.label !== undefined)
              ? {
                  data: {
                    ...e.data,
                    ...patch.data,
                    ...(patch.label !== undefined
                      ? { label: patch.label === "" ? undefined : patch.label }
                      : {}),
                  },
                }
              : {}),
          };
        }
        // 同一排他网关的其它出边：新默认产生时取消其默认。
        if (settingDefault && e.source === selectedEdge.source && e.data?.isDefault === true) {
          return { ...e, data: { ...e.data, isDefault: false } };
        }
        return e;
      }),
    );
  }

  // 统一删除节点逻辑（右键菜单与 NodeToolbar 共用）：单进单出自动安全桥接（校验防重边 + 保留原条件 data）。
  const deleteNode = useCallback(
    (nodeId: string, opts?: { allowUnique?: boolean }) => {
      const target = nodesRef.current.find((n) => n.id === nodeId);
      if (!target) return;
      const meta = PROCESS_NODE_REGISTRY[(target.type as ProcessNodeKind) ?? "serviceTask"];
      if (!opts?.allowUnique && meta.unique) return;
      pushHistory();
      setEdges((eds) => {
        const ins = eds.filter((e) => e.target === nodeId);
        const outs = eds.filter((e) => e.source === nodeId);
        const rest = eds.filter((e) => e.source !== nodeId && e.target !== nodeId);
        if (ins.length === 1 && outs.length === 1) {
          const inEdge = ins[0];
          const outEdge = outs[0];
          const alreadyLinked = rest.some(
            (e) => e.source === inEdge.source && e.target === outEdge.target,
          );
          if (inEdge.source !== outEdge.target && !alreadyLinked) {
            const cleanData = inEdge.data
              ? { ...structuredClone(inEdge.data), waypoints: undefined, portLocked: undefined }
              : undefined;
            const bridge = createEdge(inEdge.source, outEdge.target, {
              ...(inEdge.label != null ? { label: inEdge.label } : {}),
              ...(cleanData ? { data: cleanData } : {}),
            });
            const byId = new Map(nodesRef.current.map((n) => [n.id, n]));
            const ports = resolveEdgePorts(bridge, byId);
            rest.push({
              ...bridge,
              sourceHandle: ports.sourceHandle ?? null,
              targetHandle: ports.targetHandle ?? null,
            });
          }
        }
        return rest;
      });
      setNodes((nds) => nds.filter((n) => n.id !== nodeId));
      toast.success(`已删除「${target.data.label || meta.label}」`);
    },
    [pushHistory, setEdges, setNodes],
  );

  // 直接操纵：行内改名 / 复制 / + 插入或追加
  const onStartRename = useCallback((nodeId: string) => {
    setEditingNodeId(nodeId);
  }, []);

  const onCommitRename = useCallback(
    (nodeId: string, rawLabel: string) => {
      const target = nodesRef.current.find((n) => n.id === nodeId);
      if (target) {
        const meta = PROCESS_NODE_REGISTRY[(target.type as ProcessNodeKind) ?? "serviceTask"];
        const nextLabel = rawLabel || meta.label;
        if (target.data.label !== nextLabel) {
          pushHistory();
          setNodes((nds) =>
            nds.map((n) =>
              n.id === nodeId ? { ...n, data: { ...n.data, label: nextLabel } } : n,
            ),
          );
        }
      }
      setEditingNodeId(null);
    },
    [pushHistory, setNodes],
  );

  const onCancelRename = useCallback(() => {
    setEditingNodeId(null);
  }, []);

  const onDuplicateNode = useCallback(
    (nodeId: string) => {
      const orig = nodesRef.current.find((n) => n.id === nodeId);
      if (!orig) return;
      const meta = PROCESS_NODE_REGISTRY[(orig.type as ProcessNodeKind) ?? "serviceTask"];
      if (meta.unique || orig.id === APPLY_NODE.nodeId) return;
      pushHistory();
      const s = nodeSizeFor(orig);
      const cleanData = Object.fromEntries(
        Object.entries(orig.data).filter(([k]) => !k.startsWith("__")),
      ) as ProcessNodeData;
      const copy: ProcessFlowNode = {
        id: `n_${newNodeIdSuffix()}`,
        type: orig.type,
        position: { x: orig.position.x + 36, y: orig.position.y + s.h + 44 },
        selected: true,
        data: { ...structuredClone(cleanData), label: `${orig.data.label || meta.label} 副本` },
      };
      setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), copy]);
      setPaneActive(false);
      toast.success(`已复制「${orig.data.label || meta.label}」`);
    },
    [pushHistory, setNodes],
  );

  const onDeleteNode = useCallback(
    (nodeId: string) => deleteNode(nodeId),
    [deleteNode],
  );

  const onOpenEdgeInsert = useCallback(
    (edgeId: string, clientX: number, clientY: number) => {
      setPickerMenu((prev) => {
        if (prev?.kind === "edge-insert" && prev.targetId === edgeId) return null;
        return {
          kind: "edge-insert",
          targetId: edgeId,
          x: Math.min(clientX + 10, window.innerWidth - 176),
          y: Math.min(clientY + 10, window.innerHeight - 280),
        };
      });
    },
    [],
  );

  const onOpenNodeAppend = useCallback(
    (nodeId: string, clientX: number, clientY: number) => {
      setPickerMenu((prev) => {
        if (prev?.kind === "node-append" && prev.targetId === nodeId) return null;
        return {
          kind: "node-append",
          targetId: nodeId,
          x: Math.min(clientX + 10, window.innerWidth - 176),
          y: Math.min(clientY + 10, window.innerHeight - 280),
        };
      });
    },
    [],
  );

  const onWaypointsDragStart = useCallback(() => {
    pushHistory();
  }, [pushHistory]);

  const alignSelected = useCallback(
    (kind: "left" | "centerX" | "top" | "centerY" | "distributeX") => {
      if (selectedNodes.length < 2) return;
      pushHistory();
      const items = selectedNodes.map((n) => {
        const s = nodeSizeFor(n);
        return { id: n.id, x: n.position.x, y: n.position.y, w: s.w, h: s.h, cx: n.position.x + s.w / 2, cy: n.position.y + s.h / 2 };
      });
      const nextPos = new Map<string, { x: number; y: number }>();
      if (kind === "left") {
        const minX = Math.min(...items.map((i) => i.x));
        items.forEach((i) => nextPos.set(i.id, { x: Math.round(minX), y: i.y }));
      } else if (kind === "centerX") {
        const avgCx = items.reduce((sum, i) => sum + i.cx, 0) / items.length;
        items.forEach((i) => nextPos.set(i.id, { x: Math.round(avgCx - i.w / 2), y: i.y }));
      } else if (kind === "top") {
        const minY = Math.min(...items.map((i) => i.y));
        items.forEach((i) => nextPos.set(i.id, { x: i.x, y: Math.round(minY) }));
      } else if (kind === "centerY") {
        const avgCy = items.reduce((sum, i) => sum + i.cy, 0) / items.length;
        items.forEach((i) => nextPos.set(i.id, { x: i.x, y: Math.round(avgCy - i.h / 2) }));
      } else if (kind === "distributeX" && items.length >= 3) {
        const sorted = [...items].sort((a, b) => a.cx - b.cx);
        const first = sorted[0].cx;
        const last = sorted[sorted.length - 1].cx;
        const step = (last - first) / (sorted.length - 1);
        sorted.forEach((item, idx) => {
          nextPos.set(item.id, { x: Math.round(first + step * idx - item.w / 2), y: item.y });
        });
      }
      if (nextPos.size === 0) return;
      const nextNodes = nodes.map((n) => {
        const p = nextPos.get(n.id);
        return p ? { ...n, position: p } : n;
      });
      setNodes(nextNodes);
      const byId = new Map(nextNodes.map((n) => [n.id, n]));
      setEdges((eds) =>
        eds.map((e) => {
          if (!nextPos.has(e.source) && !nextPos.has(e.target)) return e;
          const ports = resolveEdgePorts(e, byId);
          return {
            ...e,
            sourceHandle: ports.sourceHandle ?? null,
            targetHandle: ports.targetHandle ?? null,
            data: e.data ? { ...e.data, waypoints: undefined } : undefined,
          };
        }),
      );
    },
    [selectedNodes, nodes, pushHistory, setNodes, setEdges],
  );

  const deleteSelectedNodes = useCallback(() => {
    const deletable = selectedNodes.filter(
      (n) => !PROCESS_NODE_REGISTRY[(n.type as ProcessNodeKind) ?? "serviceTask"]?.unique,
    );
    if (deletable.length === 0) return;
    pushHistory();
    const delSet = new Set(deletable.map((n) => n.id));
    setNodes((nds) => nds.filter((n) => !delSet.has(n.id)));
    setEdges((eds) => eds.filter((e) => !delSet.has(e.source) && !delSet.has(e.target)));
    toast.success(`已删除 ${deletable.length} 个节点`);
  }, [selectedNodes, pushHistory, setNodes, setEdges]);

  // 节点右键 → 打开菜单（回调来自 nodes.tsx 的模块级 handler）。
  useEffect(() => {
    processNodeContextHandler.current = (nodeId, e) => {
      if (!editing) return;
      setMenu({ nodeId, x: e.clientX, y: e.clientY });
    };
    return () => {
      processNodeContextHandler.current = null;
    };
  }, [editing]);

  // 运行/查看态禁删；编辑态键盘删除补记撤销快照，拖动节点时执行中心/边缘对齐磁吸并绘制辅助线。
  const handleNodesChange = useCallback(
    (changes: NodeChange<ProcessFlowNode>[]) => {
      if (!editing) {
        onNodesChange(changes.filter((c) => c.type !== "remove"));
        return;
      }
      if (changes.some((c) => c.type === "remove")) pushHistory();
      const { changes: snapped, lines } = applyHelperSnap(changes, nodes);
      const hasDrag = changes.some((c) => c.type === "position" && c.dragging === true);
      if (hasDrag) setHelperLines(lines);
      onNodesChange(snapped);
    },
    [editing, nodes, pushHistory, onNodesChange],
  );

  // 编辑态键盘删除连线同样补记撤销快照。
  const handleEdgesChange = useCallback(
    (changes: EdgeChange<Edge>[]) => {
      if (!editing) {
        onEdgesChange(changes.filter((c) => c.type !== "remove"));
        return;
      }
      if (changes.some((c) => c.type === "remove")) pushHistory();
      onEdgesChange(changes);
    },
    [editing, pushHistory, onEdgesChange],
  );

  // 预校验标错/警告的节点与连线集合（用于画布视觉提示，保存前 __ 前缀自动剥离）。
  const validationSets = useMemo(() => {
    const errorNodes = new Set<string>();
    const warningNodes = new Set<string>();
    const errorEdges = new Set<string>();
    const warningEdges = new Set<string>();
    if (!validationResult) return { errorNodes, warningNodes, errorEdges, warningEdges };
    for (const i of validationResult.errors) {
      if (i.scope === "NODE" && i.targetId) errorNodes.add(i.targetId);
      if (i.scope === "EDGE" && i.targetId) errorEdges.add(i.targetId);
    }
    for (const i of validationResult.warnings) {
      if (i.scope === "NODE" && i.targetId) warningNodes.add(i.targetId);
      if (i.scope === "EDGE" && i.targetId) warningEdges.add(i.targetId);
    }
    return { errorNodes, warningNodes, errorEdges, warningEdges };
  }, [validationResult]);

  // 画布节点：注入模拟运行高亮 __active 与预校验 __error / __warning（均 __ 前缀，保存前 stripNode 剥离）。
  const simNodes = useMemo(() => {
    const active = sim ? new Set(sim.activeIds) : null;
    const hasVal =
      validationSets.errorNodes.size > 0 || validationSets.warningNodes.size > 0;
    if (!active && !hasVal) return nodes;
    return nodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        ...(active ? { __active: active.has(n.id) } : {}),
        ...(validationSets.errorNodes.has(n.id) ? { __error: true } : {}),
        ...(validationSets.warningNodes.has(n.id) ? { __warning: true } : {}),
      },
    }));
  }, [nodes, sim, validationSets]);

  const startSim = useCallback(() => {
    setSim({ running: true, runKey: Date.now(), activeIds: [] });
    setRightOpen(true);
  }, []);
  const stopSim = useCallback(() => setSim(null), []);
  const simStep = useCallback((ids: string[]) => setSim((s) => (s ? { ...s, activeIds: ids } : s)), []);
  const simFinish = useCallback(() => setSim((s) => (s ? { ...s, running: false } : s)), []);

  // 节点面板项：拖拽起始，把 kind 写入 dataTransfer（申请节点预设用专属标识 __applyNode）。
  function onDragStart(e: React.DragEvent, kind: string) {
    e.dataTransfer.setData("application/process-node", kind);
    e.dataTransfer.effectAllowed = "move";
  }

  // 画布内拖动节点：检测指针是否压在某 edge 热区上（排除自身已相连的边），命中则高亮提示「松手插入」。
  // event 为原生 MouseEvent | TouchEvent（非 React 事件），取 clientX/Y 需兼容触摸。
  const onNodeDrag = useCallback(
    (event: MouseEvent | TouchEvent, node: Node) => {
      if (!editing || !canInsertKind((node.type as ProcessNodeKind) ?? "serviceTask")) {
        if (hoverEdgeId) setHoverEdgeId(null);
        return;
      }
      const point = "touches" in event ? event.touches[0] : event;
      if (!point) return;
      const rawId = hitEdgeIdAt(point.clientX, point.clientY);
      const hitEdge = rawId ? getEdge(rawId) : undefined;
      // 不能插入到与自身直接相连的边上
      const id =
        hitEdge && hitEdge.source !== node.id && hitEdge.target !== node.id ? rawId : null;
      setHoverEdgeId((prev) => (prev === id ? prev : id));
    },
    [editing, canInsertKind, hoverEdgeId, getEdge],
  );

  const onNodeDragStart = useCallback(() => {
    if (!editing) return;
    dragSnapRef.current = cloneSnapshot(nodesRef.current, edgesRef.current);
  }, [editing]);

  // 拖动结束：清空辅助对齐线；压着 edge 松手 → 插入该 edge 中间；否则普通落点。结束后重排未锁定连线端口。
  const onNodeDragStop = useCallback(
    (_event: MouseEvent | TouchEvent, node: Node, dragged: Node[]) => {
      setHelperLines({});
      if (!editing) return;
      if (dragSnapRef.current) {
        const snap = dragSnapRef.current;
        dragSnapRef.current = null;
        const moved = snap.nodes.some((old) => {
          const cur = nodesRef.current.find((n) => n.id === old.id);
          return cur && (cur.position.x !== old.position.x || cur.position.y !== old.position.y);
        });
        if (moved || hoverEdgeId) pushHistory(snap);
      }
      const edgeId = hoverEdgeId;
      setHoverEdgeId(null);
      if (edgeId) insertIntoEdge(node.id, edgeId);
      reflowEdgePorts((dragged.length > 0 ? dragged : [node]) as ProcessFlowNode[]);
    },
    [editing, hoverEdgeId, pushHistory, insertIntoEdge, reflowEdgePorts],
  );

  // 拖入画布：换算屏幕坐标→画布坐标。落在某 edge 热区上则插入该线中间，否则普通放置。
  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setHoverEdgeId(null);
      if (!editing) return;
      const kind = e.dataTransfer.getData("application/process-node");
      const cursor = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const centerPos = (type: ProcessNodeKind) => {
        const s = nodeSizeFor({ id: "", type, position: cursor, data: { label: "" } });
        return { x: Math.round(cursor.x - s.w / 2), y: Math.round(cursor.y - s.h / 2) };
      };

      // 申请节点预设：固定 id=applyNode（全图唯一），落库 type=userTask + 预置申请人自审配置。
      // 若画布已存在 startEvent，初始镜像其表单权限与发起抄送配置。
      if (kind === APPLY_NODE.kind) {
        if (nodes.some((n) => n.id === APPLY_NODE.nodeId)) {
          toast.info(`「${APPLY_NODE.label}」已存在，唯一`);
          return;
        }
        const startNode = nodes.find((n) => n.type === "startEvent");
        const mirroredCopy = startNode?.data.allowCopy === true;
        const applyData: ProcessNodeData = {
          label: APPLY_NODE.nodeLabel,
          ...APPLY_NODE.data,
          ...(startNode?.data.inheritMainForm !== undefined
            ? { inheritMainForm: startNode.data.inheritMainForm }
            : {}),
          ...(startNode?.data.fieldPermissions !== undefined
            ? { fieldPermissions: startNode.data.fieldPermissions }
            : {}),
          ...(mirroredCopy
            ? {
                actionButtons: [...parseCsvIds(APPLY_NODE.data.actionButtons), "copy"].join(","),
                copyScope: startNode.data.copyScope ?? "all",
                copyPool: cloneCandidatePool(startNode.data.copyPool),
              }
            : {}),
        };
        pushHistory();
        const node: ProcessFlowNode = {
          id: APPLY_NODE.nodeId,
          type: "userTask",
          position: centerPos("userTask"),
          data: applyData,
        };
        setNodes((nds) => nds.concat(node));
        const edgeId = hitEdgeIdAt(e.clientX, e.clientY);
        if (edgeId) insertIntoEdge(node.id, edgeId, node);
        return;
      }

      const meta = PROCESS_NODE_REGISTRY[kind as ProcessNodeKind];
      if (!meta) return;
      if (meta.unique && nodes.some((n) => n.type === kind)) {
        toast.info(`「${meta.label}」节点已存在，唯一`);
        return;
      }
      pushHistory();
      const node: ProcessFlowNode = {
        // 节点 id：n_ 前缀（字母开头）+ newNodeIdSuffix（NCName；http 内网非安全上下文时 crypto.randomUUID 不可用，走兜底）。
        id: `n_${newNodeIdSuffix()}`,
        type: kind as ProcessNodeKind,
        position: centerPos(kind as ProcessNodeKind),
        // 默认名=类型标签+下一个同类序号（用户任务2）；新建 userTask 默认预填指定+单人审批+「通过」操作按钮（与发布强校验对齐）。
        data: defaultNodeData(kind as ProcessNodeKind, nodes),
      };
      setNodes((nds) => nds.concat(node));
      // 落点压着连线 → 插入该线中间（仅任务/网关类）。传入新建节点——闭包 nodes 还是上一帧的。
      const edgeId = hitEdgeIdAt(e.clientX, e.clientY);
      if (edgeId && canInsertKind(kind as ProcessNodeKind)) insertIntoEdge(node.id, edgeId, node);
    },
    [editing, nodes, screenToFlowPosition, pushHistory, setNodes, canInsertKind, insertIntoEdge],
  );

  // 从左栏拖节点经过画布连线时同样高亮命中边，松手即可插入。
  const onDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (!editing) return;
      const id = hitEdgeIdAt(e.clientX, e.clientY);
      setHoverEdgeId((prev) => (prev === id ? prev : id));
    },
    [editing],
  );

  const onDragLeave = useCallback((e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as globalThis.Node | null)) return;
    setHoverEdgeId(null);
  }, []);

  const isDark = useIsDark();
  const colors = useMemo(() => edgeColors(isDark), [isDark]);

  // ===== 悬停/选中聚焦（focus mode）=====
  // 悬停优先于选中；拉线、拖压插线、打开插入菜单时暂停聚焦压暗。
  const focusSets = useMemo(() => {
    if (isConnecting || hoverEdgeId || activeInsertEdgeId) return null;
    const target =
      hoverFocus ??
      (edgeHoverId
        ? { kind: "edge" as const, id: edgeHoverId }
        : selectedNode
          ? { kind: "node" as const, id: selectedNode.id }
          : selectedEdge
            ? { kind: "edge" as const, id: selectedEdge.id }
            : null);
    if (!target) return null;
    if (target.kind === "edge") {
      const e = edges.find((x) => x.id === target.id);
      if (!e) return null;
      return { nodes: new Set([e.source, e.target]), edges: new Set([e.id]) };
    }
    const rel = edges.filter((x) => x.source === target.id || x.target === target.id);
    return {
      nodes: new Set([target.id, ...rel.flatMap((x) => [x.source, x.target])]),
      edges: new Set(rel.map((x) => x.id)),
    };
  }, [isConnecting, hoverEdgeId, activeInsertEdgeId, hoverFocus, edgeHoverId, selectedNode, selectedEdge, edges]);

  // 边显示态：统一走共享 applyEdgeVisual（优先级：拖入高亮 > 选中/展开菜单 > 校验错误 > 校验警告 > 悬停 > 默认分支 > 常态）。
  const displayEdges = useMemo(
    () =>
      edges.map((e) => {
        const dimCls = focusSets != null && !focusSets.edges.has(e.id) ? "flow-focus-dim" : undefined;
        if (e.id === hoverEdgeId) return applyEdgeVisual(e, "hover-insert", colors, dimCls);
        if (e.selected || e.id === activeInsertEdgeId) {
          return applyEdgeVisual(e, "selected", colors, dimCls);
        }
        if (validationSets.errorEdges.has(e.id)) return applyEdgeVisual(e, "error", colors, dimCls);
        if (validationSets.warningEdges.has(e.id)) return applyEdgeVisual(e, "warning", colors, dimCls);
        if (e.id === edgeHoverId) return applyEdgeVisual(e, "selected", colors, dimCls);
        if (e.data?.isDefault === true) return applyEdgeVisual(e, "default", colors, dimCls);
        return applyEdgeVisual(e, "base", colors, dimCls);
      }),
    [edges, hoverEdgeId, edgeHoverId, activeInsertEdgeId, colors, focusSets, validationSets],
  );

  // 点击校验条目后，把右侧属性面板中匹配 data-validation-field 的控件平滑滚入视野（含 rightOpen 依赖，确保收起态点开后也能定位）。
  useEffect(() => {
    if (!rightOpen || !highlightField || !rightPanelRef.current) return;
    const el = rightPanelRef.current.querySelector(
      `[data-validation-field="${CSS.escape(highlightField)}"]`,
    );
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [rightOpen, highlightField, highlightSeq, selectedNode?.id, selectedEdge?.id, paneActive]);

  // 连线友好名：优先读边标签，否则回退「源节点 → 目标节点」（校验列表与状态铭牌共用）。
  const edgeDisplayName = useCallback(
    (edge: Edge) => {
      if (typeof edge.label === "string" && edge.label.trim()) return edge.label.trim();
      const sLabel = nodes.find((n) => n.id === edge.source)?.data.label || edge.source;
      const tLabel = nodes.find((n) => n.id === edge.target)?.data.label || edge.target;
      return `${sLabel} → ${tLabel}`;
    },
    [nodes],
  );

  // 校验列表目标友好名：连线无名称时展示「源节点名 → 目标节点名」，节点读实时 label。
  const issueTargetDisplay = useCallback(
    (issue: ProcessValidationIssue): string | undefined => {
      if (issue.scope === "NODE" && issue.targetId) {
        return nodes.find((n) => n.id === issue.targetId)?.data.label || issue.targetName || issue.targetId;
      }
      if (issue.scope === "EDGE" && issue.targetId) {
        const edge = edges.find((e) => e.id === issue.targetId);
        return edge ? edgeDisplayName(edge) : issue.targetName || issue.targetId;
      }
      return undefined;
    },
    [nodes, edges, edgeDisplayName],
  );

  // 节点聚焦 dim 注入（无聚焦时原样返回，避免无意义重渲染）。
  const displayNodes = useMemo(() => {
    if (!focusSets) return simNodes;
    return simNodes.map((n) =>
      focusSets.nodes.has(n.id) ? n : { ...n, className: cn(n.className, "flow-focus-dim") },
    );
  }, [simNodes, focusSets]);

  // 批量计算全部边的正交避障路径（含同侧分槽与平行分轨），通过 FlowRouteContext 一次注入所有 ProcessEdge。
  const canvasBgCss = useMemo(() => canvasBackdropColor(isDark), [isDark]);
  const edgeRoutes = useMemo(() => computeEdgeRoutes(nodes, edges), [nodes, edges]);
  const handlePickerOption = useCallback(
    (kind: ProcessNodeKind) => {
      if (!pickerMenu) return;
      const sz = nodeSizeFor({ id: "", type: kind, position: { x: 0, y: 0 }, data: { label: "" } });
      const newId = `n_${newNodeIdSuffix()}`;

      if (pickerMenu.kind === "edge-insert") {
        const edge = edgesRef.current.find((e) => e.id === pickerMenu.targetId);
        const route = edgeRoutes.get(pickerMenu.targetId);
        if (!edge || !route) {
          setPickerMenu(null);
          return;
        }
        const srcNode = nodesRef.current.find((n) => n.id === edge.source);
        const srcRight = srcNode
          ? srcNode.position.x + nodeSizeFor(srcNode).w
          : route.labelX;
        const midX = Math.max(route.labelX, srcRight + sz.w / 2 + 44);
        const midY = route.labelY;
        const newNode: ProcessFlowNode = {
          id: newId,
          type: kind,
          position: { x: Math.round(midX - sz.w / 2), y: Math.round(midY - sz.h / 2) },
          selected: true,
          data: defaultNodeData(kind, nodesRef.current),
        };
        if (!canInsertKind(kind)) return;
        const r1 = checkLink(edge.source, newId, edge.id, newNode);
        const r2 = checkLink(newId, edge.target, edge.id, newNode);
        if (r1 || r2) {
          toast.info(r1 ?? r2 ?? "无法插入");
          return;
        }
        pushHistory();
        const shiftX = sz.w + 72;
        const nextNodes: ProcessFlowNode[] = [
          ...nodesRef.current.map((n) => {
            const ns = nodeSizeFor(n);
            const nCx = n.position.x + ns.w / 2;
            const nCy = n.position.y + ns.h / 2;
            const shouldShift =
              n.id !== edge.source && nCx >= midX - sz.w / 2 - 20 && Math.abs(nCy - midY) < 95;
            return {
              ...n,
              selected: false,
              ...(shouldShift ? { position: { x: n.position.x + shiftX, y: n.position.y } } : {}),
            };
          }),
          newNode,
        ];
        setNodes(nextNodes);
        insertIntoEdge(newId, edge.id, newNode, nextNodes);
        setPickerMenu(null);
        setEdgeHoverId(null);
        setPaneActive(false);
        requestAnimationFrame(() => updateNodeInternals([newId]));
        return;
      }

      const srcNode = nodesRef.current.find((n) => n.id === pickerMenu.targetId);
      if (!srcNode) {
        setPickerMenu(null);
        return;
      }
      const newNode: ProcessFlowNode = {
        id: newId,
        type: kind,
        position: { x: 0, y: 0 },
        selected: true,
        data: defaultNodeData(kind, nodesRef.current),
      };
      const reason = checkLink(srcNode.id, newId, undefined, newNode);
      if (reason) {
        toast.info(reason);
        setPickerMenu(null);
        return;
      }
      const srcSz = nodeSizeFor(srcNode);
      const outIdx = nodeOutCount.get(srcNode.id) ?? 0;
      newNode.position = {
        x: srcNode.position.x + srcSz.w + 68,
        y: Math.round(srcNode.position.y + srcSz.h / 2 - sz.h / 2 + outIdx * (sz.h + 44)),
      };
      pushHistory();
      const auto = pickBestPorts(buildNodeBox(srcNode), buildNodeBox(newNode));
      setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), newNode]);
      setEdges((eds) =>
        addEdge(
          createEdge(srcNode.id, newId, {
            sourceHandle: auto.sourceSide,
            targetHandle: auto.targetSide,
          }),
          eds,
        ),
      );
      setPickerMenu(null);
      setPaneActive(false);
      requestAnimationFrame(() => updateNodeInternals([newId]));
      toast.success(`已追加「${newNode.data.label}」`);
    },
    [
      pickerMenu,
      edgeRoutes,
      canInsertKind,
      checkLink,
      pushHistory,
      setNodes,
      setEdges,
      insertIntoEdge,
      nodeOutCount,
      updateNodeInternals,
    ],
  );

  const selectedManualEdge = useMemo(() => {
    if (!editing || !selectedEdge) return null;
    return edgeRoutes.get(selectedEdge.id)?.isManual ? selectedEdge : null;
  }, [editing, selectedEdge, edgeRoutes]);

  const dimmedEdges = useMemo(() => {
    if (!focusSets) return null;
    const set = new Set<string>();
    for (const e of edges) {
      if (!focusSets.edges.has(e.id)) set.add(e.id);
    }
    return set;
  }, [focusSets, edges]);
  const routeCtx = useMemo(
    () => ({
      routes: edgeRoutes,
      dimmedEdges,
      canvasBgCss,
      hoverEdgeId: editing ? edgeHoverId : null,
      activeInsertEdgeId: editing ? activeInsertEdgeId : null,
      dropTargetEdgeId: editing ? hoverEdgeId : null,
      onWaypointsChange: editing ? updateEdgeWaypoints : undefined,
      onWaypointsDragStart: editing ? onWaypointsDragStart : undefined,
      onEdgeEnter: editing ? onEdgeEnter : undefined,
      onEdgeLeave: editing ? onEdgeLeave : undefined,
      onOpenEdgeInsert: editing ? onOpenEdgeInsert : undefined,
    }),
    [
      edgeRoutes,
      dimmedEdges,
      canvasBgCss,
      editing,
      edgeHoverId,
      activeInsertEdgeId,
      hoverEdgeId,
      updateEdgeWaypoints,
      onWaypointsDragStart,
      onEdgeEnter,
      onEdgeLeave,
      onOpenEdgeInsert,
    ],
  );
  const nodeInteractionCtx = useMemo(
    () => ({
      editing,
      editingNodeId,
      singleSelectedId,
      nodeOutCount,
      onStartRename,
      onCommitRename,
      onCancelRename,
      onDuplicateNode,
      onDeleteNode,
      onOpenNodeAppend,
    }),
    [
      editing,
      editingNodeId,
      singleSelectedId,
      nodeOutCount,
      onStartRename,
      onCommitRename,
      onCancelRename,
      onDuplicateNode,
      onDeleteNode,
      onOpenNodeAppend,
    ],
  );

  const menuNode = menu ? nodes.find((n) => n.id === menu.nodeId) : undefined;
  const hideLeftCompletely = readOnly || Boolean(sim);
  const shiftLeft = !hideLeftCompletely && leftOpen;
  const showNodeConfig = !sim && Boolean(selectedNode) && !paneActive;
  const showEdgeConfig = !sim && !showNodeConfig && Boolean(selectedEdge) && !paneActive;
  const activeValidation = validationResult && !sim ? validationResult : null;
  const validationCount =
    (activeValidation?.errors.length ?? 0) + (activeValidation?.warnings.length ?? 0);
  const hasValidationErrors = Boolean(activeValidation && activeValidation.errors.length > 0);

  const inspectorTitle = sim
    ? "执行轨迹"
    : showNodeConfig
      ? "节点配置"
      : showEdgeConfig
        ? "连线配置"
        : "流程配置";

  const selectedNodeMeta = showNodeConfig && selectedNode
    ? PROCESS_NODE_REGISTRY[(selectedNode.type as ProcessNodeKind) ?? "serviceTask"]
    : null;
  const RightContextIcon = sim
    ? Play
    : selectedNodeMeta
      ? selectedNodeMeta.icon
      : showEdgeConfig
        ? GitBranch
        : SlidersHorizontal;
  const rightIconChip = selectedNodeMeta ? selectedNodeMeta.iconChip : "bg-brand/15 text-brand";
  const rightNameplatePrefix = sim ? "轨迹" : "属性";
  const rightNameplateTarget = sim
    ? "模拟运行"
    : showNodeConfig && selectedNode
      ? selectedNode.data.label || selectedNodeMeta?.label || "未命名节点"
      : showEdgeConfig && selectedEdge
        ? edgeDisplayName(selectedEdge)
        : "流程设置";

  const statusBadgeText = readOnly
    ? version
      ? `只读 · v${version}`
      : "只读"
    : sim
      ? "模拟中"
      : id == null
        ? "DRAFT"
        : `#${id}`;

  // 编辑/查看拉详情中：保持与画布浮岛一致外框，避免加载结束时跳动。
  if (loading) {
    return (
      <div className="relative flex h-full items-center justify-center overflow-hidden rounded-xl border border-border bg-background shadow-xs">
        <div className="pointer-events-auto absolute left-3 top-3 flex h-10 items-center gap-1.5 rounded-xl border border-border/85 bg-surface/94 px-2 shadow-md backdrop-blur-md">
          <button
            type="button"
            onClick={onBack}
            aria-label="返回列表"
            title="返回列表"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
          </button>
          <span className="h-4 w-px shrink-0 bg-border/80" aria-hidden />
          <span className="px-1 text-xs font-semibold text-foreground">
            {readOnly ? "查看流程" : "编辑流程"}
          </span>
        </div>
        <span className="text-sm text-muted-foreground">加载中…</span>
      </div>
    );
  }

  return (
    <div
      data-left-open={shiftLeft}
      data-right-open={rightOpen}
      className="process-designer-shell relative h-full overflow-hidden rounded-xl border border-border bg-background shadow-xs"
    >
      {/* 无限画布主体 */}
      <div
        className="relative h-full w-full"
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <FlowNodeInteractionContext.Provider value={nodeInteractionCtx}>
          <FlowRouteContext.Provider value={routeCtx}>
            <ReactFlow
              nodes={displayNodes}
              edges={displayEdges}
              nodeTypes={processNodeTypes}
              edgeTypes={processEdgeTypes}
              connectionMode={ConnectionMode.Loose}
              connectionRadius={32}
              connectionLineComponent={ProcessConnectionLine}
              onNodesChange={handleNodesChange}
              onEdgesChange={handleEdgesChange}
              onConnect={onConnect}
              onConnectStart={() => setIsConnecting(true)}
              onConnectEnd={onConnectEnd}
              onReconnect={editing ? onReconnect : undefined}
              edgesReconnectable={editing}
              isValidConnection={isValidConnection}
              onNodeDragStart={onNodeDragStart}
              onNodeDrag={onNodeDrag}
              onNodeDragStop={onNodeDragStop}
              onNodeMouseEnter={(_, n) => setHoverFocus({ kind: "node", id: n.id })}
              onNodeMouseLeave={() => setHoverFocus(null)}
              onEdgeMouseEnter={(_, e) => {
                onEdgeEnter(e.id);
                setHoverFocus({ kind: "edge", id: e.id });
              }}
              onEdgeMouseLeave={() => {
                onEdgeLeave();
                setHoverFocus(null);
              }}
              onPaneClick={() => {
                setPaneActive(true);
                setHighlightField(null);
                setEditingNodeId(null);
                setPickerMenu(null);
              }}
              onNodeClick={(e) => {
                if (e.shiftKey) return;
                setPaneActive(false);
                setHighlightField(null);
                setRightOpen(true);
              }}
              onEdgeClick={() => {
                setPaneActive(false);
                setHighlightField(null);
                setRightOpen(true);
              }}
              selectionKeyCode={editing ? "Shift" : null}
              multiSelectionKeyCode={editing ? ["Shift", "Meta", "Control"] : null}
              defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
              deleteKeyCode={editing && !editingNodeId ? ["Backspace", "Delete"] : null}
              nodesDraggable={editing}
              nodesConnectable={editing}
              // 关闭点击连线：避免误触锚点进入无视觉反馈的 clickconnecting 态导致仅出点 startEvent 摘掉 connectionindicator 无法拉线
              connectOnClick={false}
              elementsSelectable={!sim}
              fitView
              proOptions={{ hideAttribution: true }}
              style={{ backgroundColor: canvasBgCss }}
              className={cn(
                "bg-background",
                isConnecting && "flow-connecting",
                !editing && "flow-readonly",
              )}
            >
              <FlowCanvasChrome />
              <HelperLines lines={helperLines} />
            </ReactFlow>
          </FlowRouteContext.Provider>
        </FlowNodeInteractionContext.Provider>
      </div>

      {/* 顶部浮岛行：左上身份岛 + 中央业务主控 Dock（内联 right 避开 Tailwind HMR 漏编） */}
      <div
        style={{ right: rightOpen ? 340 : 12 }}
        className="pointer-events-none absolute left-3 top-3 z-20 flex items-center justify-between gap-2 transition-[right] duration-200"
      >
        <div className="pointer-events-auto flex h-10 min-w-0 shrink items-center gap-1.5 rounded-xl border border-border/85 bg-surface/94 px-2 shadow-md backdrop-blur-md">
          <button
            type="button"
            onClick={onBack}
            aria-label="返回列表"
            title="返回列表"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
          </button>
          <span className="h-4 w-px shrink-0 bg-border/80" aria-hidden />
          <input
            value={name}
            readOnly={!editing}
            placeholder="未命名流程"
            onChange={(e) => setName(e.target.value)}
            aria-label="流程名称"
            className="min-w-0 max-w-48 flex-1 truncate rounded-sm border-b border-transparent bg-transparent px-1 py-0.5 text-xs font-semibold text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground/70 hover:border-border focus:border-brand read-only:hover:border-transparent"
          />
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border/80 bg-muted/60 px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
            {readOnly ? (
              <Lock className="size-2.5" />
            ) : sim ? (
              <Play className="size-2.5 text-brand" />
            ) : null}
            {statusBadgeText}
          </span>
        </div>

        <div className="pointer-events-auto flex h-10 shrink-0 items-center gap-1 rounded-xl border border-border/85 bg-surface/94 px-1.5 shadow-md backdrop-blur-md">
          {editing && (
            <>
              <button
                type="button"
                disabled={history.past.length === 0}
                onClick={handleUndo}
                title="撤销 (Ctrl+Z)"
                aria-label="撤销"
                className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <Undo2 className="size-3.5" />
              </button>
              <button
                type="button"
                disabled={history.future.length === 0}
                onClick={handleRedo}
                title="重做 (Ctrl+Shift+Z)"
                aria-label="重做"
                className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <Redo2 className="size-3.5" />
              </button>
              <span className="mx-0.5 h-4 w-px bg-border/80" aria-hidden />
              <button
                type="button"
                disabled={layouting}
                onClick={autoLayout}
                title="自动整理布局"
                className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <Wand2 className="size-3.5" />
                <span className="hidden xl:inline">{layouting ? "整理中…" : "整理"}</span>
              </button>
            </>
          )}
          {!readOnly && !sim && canSave && (
            <button
              type="button"
              disabled={validating}
              onClick={runValidate}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs transition-colors disabled:opacity-50",
                hasValidationErrors
                  ? "bg-error/12 font-medium text-error hover:bg-error/18"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <ShieldCheck className="size-3.5" />
              <span>{validating ? "校验中…" : "校验"}</span>
              {validationCount > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0 font-mono text-[10px] font-medium tabular-nums",
                    hasValidationErrors
                      ? "bg-error/15 text-error"
                      : "bg-warning/20 text-warning",
                  )}
                >
                  {validationCount}
                </span>
              )}
            </button>
          )}
          {!readOnly && (
            <button
              type="button"
              onClick={sim ? stopSim : startSim}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs transition-colors",
                sim
                  ? "bg-brand/12 font-medium text-brand hover:bg-brand/18"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {sim ? <Square className="size-3.5" /> : <Play className="size-3.5" />}
              <span>{sim ? "停止" : "模拟"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setDataOpen(true)}
            title="查看流程数据"
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Database className="size-3.5" />
            <span className="hidden xl:inline">数据</span>
          </button>
          {!readOnly && !sim && (
            <>
              <span className="mx-0.5 h-4 w-px bg-border/80" aria-hidden />
              <Button
                size="sm"
                className="h-7 rounded-lg px-3 text-xs"
                onClick={save}
                disabled={saving}
              >
                <Save className="size-3.5" />
                {saving ? "保存中…" : "保存"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Shift 多选对齐微条（顶部第二层居中，不与主控 Dock 冲突） */}
      {editing && selectedNodes.length >= 2 && (
        <div className="absolute left-1/2 top-[60px] z-20 flex h-9 -translate-x-1/2 items-center gap-0.5 rounded-xl border border-border/85 bg-surface/95 px-1.5 text-xs shadow-lg backdrop-blur-md">
          <span className="px-1.5 text-[11px] text-muted-foreground">
            已选 <strong className="font-mono text-foreground">{selectedNodes.length}</strong>
          </span>
          <span className="mx-0.5 h-4 w-px bg-border/80" aria-hidden />
          <button type="button" title="左对齐" onClick={() => alignSelected("left")} className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <AlignStartVertical className="size-3.5" />
          </button>
          <button type="button" title="水平居中对齐" onClick={() => alignSelected("centerX")} className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <AlignCenterVertical className="size-3.5" />
          </button>
          <button type="button" title="顶对齐" onClick={() => alignSelected("top")} className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <AlignStartHorizontal className="size-3.5" />
          </button>
          <button type="button" title="垂直居中对齐" onClick={() => alignSelected("centerY")} className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <AlignCenterHorizontal className="size-3.5" />
          </button>
          {selectedNodes.length >= 3 && (
            <button type="button" title="水平等距分布" onClick={() => alignSelected("distributeX")} className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
              <AlignHorizontalDistributeCenter className="size-3.5" />
            </button>
          )}
          <span className="mx-0.5 h-4 w-px bg-border/80" aria-hidden />
          <button type="button" title="删除所选" onClick={deleteSelectedNodes} className="inline-flex size-7 items-center justify-center rounded-lg text-error hover:bg-error/10">
            <Trash2 className="size-3.5" />
          </button>
        </div>
      )}

      {/* B3 左侧瘦身悬浮胶囊：节点 / 大纲（约 46×104px，只读/模拟态彻底隐藏） */}
      {!hideLeftCompletely && !leftOpen && (
        <div
          role="group"
          aria-label="节点面板快捷入口"
          className="absolute left-3 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-0.5 rounded-xl border border-brand/45 bg-surface/94 p-1 shadow-lg backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => {
              setLeftTab("palette");
              setLeftOpen(true);
            }}
            className="flex w-9 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium leading-tight text-foreground transition-colors hover:bg-brand/10 hover:text-brand"
          >
            <span className="flex size-5 items-center justify-center rounded-md bg-brand/15 text-brand">
              <Layers className="size-3.5" />
            </span>
            <span>节点</span>
          </button>
          <span className="mx-1.5 h-px bg-border/70" aria-hidden />
          <button
            type="button"
            onClick={() => {
              setLeftTab("outline");
              setLeftOpen(true);
            }}
            className="flex w-9 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium leading-tight text-foreground transition-colors hover:bg-brand/10 hover:text-brand"
          >
            <span className="relative flex size-5 items-center justify-center rounded-md bg-muted text-foreground">
              <ListTree className="size-3.5" />
              {hasValidationErrors && (
                <span
                  aria-label="存在校验错误"
                  className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-error ring-2 ring-surface"
                />
              )}
            </span>
            <span>大纲</span>
          </button>
        </div>
      )}

      {/* B3 右上精致单行“状态铭牌”（脱离顶行与保存分离，实时显示当前选中对象） */}
      {!rightOpen && (
        <button
          type="button"
          onClick={() => setRightOpen(true)}
          aria-label={`展开${rightNameplatePrefix}面板`}
          className="absolute right-3 top-[60px] z-20 inline-flex h-9 max-w-[236px] items-center gap-2 rounded-xl border border-brand/45 bg-surface/94 pl-1.5 pr-2.5 text-left shadow-md backdrop-blur-md transition-colors hover:border-brand hover:bg-surface"
        >
          <span
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-md",
              rightIconChip,
            )}
          >
            <RightContextIcon className="size-3.5" />
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-1 text-xs">
            <span className="shrink-0 text-muted-foreground">{rightNameplatePrefix}</span>
            <span className="shrink-0 text-muted-foreground/50" aria-hidden>
              ·
            </span>
            <span className="truncate font-semibold text-foreground">{rightNameplateTarget}</span>
          </span>
          <PanelRightOpen className="size-3.5 shrink-0 text-brand" />
        </button>
      )}

      {/* 左侧悬浮抽屉 */}
      {!hideLeftCompletely && leftOpen && (
        <aside className="absolute bottom-3 left-3 top-16 z-20 w-[244px] overflow-hidden rounded-xl border border-border/85 bg-surface/95 shadow-xl backdrop-blur-md">
          <ProcessLeftDrawer
            nodes={nodes}
            edges={edges}
            editing={editing}
            validationSets={validationSets}
            hasErrors={hasValidationErrors}
            selectedNodeId={showNodeConfig && selectedNode ? selectedNode.id : null}
            selectedEdgeId={showEdgeConfig && selectedEdge ? selectedEdge.id : null}
            activeTab={leftTab}
            onTabChange={setLeftTab}
            onSelectNode={focusCanvasNode}
            onSelectEdge={focusCanvasEdge}
            onDragStartNode={onDragStart}
            onClose={() => setLeftOpen(false)}
          />
        </aside>
      )}

      {/* 右侧贴顶全高悬浮检查器 */}
      {rightOpen && (
        <aside className="absolute bottom-3 right-3 top-3 z-20 flex w-80 flex-col overflow-hidden rounded-xl border border-border/85 bg-surface/95 shadow-xl backdrop-blur-md">
          <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border/70 px-3.5">
            <span className="truncate text-xs font-semibold text-foreground">{inspectorTitle}</span>
            <div className="flex shrink-0 items-center gap-2">
              {(showNodeConfig || showEdgeConfig) && (
                <button
                  type="button"
                  onClick={() => {
                    setPaneActive(true);
                    setHighlightField(null);
                  }}
                  className="text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  流程配置
                </button>
              )}
              <button
                type="button"
                onClick={() => setRightOpen(false)}
                aria-label="收起属性面板"
                className="inline-flex items-center gap-1 rounded-md border border-border/75 bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand/50 hover:text-foreground"
              >
                <PanelRightClose className="size-3.5" />
                收起
              </button>
            </div>
          </div>
          <div
            ref={rightPanelRef}
            className={cn("min-h-0 flex-1 overflow-y-auto", sim && "p-3.5")}
          >
            {sim ? (
              <ProcessRunPanel
                key={sim.runKey}
                nodes={nodes}
                edges={edges}
                running={sim.running}
                onStep={simStep}
                onFinish={simFinish}
              />
            ) : showNodeConfig && selectedNode ? (
              <NodeConfig
                node={selectedNode}
                nodes={nodes}
                edges={edges}
                readOnly={readOnly}
                mainFormBound={formId !== "" && formVersion !== ""}
                formId={formId}
                formVersion={formVersion}
                highlightField={highlightField}
                highlightSeq={highlightSeq}
                onBlurNodeLabel={blurNodeLabel}
                onChange={updateSelected}
              />
            ) : showEdgeConfig && selectedEdge ? (
              <EdgeConfig
                edge={selectedEdge}
                nodes={nodes}
                sourceOutCount={edges.filter((e) => e.source === selectedEdge.source).length}
                readOnly={readOnly}
                mainFormBound={formId !== "" && formVersion !== ""}
                formId={formId}
                formVersion={formVersion}
                highlightField={highlightField}
                highlightSeq={highlightSeq}
                onResetRoute={() => {
                  const byId = new Map(nodes.map((n) => [n.id, n]));
                  const clean = {
                    ...selectedEdge,
                    data: { ...selectedEdge.data, portLocked: undefined, waypoints: undefined },
                  };
                  const { sourceHandle, targetHandle } = resolveEdgePorts(clean, byId);
                  setEdges((eds) =>
                    eds.map((e) =>
                      e.id === selectedEdge.id
                        ? { ...clean, sourceHandle: sourceHandle ?? null, targetHandle: targetHandle ?? null }
                        : e,
                    ),
                  );
                }}
                onChange={updateSelectedEdge}
              />
            ) : (
              <ProcessConfig
                id={id}
                processKey={processKey}
                name={name}
                category={category}
                description={description}
                formId={formId}
                formVersion={formVersion}
                readOnly={readOnly}
                highlightField={highlightField}
                highlightSeq={highlightSeq}
                onNameChange={setName}
                onCategoryChange={setCategory}
                onDescriptionChange={setDescription}
                onFormIdChange={(v) => {
                  setFormId(v);
                  setFormVersion(""); // 换表单清空版本，重选
                  if (v !== formId) resetNodesInheritMainForm(); // 清空/换表单 → 重置各节点继承主表单
                }}
                onFormVersionChange={(v) => {
                  setFormVersion(v);
                  if (v !== formVersion) resetNodesInheritMainForm(); // 换版本 → 重置各节点继承主表单
                }}
              />
            )}
          </div>
        </aside>
      )}

      {/* 选中手动微调过的连线时提示一键还原（无校验浮岛时显示） */}
      {selectedManualEdge && !(activeValidation && validationCount > 0) && (
        <div
          style={{ left: shiftLeft ? 268 : 12, right: rightOpen ? 344 : 12 }}
          className="pointer-events-none absolute bottom-16 z-20 flex justify-center transition-[left,right] duration-200"
        >
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-border/85 bg-surface/95 px-3 py-1.5 text-xs shadow-md backdrop-blur-md">
            <span className="text-muted-foreground">已手动调整走线 · 双击抓手或</span>
            <button
              type="button"
              onClick={() => {
                pushHistory();
                updateEdgeWaypoints(selectedManualEdge.id, undefined);
                toast.success("已还原自动避障走线");
              }}
              className="rounded-md bg-brand/15 px-2 py-0.5 font-medium text-brand hover:bg-brand/22"
            >
              还原自动避障
            </button>
          </div>
        </div>
      )}

      {/* 底部中央校验浮岛 */}
      {activeValidation && validationCount > 0 && (
        <div
          style={{ left: shiftLeft ? 268 : 12, right: rightOpen ? 344 : 12 }}
          className="pointer-events-none absolute bottom-3 z-20 flex justify-center transition-[left,right] duration-200"
        >
          <div className="pointer-events-auto w-full max-w-[560px]">
            <ProcessValidationPanel
              result={activeValidation}
              validating={validating}
              targetDisplayOf={issueTargetDisplay}
              onLocate={locateIssue}
              onRevalidate={runValidate}
              onClose={() => {
                setValidationResult(null);
                setHighlightField(null);
              }}
            />
          </div>
        </div>
      )}

      {/* 节点右键菜单（固定定位于光标） */}
      <ContextMenu open={!!menu} onOpenChange={(o) => !o && setMenu(null)} modal={false}>
        <ContextMenuContent className="fixed z-50 w-36" style={{ left: menu?.x, top: menu?.y }}>
          <ContextMenuItem
            variant="destructive"
            disabled={!menuNode}
            onSelect={() => {
              if (menuNode) deleteNode(menuNode.id, { allowUnique: true });
              setMenu(null);
            }}
          >
            <Trash2 className="h-4 w-4" />
            删除节点
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      {/* 统一节点选择浮层：连线中点 + 插入 / 节点工具条「追加 +」 */}
      {pickerMenu && (
        <div
          ref={pickerMenuRef}
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ left: pickerMenu.x, top: pickerMenu.y }}
          className="fixed z-50 w-40 rounded-xl border border-border/85 bg-surface/96 p-1.5 shadow-xl backdrop-blur-md"
        >
          <div className="px-2 py-1 text-[11px] font-medium text-muted-foreground">
            {pickerMenu.kind === "edge-insert" ? "插入节点" : "追加节点"}
          </div>
          {PICKER_NODE_KINDS.map((kind) => {
            const meta = PROCESS_NODE_REGISTRY[kind];
            const Icon = meta.icon;
            return (
              <button
                key={kind}
                type="button"
                onClick={() => handlePickerOption(kind)}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-muted"
              >
                <span className={cn("flex size-5 shrink-0 items-center justify-center rounded", meta.iconChip)}>
                  <Icon className="size-3" />
                </span>
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <ProcessDataDialog
        open={dataOpen}
        onOpenChange={setDataOpen}
        data={dataOpen ? buildPayload() : EMPTY_PAYLOAD}
      />
    </div>
  );
}

// 流程属性表单：点空白时展示。名称/分类/描述 + 表单绑定（globalFormBinding：选已发布表单 + 版本，两级联动）。
// 流程表单绑定「不绑定」选项的占位值（Radix SelectItem 不允许空串 value，映射回 ""）。
const NO_FORM_VALUE = "__none__";

// 表单绑定 Select 可清空；版本 Select 选完不可清（无意义）。清空/换表单/换版本都重置各节点 inheritMainForm。
function ProcessConfig({
  id,
  processKey,
  name,
  category,
  description,
  formId,
  formVersion,
  readOnly,
  highlightField,
  highlightSeq = 0,
  onNameChange,
  onCategoryChange,
  onDescriptionChange,
  onFormIdChange,
  onFormVersionChange,
}: {
  id: number | null;
  processKey: string;
  name: string;
  category: string;
  description: string;
  formId: string;
  formVersion: string;
  readOnly: boolean;
  highlightField?: string | null;
  highlightSeq?: number;
  onNameChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
  onFormIdChange: (v: string) => void;
  onFormVersionChange: (v: string) => void;
}) {
  // 已发布表单列表（含历史版本）：挂载拉一次（publishedForms 不传参=全量）。
  const [formOptions, setFormOptions] = useState<DynamicFormPublishedVersion[]>([]);
  const [formsLoading, setFormsLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    getPublishedForms()
      .then((list) => !cancelled && setFormOptions(list))
      .catch(() => !cancelled && setFormOptions([]))
      .finally(() => !cancelled && setFormsLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // 当前选中表单的版本列表（两级联动第二级）。
  const selectedForm = formOptions.find((f) => f.formId === formId);
  const versionOptions = selectedForm?.versions ?? [];

  // 分类下拉选项=PROCESS_TYPES 注册表；兼容旧数据：注册表外的自定义值追加一项原样展示（编辑页只读能看到原值）。
  const categoryOptions =
    category !== "" && !PROCESS_TYPES.some((t) => t.type === category)
      ? [...PROCESS_TYPES, { type: category, name: category }]
      : PROCESS_TYPES;

  const forceBasicToken =
    highlightField === "processName" || highlightField === "processCategory"
      ? `${highlightSeq}:${highlightField}`
      : null;
  const forceFormToken =
    highlightField === "globalFormBinding" ? `${highlightSeq}:${highlightField}` : null;

  return (
    <div className="divide-y divide-border/70">
      <CompactMetaHeader
        icon={SlidersHorizontal}
        title="流程"
        idText={processKey || (id == null ? "DRAFT" : `#${id}`)}
        copyable={Boolean(processKey) || id != null}
        copyValue={processKey || (id != null ? String(id) : undefined)}
        copyLabel={processKey ? "流程 Key" : "流程 ID"}
      />

      <InspectorSection
        title="基础信息"
        summary={name.trim() || "未命名流程"}
        forceOpenToken={forceBasicToken}
      >
        <div
          data-validation-field="processName"
          className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "processName"))}
        >
          <Label htmlFor="process-name" className="text-xs text-muted-foreground">
            流程名称
          </Label>
          <Input
            id="process-name"
            value={name}
            disabled={readOnly}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="流程名称"
            className="h-8 text-xs"
          />
        </div>
        <div
          data-validation-field="processCategory"
          className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "processCategory"))}
        >
          <Label className="text-xs text-muted-foreground">流程分类</Label>
          {/* 下拉选择（注册表 PROCESS_TYPES，默认选中「默认分类」）；仅新建可改，编辑页只读（id!=null 禁用）。 */}
          <Select
            value={category}
            onValueChange={onCategoryChange}
            disabled={readOnly || id != null}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="选择流程分类" />
            </SelectTrigger>
            <SelectContent position="popper">
              {categoryOptions.map((t) => (
                <SelectItem key={t.type} value={t.type} className="text-xs">
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="process-description" className="text-xs text-muted-foreground">
            流程描述
          </Label>
          <Textarea
            id="process-description"
            value={description}
            disabled={readOnly}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="流程描述（可选）"
            className="field-sizing-fixed h-20 resize-none text-xs"
          />
        </div>
      </InspectorSection>

      {/* 表单绑定：选已发布表单 + 版本（两级联动），存 payload 顶层 globalFormBinding。 */}
      <InspectorSection
        title="绑定表单"
        summary={
          formId
            ? `${selectedForm?.formName ?? formId}${formVersion ? ` (${formVersion})` : ""}`
            : "未绑定"
        }
        forceOpenToken={forceFormToken}
      >
        <div
          data-validation-field="globalFormBinding"
          className={cn(
            "flex flex-col gap-3",
            validationFieldHighlight(highlightField, "globalFormBinding"),
          )}
        >
          <div className="grid gap-1.5">
            <Label className="text-xs text-muted-foreground">绑定表单</Label>
            <Select
              value={formId === "" ? NO_FORM_VALUE : formId}
              onValueChange={(v) => onFormIdChange(v === NO_FORM_VALUE ? "" : v)}
              disabled={readOnly || formsLoading}
            >
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue placeholder={formsLoading ? "加载中…" : "选择已发布表单（可选）"} />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value={NO_FORM_VALUE} className="text-xs">
                  不绑定表单
                </SelectItem>
                {formOptions.map((f) => (
                  <SelectItem key={f.formId} value={f.formId ?? ""} className="text-xs">
                    {f.formName ?? f.formId}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {formId && (
            <div className="grid gap-1.5">
              <Label className="text-xs text-muted-foreground">表单版本</Label>
              <Select
                value={formVersion}
                onValueChange={onFormVersionChange}
                disabled={readOnly}
              >
                <SelectTrigger className="h-8 w-full text-xs">
                  <SelectValue placeholder="选择版本" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {versionOptions.map((v) => (
                    <SelectItem key={v.version} value={v.version ?? ""} className="text-xs">
                      {v.version}
                      {v.version === selectedForm?.latestVersion ? "（最新）" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </InspectorSection>
    </div>
  );
}

// 节点属性表单：紧凑单行元信息头 + 可折叠分节（绝不套外层 fieldset disabled，保证只读态可折展/复制/打开规则与权限弹窗）。
function NodeConfig({
  node,
  nodes,
  edges,
  readOnly,
  mainFormBound,
  formId,
  formVersion,
  highlightField,
  highlightSeq = 0,
  onBlurNodeLabel,
  onChange,
}: {
  node: ProcessFlowNode;
  nodes: ProcessFlowNode[];
  edges: Edge[];
  readOnly: boolean;
  mainFormBound: boolean;
  formId: string;
  formVersion: string;
  highlightField?: string | null;
  highlightSeq?: number;
  onBlurNodeLabel: () => void;
  onChange: (patch: Partial<ProcessNodeData>) => void;
}) {
  const meta = PROCESS_NODE_REGISTRY[(node.type as ProcessNodeKind) ?? "serviceTask"];
  const names = node.data.__names ?? {};
  const mergeNames = (added: Record<string, string>) => {
    if (Object.keys(added).length === 0) return;
    onChange({ __names: { ...names, ...added } });
  };
  // startEvent 发起抄送策略组用户名回显（无条件调用保持 Hook 顺序稳定）。
  useCandidateUserNames(
    node.id,
    node.type === "startEvent" ? [node.data.copyPool] : [],
    names,
    mergeNames,
  );
  const forceBasicToken = highlightField === "label" ? `${highlightSeq}:${highlightField}` : null;
  const forceFormToken =
    highlightField === "inheritMainForm" || highlightField === "fieldPermissions"
      ? `${highlightSeq}:${highlightField}`
      : null;
  const forceStartCopyToken =
    highlightField === "allowCopy" ||
    highlightField === "copyScope" ||
    highlightField === "copyPool"
      ? `${highlightSeq}:${highlightField}`
      : null;
  const forceCcToken = highlightField === "ccPool" ? `${highlightSeq}:${highlightField}` : null;
  const forceServiceToken =
    highlightField === "delegateExpression" || highlightField === "async"
      ? `${highlightSeq}:${highlightField}`
      : null;
  const fieldPermCount = node.data.fieldPermissions?.length ?? 0;
  const hasApplyNode = nodes.some((n) => n.id === APPLY_NODE.nodeId);
  const startAllowCopy = node.data.allowCopy === true;
  const startCopyScope = node.data.copyScope ?? "all";
  const ccPoolBrief = summarizePoolBrief(node.data.ccPool);

  return (
    <div className="divide-y divide-border/70">
      <CompactMetaHeader
        icon={meta.icon}
        chipClass={meta.iconChip}
        title={meta.label}
        idText={node.id}
        copyLabel="节点 ID"
      />

      <InspectorSection
        title="基础信息"
        summary={node.data.label || meta.label}
        forceOpenToken={forceBasicToken}
      >
        <div
          data-validation-field="label"
          className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "label"))}
        >
          <Label htmlFor="node-label" className="text-xs text-muted-foreground">
            名称
          </Label>
          <Input
            id="node-label"
            value={node.data.label ?? ""}
            disabled={readOnly}
            onChange={(e) => onChange({ label: e.target.value })}
            onBlur={onBlurNodeLabel}
            placeholder={meta.label}
            className="h-8 text-xs"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="node-desc" className="text-xs text-muted-foreground">
            备注
          </Label>
          <Textarea
            id="node-desc"
            value={node.data.description ?? ""}
            disabled={readOnly}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="节点说明（可选）"
            className="field-sizing-fixed h-16 resize-none text-xs"
          />
        </div>
      </InspectorSection>

      {/* userTask 专属：审批与候选 / 任务操作（U3）/ 表单权限 */}
      {node.type === "userTask" && (
        <UserTaskConfig
          key={node.id}
          node={node}
          nodes={nodes}
          edges={edges}
          readOnly={readOnly}
          mainFormBound={mainFormBound}
          formId={formId}
          formVersion={formVersion}
          highlightField={highlightField}
          highlightSeq={highlightSeq}
          onChange={onChange}
        />
      )}

      {/* startEvent 专属：表单权限 + 发起抄送 */}
      {node.type === "startEvent" && (
        <>
          <InspectorSection
            title="表单权限"
            summary={
              node.data.inheritMainForm
                ? fieldPermCount > 0
                  ? `已设 ${fieldPermCount} 项`
                  : "已继承主表单"
                : "未继承"
            }
            forceOpenToken={forceFormToken}
          >
            <InheritMainFormField
              value={node.data.inheritMainForm ?? false}
              fieldPermissions={node.data.fieldPermissions ?? []}
              formId={formId}
              formVersion={formVersion}
              mainFormBound={mainFormBound}
              readOnly={readOnly}
              highlightField={highlightField}
              onChange={onChange}
            />
          </InspectorSection>

          <InspectorSection
            title="发起抄送"
            summary={startAllowCopy ? "已允许" : "未开启"}
            forceOpenToken={forceStartCopyToken}
          >
            <div
              data-validation-field="allowCopy"
              className={cn(
                "flex items-center justify-between gap-2",
                validationFieldHighlight(highlightField, "allowCopy"),
              )}
            >
              <Label htmlFor="start-allow-copy" className="text-xs">
                允许发起时抄送
                {hasApplyNode && (
                  <span className="block text-[11px] font-normal text-muted-foreground">
                    与「申请节点」抄送配置自动保持同步
                  </span>
                )}
              </Label>
              <Switch
                id="start-allow-copy"
                checked={startAllowCopy}
                disabled={readOnly}
                onCheckedChange={(checked) => {
                  const enable = checked === true;
                  onChange(
                    enable
                      ? { allowCopy: true, copyScope: node.data.copyScope ?? "all" }
                      : {
                          allowCopy: false,
                          copyScope: undefined,
                          copyPool: undefined,
                        },
                  );
                }}
              />
            </div>

            {startAllowCopy && (
              <ScopeCandidateFields
                scopeLabel="抄送选人范围"
                poolTitle="发起抄送策略组"
                scopeField="copyScope"
                poolField="copyPool"
                scope={startCopyScope}
                pool={node.data.copyPool}
                names={names}
                readOnly={readOnly}
                highlightField={highlightField}
                editorMode="dialog"
                excludeSelfHint
                allowCandidatePool={false}
                hideCandidatePoolOption
                candidatePoolDisabledNote="（发起节点不可用）"
                candidatePoolWarning="发起节点不允许使用审批候选池，请切换为其他范围。"
                onChangeScope={(v) => {
                  const patch: Partial<ProcessNodeData> = { copyScope: v };
                  if (v !== "specified") {
                    patch.copyPool = undefined;
                  }
                  onChange(patch);
                }}
                onChangePool={(copyPool) => onChange({ copyPool })}
                onMergeNames={mergeNames}
              />
            )}
          </InspectorSection>
        </>
      )}

      {/* ccNode 专属：自动抄送对象 */}
      {node.type === "ccNode" && (
        <InspectorSection
          title="抄送对象"
          summary={ccPoolBrief || "未配置"}
          forceOpenToken={forceCcToken}
        >
          <CcNodeConfig
            key={node.id}
            node={node}
            readOnly={readOnly}
            highlightField={highlightField}
            onChange={onChange}
          />
        </InspectorSection>
      )}

      {/* serviceTask 专属：执行配置（委托表达式/异步） */}
      {node.type === "serviceTask" && (
        <InspectorSection
          title="执行配置"
          summary={node.data.delegateExpression || "未配置表达式"}
          forceOpenToken={forceServiceToken}
        >
          <ServiceTaskConfig
            node={node}
            readOnly={readOnly}
            highlightField={highlightField}
            onChange={onChange}
          />
        </InspectorSection>
      )}

      {node.type !== "userTask" &&
        node.type !== "serviceTask" &&
        node.type !== "ccNode" &&
        node.type !== "startEvent" && (
        <div className="p-3.5">
          <p
            data-validation-field="defaultFlow"
            className={cn(
              "rounded-lg border border-dashed border-border px-3 py-2.5 text-xs leading-relaxed text-muted-foreground",
              validationFieldHighlight(highlightField, "defaultFlow"),
            )}
          >
            {node.type === "exclusiveGateway" || node.type === "inclusiveGateway"
              ? "该网关的分支条件与默认分支挂在出线上（点击对应出线配置）。"
              : node.type === "parallelGateway"
                ? "并行网关各出线并行执行，无需条件。"
                : "结束节点无额外 BPMN 属性。"}
          </p>
        </div>
      )}
    </div>
  );
}

// 连线属性表单：紧凑元信息头 + 可折叠「基础信息 / 分支条件」（不锁只读态「查看条件」弹窗）。
function EdgeConfig({
  edge,
  nodes,
  sourceOutCount,
  readOnly,
  mainFormBound,
  formId,
  formVersion,
  highlightField,
  highlightSeq = 0,
  onResetRoute,
  onChange,
}: {
  edge: Edge;
  nodes: ProcessFlowNode[];
  sourceOutCount: number;
  readOnly: boolean;
  mainFormBound: boolean;
  formId: string;
  formVersion: string;
  highlightField?: string | null;
  highlightSeq?: number;
  onResetRoute?: () => void;
  onChange: (patch: { label?: string; data?: Partial<ProcessEdgeData> }) => void;
}) {
  const data = (edge.data ?? {}) as ProcessEdgeData;
  const sourceNode = nodes.find((n) => n.id === edge.source);
  const targetNode = nodes.find((n) => n.id === edge.target);
  const sourceKind = sourceNode?.type;
  const sourceLabel = sourceNode?.data.label || edge.source;
  const targetLabel = targetNode?.data.label || edge.target;
  const hasCustomRoute = Boolean(
    data.portLocked || (Array.isArray(data.waypoints) && data.waypoints.length > 0),
  );
  const isConditionalGateway =
    sourceKind === "exclusiveGateway" || sourceKind === "inclusiveGateway";
  const isBranchingGateway = isConditionalGateway && sourceOutCount >= 2;

  const isDefault = data.isDefault ?? false;
  const conditionType = data.conditionType ?? "CUSTOM";
  const nativeExpression =
    conditionType === "NATIVE" ? (data.nativeExpression ?? "${false}") : (data.nativeExpression ?? "");

  const forceCondToken =
    highlightField === "defaultFlow" ||
    highlightField === "conditionType" ||
    highlightField === "nativeExpression" ||
    highlightField === "ruleTree"
      ? `${highlightSeq}:${highlightField}`
      : null;

  return (
    <div className="divide-y divide-border/70">
      <CompactMetaHeader
        icon={GitBranch}
        title="连线"
        idText={`${sourceLabel} → ${targetLabel}`}
        copyable={false}
      />

      <InspectorSection
        title="基础信息"
        summary={typeof edge.label === "string" && edge.label.trim() ? edge.label.trim() : "未命名"}
      >
        {hasCustomRoute && !readOnly && onResetRoute && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetRoute}
            className="h-8 w-full justify-center text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置为自动走线
          </Button>
        )}
        <div className="grid gap-1.5">
          <Label htmlFor="edge-label" className="text-xs text-muted-foreground">
            名称
          </Label>
          <Input
            id="edge-label"
            value={typeof edge.label === "string" ? edge.label : ""}
            disabled={readOnly}
            onChange={(e) => onChange({ label: e.target.value })}
            placeholder="连线名称（可选，显示在线上）"
            className="h-8 text-xs"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="edge-desc" className="text-xs text-muted-foreground">
            备注
          </Label>
          <Textarea
            id="edge-desc"
            value={data.description ?? ""}
            disabled={readOnly}
            onChange={(e) => onChange({ data: { description: e.target.value } })}
            placeholder="连线说明（可选）"
            className="field-sizing-fixed h-16 resize-none text-xs"
          />
        </div>
      </InspectorSection>

      {/* 汇聚网关单出线豁免提示 */}
      {isConditionalGateway && !isBranchingGateway && (
        <div className="p-3.5">
          <p className="rounded-lg border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
            该网关仅 1 条出线（汇聚场景），无需配置分支条件。
          </p>
        </div>
      )}

      {/* 网关出边条件：仅排他/包容分叉网关（出线 >= 2）显示。 */}
      {isBranchingGateway && (
        <InspectorSection
          title="分支条件"
          summary={
            isDefault ? "默认分支" : conditionType === "NATIVE" ? "传统表达式" : "自定义条件"
          }
          forceOpenToken={forceCondToken}
        >
          <div
            data-validation-field="defaultFlow"
            className={cn(
              "flex items-center justify-between gap-2",
              validationFieldHighlight(highlightField, "defaultFlow"),
            )}
          >
            <Label htmlFor="edge-is-default" className="text-xs">
              是否默认分支
            </Label>
            <Switch
              id="edge-is-default"
              checked={isDefault}
              disabled={readOnly}
              onCheckedChange={(c) =>
                onChange({
                  data:
                    c === true
                      ? { isDefault: true, conditionType: undefined, nativeExpression: undefined, ruleTree: undefined }
                      : { isDefault: false, conditionType: "CUSTOM" },
                })
              }
            />
          </div>

          {!isDefault && (
            <>
              <div
                data-validation-field="conditionType"
                className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "conditionType"))}
              >
                <Label className="text-xs text-muted-foreground">条件类型</Label>
                <Select
                  value={conditionType}
                  onValueChange={(v) =>
                    onChange({
                      data:
                        v === "NATIVE"
                          ? {
                              conditionType: v,
                              ruleTree: undefined,
                              ...(!(data.nativeExpression ?? "").trim() ? { nativeExpression: "${false}" } : {}),
                            }
                          : { conditionType: v, nativeExpression: undefined },
                    })
                  }
                  disabled={readOnly}
                >
                  <SelectTrigger className="h-8 w-full text-xs">
                    <SelectValue placeholder="选择条件类型" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="NATIVE" className="text-xs">
                      传统表达式
                    </SelectItem>
                    <SelectItem value="CUSTOM" className="text-xs">
                      自定义
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {conditionType === "NATIVE" && (
                <div
                  data-validation-field="nativeExpression"
                  className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "nativeExpression"))}
                >
                  <Label htmlFor="edge-native-expr" className="text-xs text-muted-foreground">
                    传统表达式
                  </Label>
                  <Input
                    id="edge-native-expr"
                    value={nativeExpression}
                    disabled={readOnly}
                    onChange={(e) => onChange({ data: { nativeExpression: e.target.value } })}
                    placeholder="如 ${amount > 1000}"
                    className="h-8 font-mono text-xs"
                  />
                </div>
              )}

              {conditionType === "CUSTOM" && (
                <div
                  data-validation-field="ruleTree"
                  className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "ruleTree"))}
                >
                  <Label className="text-xs text-muted-foreground">条件规则</Label>
                  {mainFormBound ? (
                    <GatewayConditionEditor
                      formId={formId}
                      formVersion={formVersion}
                      value={data.ruleTree ?? []}
                      readOnly={readOnly}
                      onChange={(next) => onChange({ data: { ruleTree: next } })}
                    />
                  ) : (
                    <p className="rounded-md border border-dashed px-2.5 py-2 text-xs text-muted-foreground">
                      需先在「流程配置」选好绑定表单和版本，才能配置自定义条件。
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </InspectorSection>
      )}
    </div>
  );
}

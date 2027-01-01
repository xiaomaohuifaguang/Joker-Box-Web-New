"use client";

import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import { Play, Square, Settings, Send, User, UserCheck, X, Plus, CircleDot, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  ProcessApprovalMode,
  ProcessAssigneeStrategy,
  ProcessChooseMultiPolicy,
  ProcessGatewayConditionNode,
  ProcessNodeFieldPermission,
  TaskAssigneeScope,
} from "@/types/process";

// 节点「带电/选中」信号色：与画布连线同一工程蓝（恒定，不随主题预设），保证任何预设下反馈一致。
// 选中=中性 ring（克制，随主题 --ring）；运行/高亮=蓝色实心 glow（图纸「通电」）。
export const FLOW_ACTIVE = "#2563eb";
// 选中 ring 的统一工具类（neutral ring，CSS 定义在 globals.css）。
export const FLOW_NODE_SELECTED =
  "ring-2 ring-ring ring-offset-2 ring-offset-background";

// 流程节点体系（Flowable 后端，前端出通用图 JSON、后端转 BPMN）。
// node.type 直接用 BPMN 元素名（startEvent/serviceTask/...），后端转 BPMN 时 type 即元素 tag，零映射。
// 形状贴合 BPMN 图形语义（三族组件）：
//   事件(startEvent/endEvent)=圆形(结束双圈)，任务(serviceTask/userTask)=圆角矩形(固定尺寸)，
//   网关(exclusive/parallel/inclusive)=菱形(内嵌 X/+/○ 符号)。名称标签统一放图形正下方。
// 业务属性存 node.data（通用 JSON，字段名与后端约定）。type 注册进 nodeTypes（模块级稳定引用）。
// 连接约束在 meta（maxOut/maxIn/handle 方位），onConnect 统一校验——加节点只改 REGISTRY。

export type ProcessNodeKind =
  | "startEvent"
  | "endEvent"
  | "serviceTask"
  | "ccNode"
  | "userTask"
  | "exclusiveGateway"
  | "parallelGateway"
  | "inclusiveGateway";

export interface ProcessNodeData extends Record<string, unknown> {
  /** 节点显示名 */
  label: string;
  /** 节点备注/描述 */
  description?: string;
  /** 模拟运行高亮（运行时注入，保存前剥离） */
  __active?: boolean;
  /** 流程追踪·已走过（运行时注入，保存前剥离） */
  __done?: boolean;
  /** 流程追踪·当前任务节点（运行时注入，保存前剥离；与 __active 叠加——蓝 glow + 脉冲） */
  __current?: boolean;
  /** 流程追踪·面板选中节点（运行时注入，保存前剥离；预览画布 elementsSelectable=false 走不到 RF 的 selected，用自有字段） */
  __selected?: boolean;
  /** 预校验·阻断错误标红（运行时注入，保存前剥离） */
  __error?: boolean;
  /** 预校验·风险警告标黄（运行时注入，保存前剥离） */
  __warning?: boolean;

  // ---- userTask 专属（BPMN 候选人配置）----
  /** 审批人分配策略：applicant_self 申请人本人 / specified 指定候选范围 / random 候选范围随机抽取 / prev_choose 上一节点指定 */
  assigneeStrategy?: ProcessAssigneeStrategy | (string & {});
  /** 审批办理模式：single 单人审批 / claim 候选池认领 / countersign 并行会签 / sequential_countersign 顺序会签 / or_sign 并行或签 */
  approvalMode?: ProcessApprovalMode | (string & {});
  /** 多前置审批人指定本节点审批人的聚合策略：last 终签人决定 / union 全员汇总取并集（仅 prev_choose 多人模式） */
  chooseMultiPolicy?: ProcessChooseMultiPolicy | (string & {});
  /** 会签通过率（0~1 两位小数字符串，如 "1.00"；仅 approvalMode === "countersign" 时有效） */
  passRate?: string;
  /** 随机人数（正整数，默认 1；仅 assigneeStrategy === "random" && (approvalMode === "countersign" || approvalMode === "sequential_countersign" || approvalMode === "or_sign") 时可配，切走清空） */
  randomCount?: number;
  /** 候选用户 id 集合（逗号间隔，如 "1,2,3"） */
  candidateUsers?: string;
  /** 候选角色 id 集合（逗号间隔） */
  candidateRoles?: string;
  /** 候选部门 id 集合（逗号间隔；树形父子独立选择，选父只要父 id） */
  candidateDepts?: string;
  /** 操作按钮集合（逗号间隔，如 "pass,back,reject,transfer,delegate,copy,add_sign"） */
  actionButtons?: string;
  /** 转办选人范围：all / same_org / candidate_pool / specified */
  transferScope?: TaskAssigneeScope | (string & {});
  /** 转办独立候选用户 id 集合（逗号间隔，仅 transferScope=specified 时有效） */
  transferUsers?: string;
  /** 转办独立候选角色 id 集合（逗号间隔，仅 transferScope=specified 时有效） */
  transferRoles?: string;
  /** 转办独立候选部门 id 集合（逗号间隔，仅 transferScope=specified 时有效） */
  transferDepts?: string;
  /** 委派选人范围：all / same_org / candidate_pool / specified */
  delegateScope?: TaskAssigneeScope | (string & {});
  /** 委派独立候选用户 id 集合（逗号间隔，仅 delegateScope=specified 时有效） */
  delegateUsers?: string;
  /** 委派独立候选角色 id 集合（逗号间隔，仅 delegateScope=specified 时有效） */
  delegateRoles?: string;
  /** 委派独立候选部门 id 集合（逗号间隔，仅 delegateScope=specified 时有效） */
  delegateDepts?: string;
  /** 发起阶段是否允许手动抄送（仅 startEvent 使用） */
  allowCopy?: boolean;
  /** 抄送选人范围：all / same_org / candidate_pool / specified（startEvent 与 userTask 共用） */
  copyScope?: TaskAssigneeScope | (string & {});
  /** 手动抄送独立候选用户 id 集合（逗号间隔，仅 copyScope=specified 时有效） */
  copyUsers?: string;
  /** 手动抄送独立候选角色 id 集合（逗号间隔，仅 copyScope=specified 时有效） */
  copyRoles?: string;
  /** 手动抄送独立候选部门 id 集合（逗号间隔，仅 copyScope=specified 时有效） */
  copyDepts?: string;
  /** 加签选人范围：all / same_org / candidate_pool / specified */
  addSignScope?: TaskAssigneeScope | (string & {});
  /** 加签独立候选用户 id 集合（逗号间隔，仅 addSignScope=specified 时有效） */
  addSignUsers?: string;
  /** 加签独立候选角色 id 集合（逗号间隔，仅 addSignScope=specified 时有效） */
  addSignRoles?: string;
  /** 加签独立候选部门 id 集合（逗号间隔，仅 addSignScope=specified 时有效） */
  addSignDepts?: string;
  /** 驳回方式（勾选「驳回」后显示）：prev 上一节点 / specific 驳回到指定节点 / choose 用户自选 */
  backType?: string;
  /** 驳回节点 id（backType=specific 时显示；当前流程内某 userTask 的 id） */
  backNodeId?: string;
  /** 驳回可选目标白名单（仅 backType=choose 时有效，逗号分隔 userTask id 串；空=不限） */
  backCandidateNodeIds?: string;
  /** 回退后任务分配策略：auto 智能默认（有上次办理人则派回，无则按配置重分配）/ last_handler 派给上次办理人 / reassign 按 candidate 重分配 */
  backAssigneePolicy?: string;
  /** 退回重提后的流转策略：normal 按原流程重走 / direct_return 直返本节点 / choose_on_back 驳回时由操作人选择 */
  backReturnStrategy?: string;
  /** 直返网关防绕过开关（backReturnStrategy 为 direct_return / choose_on_back 时有效，默认 true） */
  backGatewayGuard?: boolean;
  /** 并行/包容分支活跃时的退回粒度：collapse_all 撤销全部分支收敛 / current_branch_only 仅退当前分支 / forbid_in_parallel 并行中禁退 */
  backParallelPolicy?: string;
  /** 目标侧属性（任意 userTask 常驻，默认 true）：false 标记为不可逆节点，禁止退回至此及跨过本节点退回上游 */
  backTargetAllowed?: boolean;
  /** 目标会签节点重审粒度（approvalMode === "countersign" || "sequential_countersign" 时显示）：re_approve_all 全员重审 / skip_approved 上次已通过免重审 */
  backMultiInstancePolicy?: string;
  /** 是否开启自审批自动通过（String："1" 开启 / "0" 关闭；默认不开启。处理人为申请人时自动通过） */
  autoApproveIfSelf?: string;
  /** 候选 id → 展示名 的运行时映射（__ 前缀，保存前 stripNode 剥离，不入库） */
  __names?: Record<string, string>;

  /** 是否继承主表单字段（仅开始/用户任务；主表单=流程 globalFormBinding 绑定的表单，未选好表单+版本时不可勾选） */
  inheritMainForm?: boolean;
  /** 字段权限（仅 inheritMainForm 勾选时可配；仅收录非默认权限，VISIBLE 不入库；元素见 types/process ProcessNodeFieldPermission） */
  fieldPermissions?: ProcessNodeFieldPermission[];

  // ---- serviceTask 专属（BPMN 服务任务配置）----
  /** 委托表达式（后端服务 bean 名，如 "delegateDemoService"） */
  delegateExpression?: string;
  /** 异步开启 */
  async?: boolean;

  // ---- ccNode 专属（自动抄送节点）----
  /** 自动抄送用户 id 集合（逗号间隔） */
  ccUsers?: string;
  /** 自动抄送角色 id 集合（逗号间隔） */
  ccRoles?: string;
  /** 自动抄送部门 id 集合（逗号间隔） */
  ccDepts?: string;
}

export type ProcessFlowNode = Node<ProcessNodeData, ProcessNodeKind>;

/** 连线（sequenceFlow）业务数据：存 edge.data，随 rawData 保存。 */
export interface ProcessEdgeData extends Record<string, unknown> {
  /** 连线名称（与 React Flow 原生 edge.label 双写一份，方便后端统一从 data 读） */
  label?: string;
  /** 连线备注/描述（label 走 React Flow 原生 edge.label 直接渲染在线上，同时同步进 data.label） */
  description?: string;
  /** 用户显式指定/重连过端口：拖动节点时保留手动选口，不再被自动选口覆写 */
  portLocked?: boolean;
  /** 手动微调的正交中间折点（拖线段产生；清空或自动整理后回退自动避障路由） */
  waypoints?: Array<{ x: number; y: number }>;

  // ---- 网关出边专属（仅排他/包容网关的出边可配置）----
  /** 是否默认分支（默认 false） */
  isDefault?: boolean;
  /** 条件类型：NATIVE 传统表达式 / CUSTOM 自定义 */
  conditionType?: string;
  /** 传统表达式内容（仅 conditionType=NATIVE 时显示/有效） */
  nativeExpression?: string;
  /** 自定义条件树（仅 conditionType=CUSTOM 时有效；根为 AND/OR 组，元素见 types/process ProcessGatewayConditionNode） */
  ruleTree?: ProcessGatewayConditionNode[];
}

/** 节点分组（左栏分组展示 + 后续扩展用） */
export type ProcessNodeGroup = "事件" | "任务" | "网关";

/** 形状族：决定用哪个节点组件渲染 */
export type NodeShape = "event" | "task" | "gateway";

export interface KindMeta {
  kind: ProcessNodeKind;
  label: string;
  group: ProcessNodeGroup;
  shape: NodeShape;
  icon: LucideIcon;
  /** 连接锚点：开始仅出、结束仅进、任务/网关进出都有 */
  target: boolean;
  source: boolean;
  /** 出线数上限（BPMN：标准开始事件仅一条 outgoing sequenceFlow）。undefined=不限 */
  maxOut?: number;
  /** 入线数上限。undefined=不限 */
  maxIn?: number;
  /** 是否唯一（开始/结束全图各一） */
  unique: boolean;
  /** 形状配色（语义 token，跟随主题） */
  card: string;
  iconChip: string;
}

export const PROCESS_NODE_REGISTRY: Record<ProcessNodeKind, KindMeta> = {
  startEvent: {
    kind: "startEvent",
    label: "开始",
    group: "事件",
    shape: "event",
    icon: Play,
    target: false,
    source: true,
    maxOut: 1,
    unique: true,
    card: "border-emerald-500/60 bg-emerald-500/10",
    iconChip: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  },
  endEvent: {
    kind: "endEvent",
    label: "结束",
    group: "事件",
    shape: "event",
    icon: Square,
    target: true,
    source: false,
    unique: true,
    card: "border-rose-500/60 bg-rose-500/10",
    iconChip: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
  },
  serviceTask: {
    kind: "serviceTask",
    label: "服务任务",
    group: "任务",
    shape: "task",
    icon: Settings,
    target: true,
    source: true,
    // 任务=顺序活动，最多 1 条出边；分支走排他/包容网关、并行走向并行网关（条件挂网关出线）。
    maxOut: 1,
    unique: false,
    card: "border-primary/50 bg-primary/10",
    iconChip: "bg-primary/15 text-primary",
  },
  ccNode: {
    kind: "ccNode",
    label: "抄送节点",
    group: "任务",
    shape: "task",
    icon: Send,
    target: true,
    source: true,
    maxOut: 1,
    unique: false,
    card: "border-cyan-500/50 bg-cyan-500/10",
    iconChip: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
  },
  userTask: {
    kind: "userTask",
    label: "用户任务",
    group: "任务",
    shape: "task",
    icon: User,
    target: true,
    source: true,
    maxOut: 1,
    unique: false,
    card: "border-sky-500/50 bg-sky-500/10",
    iconChip: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  },
  exclusiveGateway: {
    kind: "exclusiveGateway",
    label: "排他网关",
    group: "网关",
    shape: "gateway",
    icon: X,
    target: true,
    source: true,
    unique: false,
    card: "border-amber-500/60 bg-amber-500/10",
    iconChip: "text-amber-600 dark:text-amber-400",
  },
  parallelGateway: {
    kind: "parallelGateway",
    label: "并行网关",
    group: "网关",
    shape: "gateway",
    icon: Plus,
    target: true,
    source: true,
    unique: false,
    card: "border-violet-500/60 bg-violet-500/10",
    iconChip: "text-violet-600 dark:text-violet-400",
  },
  inclusiveGateway: {
    kind: "inclusiveGateway",
    label: "包容网关",
    group: "网关",
    shape: "gateway",
    icon: CircleDot,
    target: true,
    source: true,
    unique: false,
    card: "border-teal-500/60 bg-teal-500/10",
    iconChip: "text-teal-600 dark:text-teal-400",
  },
};

export const PROCESS_NODE_LIST = Object.values(PROCESS_NODE_REGISTRY);

// 申请节点（节点面板预设）：本质是固定 id=applyNode、预置「申请人自审」配置的 userTask。
// 不作为独立 BPMN type 注册（后端 node.type 即元素 tag），落库 type 仍为 userTask，
// 画布渲染/节点配置（UserTaskConfig）天然复用。id 固定 → 全图唯一。
export const APPLY_NODE = {
  /** 面板/拖拽标识（非 BPMN type，onDrop 特判） */
  kind: "__applyNode",
  /** 面板显示名 */
  label: "申请节点",
  /** 节点默认名称（落库 node.data.label） */
  nodeLabel: "申请人",
  /** 固定节点 id（NCName，全图唯一） */
  nodeId: "applyNode",
  group: "任务" as ProcessNodeGroup,
  icon: UserCheck,
  iconChip: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  /** 预置配置：申请人本人 + 单人审批 + 操作按钮默认「通过」（自动通过默认不勾选） */
  data: {
    assigneeStrategy: "applicant_self",
    approvalMode: "single",
    actionButtons: "pass",
  } satisfies Partial<ProcessNodeData>,
};

// 新拖入节点的默认名称：「类型标签+（当前同类型节点数+1)」（用户任务2）。简单计数即可——
// 序号只是帮区分，重名无害（节点靠内部 id 区分）。开始/结束唯一节点不加序号（用默认标签）。
export function nextKindLabel(kind: ProcessNodeKind, nodes: ProcessFlowNode[]): string {
  const meta = PROCESS_NODE_REGISTRY[kind];
  if (meta.unique) return meta.label;
  const count = nodes.filter((n) => n.type === kind).length;
  return `${meta.label}${count + 1}`;
}

// 画布形状显示 label（新节点 label 已含序号「用户任务2」，创建时 nextKindLabel 写入）；空回退类型标签。

// 节点右键回调（模块级）：节点组件是 nodeTypes 稳定引用、拿不到外层闭包，
// 右键时经此把「节点 id + 屏幕坐标」交给外层 ProcessDesigner 打开 ContextMenu。
export const processNodeContextHandler: {
  current: ((nodeId: string, e: { clientX: number; clientY: number }) => void) | null;
} = { current: null };

// 命中检测（供「拖节点插入连线」用，官方 drop-on-edge 思路）：屏幕坐标下是否有 edge 交互热区
// （.react-flow__edge-interaction，由 defaultEdgeOptions.interactionWidth 加宽），返回该 edge id。
// onNodeDrag（画布内拖动）与 onDrop（面板拖入）共用。
export function hitEdgeIdAt(clientX: number, clientY: number): string | null {
  const el = document
    .elementsFromPoint(clientX, clientY)
    .find((n) => n.classList.contains("react-flow__edge-interaction"));
  return el?.closest(".react-flow__edge")?.getAttribute("data-id") ?? null;
}

// ---- 共享 ----

function useMeta(type?: string): KindMeta {
  return PROCESS_NODE_REGISTRY[(type as ProcessNodeKind) ?? "serviceTask"];
}

function onContextMenu(id: string, e: React.MouseEvent) {
  e.preventDefault();
  e.stopPropagation();
  processNodeContextHandler.current?.(id, e);
}

// 名称标签：统一放图形正下方（不挤压形状）。带轻底色遮罩，避免网关/事件底部出线穿过文字影响可读性。
function NodeLabel({ text, active }: { text: string; active?: boolean }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute left-1/2 top-full mt-1 w-max max-w-32 -translate-x-1/2 break-words rounded-xs bg-background/85 px-1 py-0.5 text-center text-[11px] font-medium leading-tight",
        active ? "text-foreground" : "text-muted-foreground",
      )}
    >
      {text}
    </div>
  );
}

// 节点四向连接锚点（统一复用于事件/任务/网关，配合 ConnectionMode.Loose）：
// - 开始事件（仅出）：4 个 type="source" + isConnectableEnd={false}
// - 结束事件（仅进）：4 个 type="target" + isConnectableStart={false}
// - 任务/网关（双向）：4 个 type="source"（Loose 模式下可同时作为入/出端，无需叠加双 Handle）
// 视觉圆点由 flow.css 控制（含 20×20 扩展热区、静止弱化/悬停或连线期显亮、只读画布全隐藏）。
const PORT_SPECS: ReadonlyArray<{ id: "top" | "right" | "bottom" | "left"; position: Position }> = [
  { id: "left", position: Position.Left },
  { id: "right", position: Position.Right },
  { id: "top", position: Position.Top },
  { id: "bottom", position: Position.Bottom },
];

function NodeHandles({ target, source }: { target: boolean; source: boolean }) {
  const handleType = source ? "source" : "target";
  const isOut = source && !target;
  const isIn = target && !source;
  return (
    <>
      {PORT_SPECS.map((p) => (
        <Handle
          key={p.id}
          id={p.id}
          type={handleType}
          position={p.position}
          isConnectableStart={source}
          isConnectableEnd={target}
          className={cn(
            "!z-10",
            isOut && "flow-handle-out",
            isIn && "flow-handle-in",
            source && target && "flow-handle-io",
          )}
        />
      ))}
    </>
  );
}

// 节点运行时视觉状态类（Event/Task/Gateway 三族共用，避免三处重复且防漏项）。
function nodeStateClasses(d: ProcessNodeData, selected?: boolean) {
  return cn(
    selected && FLOW_NODE_SELECTED,
    d.__active && "flow-node-active",
    d.__done && "flow-node-done",
    d.__current && "flow-node-current",
    !d.__active && d.__error && "flow-node-error",
    !d.__active && !d.__error && d.__warning && "flow-node-warning",
    d.__selected && FLOW_NODE_SELECTED,
  );
}

// ---- 事件：圆形（开始单圈 / 结束双圈），固定尺寸 ----
function EventNode({ id, data, type, selected }: NodeProps) {
  const meta = useMeta(type);
  const d = (data ?? {}) as ProcessNodeData;
  const Icon = meta.icon;
  const isEnd = meta.kind === "endEvent";
  return (
    <div onContextMenu={(e) => onContextMenu(id, e)} className="relative flex items-center justify-center">
      <NodeHandles target={meta.target} source={meta.source} />
      {/* 结束=双圈（外套一圈），开始=单圈 */}
      <div
        className={cn(
          "flex items-center justify-center rounded-full transition-shadow",
          isEnd ? "h-11 w-11 border-2 p-0.5" : "h-10 w-10 border-2",
          meta.card,
          nodeStateClasses(d, selected),
        )}
      >
        <div
          className={cn(
            "flex items-center justify-center rounded-full",
            isEnd ? "h-full w-full border-2" : "h-full w-full",
            isEnd && meta.card,
          )}
        >
          <Icon className={cn("h-4 w-4", meta.iconChip)} />
        </div>
      </div>
      <NodeLabel text={d.label || meta.label} active={selected} />
    </div>
  );
}

// ---- 任务：圆角矩形（固定尺寸），图标 + 内嵌文字 ----
function TaskNode({ id, data, type, selected }: NodeProps) {
  const meta = useMeta(type);
  const d = (data ?? {}) as ProcessNodeData;
  const Icon = meta.icon;
  return (
    <div
      onContextMenu={(e) => onContextMenu(id, e)}
      className={cn(
        // 固定尺寸（w-32 h-8，不可调）；内容居中，过长省略。
        "relative flex h-8 w-32 items-center justify-center gap-1 rounded-md border bg-card px-1.5 py-1 shadow-sm transition-shadow",
        meta.card,
        nodeStateClasses(d, selected),
      )}
    >
      <NodeHandles target={meta.target} source={meta.source} />
      <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded", meta.iconChip)}>
        <Icon className="h-2.5 w-2.5" />
      </span>
      <span title={d.label || meta.label} className="min-w-0 flex-1 truncate text-center text-[11px] font-medium leading-tight">
        {d.label || meta.label}
      </span>
    </div>
  );
}

// ---- 网关：菱形（内嵌符号 X/+/○），外框 h-14 w-14（56×56），内菱形 h-10 w-10 旋转 45° 对角线≈56.5px，
// 四个尖角精准落在外框四边中点，四向锚点与菱形顶点完全重合，布局/避障尺寸也与视觉外轮廓一致。 ----
function GatewayNode({ id, data, type, selected }: NodeProps) {
  const meta = useMeta(type);
  const d = (data ?? {}) as ProcessNodeData;
  const Icon = meta.icon;
  return (
    <div onContextMenu={(e) => onContextMenu(id, e)} className="relative flex h-14 w-14 items-center justify-center">
      <NodeHandles target={meta.target} source={meta.source} />
      <div
        className={cn(
          "flex h-10 w-10 rotate-45 items-center justify-center rounded-[4px] border-2 transition-shadow",
          meta.card,
          nodeStateClasses(d, selected),
        )}
      >
        {/* 内容反向旋转回正 */}
        <Icon className={cn("h-4 w-4 -rotate-45", meta.iconChip)} />
      </div>
      <NodeLabel text={d.label || meta.label} active={selected} />
    </div>
  );
}

// nodeTypes 稳定引用（模块级），key=BPMN 元素名，按形状族选组件渲染。
export const processNodeTypes = {
  startEvent: EventNode,
  endEvent: EventNode,
  serviceTask: TaskNode,
  ccNode: TaskNode,
  userTask: TaskNode,
  exclusiveGateway: GatewayNode,
  parallelGateway: GatewayNode,
  inclusiveGateway: GatewayNode,
};

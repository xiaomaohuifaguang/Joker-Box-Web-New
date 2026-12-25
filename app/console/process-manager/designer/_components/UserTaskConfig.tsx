"use client";

import { useEffect } from "react";
import { AlertTriangle, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  CandidateDeptsSelect,
  CandidateRolesSelect,
  CandidateUsersSelect,
} from "./CandidateSelects";
import { InheritMainFormField } from "./InheritMainFormField";
import { selectorInitByIds } from "@/lib/api/user";
import type { Edge } from "@xyflow/react";
import {
  APPLY_NODE,
  type ProcessFlowNode,
  type ProcessNodeData,
} from "@/components/process-flow/nodes";
import { validationFieldHighlight } from "./ProcessValidationPanel";

// 审批类型（approvalType）。value 为字符串入 node.data。
const APPROVAL_TYPES = [
  { value: "0", label: "申请人自审" },
  { value: "1", label: "会签" },
  { value: "2", label: "或签" },
  { value: "3", label: "随机1人" },
  { value: "4", label: "认领" },
  { value: "5", label: "随机多人会签" },
  { value: "6", label: "随机多人或签" },
  { value: "7", label: "上一节点选择1人" },
  { value: "8", label: "上一节点选择多人会签" },
  { value: "9", label: "上一节点选择多人或签" },
];

// 申请人自审：申请人本人审批，无需候选人/通过率/随机人数等联动配置。
const SELF_REVIEW_TYPE = "0";
// 随机多人审批类型（可配 randomCount 随机人数）：随机多人会签5/或签6。
// 「上一节点选择」类（7/8/9）由上一节点选定人，不配随机人数。
const RANDOM_MULTI_TYPES = ["5", "6"];
// 会签类审批类型（可配 passRate 通过率）：会签1 / 随机多人会签5 / 上一节点选择多人会签8。
const COUNTERSIGN_TYPES = ["1", "5", "8"];

// 操作按钮（actionButtons）。value 入 node.data（逗号串），label 展示。
const ACTION_BUTTONS = [
  { value: "pass", label: "通过" },
  { value: "back", label: "驳回" },
  { value: "reject", label: "拒绝" },
];

// 驳回方式（backType，勾选「驳回」后显示）。
const BACK_TYPES = [
  { value: "prev", label: "上一节点" },
  { value: "specific", label: "驳回到指定节点" },
  { value: "choose", label: "用户自选" },
];

// 回退后任务分配策略（backAssigneePolicy，默认 auto）。
const BACK_ASSIGNEE_POLICIES = [
  { value: "auto", label: "智能默认", hint: "有上次办理人则派回，无则按配置重新分配" },
  { value: "last_handler", label: "派给上次办理人", hint: "" },
  { value: "reassign", label: "重新分配", hint: "按节点 candidate 配置" },
];

// 重提后流转策略（backReturnStrategy，默认 normal）。
const BACK_RETURN_STRATEGIES = [
  { value: "normal", label: "按原流程重走", hint: "目标节点修改重提后，按原流程图顺序重新审批" },
  { value: "direct_return", label: "修改后直返本节点", hint: "目标节点修改重提后，直接返回当前驳回节点" },
  { value: "choose_on_back", label: "驳回时由操作人选择", hint: "发起驳回时在弹窗中动态选择重走或直返" },
];

// 并行/包容分支活跃时的退回粒度（backParallelPolicy，默认 collapse_all）。
const BACK_PARALLEL_POLICIES = [
  { value: "collapse_all", label: "撤销全部分支统一收敛", hint: "存在并行活跃分支时，撤销其余分支并统一回退至目标节点" },
  { value: "current_branch_only", label: "仅退回当前同一分支", hint: "不打断兄弟并行分支；跨并行分叉网关退回时拦截报错" },
  { value: "forbid_in_parallel", label: "并行进行中禁止退回", hint: "存在多个并行活跃分支时禁止执行驳回" },
];

// 会签节点被退回时的重审粒度（backMultiInstancePolicy，默认 re_approve_all）。
const BACK_MULTI_INSTANCE_POLICIES = [
  { value: "re_approve_all", label: "全员重审", hint: "被退回至本会签节点时，所有会签人员重新审批" },
  { value: "skip_approved", label: "已通过人员免重审", hint: "仅未通过或新增人员重审，按整轮总人数折算通过率" },
];

function splitCsv(s?: string): string[] {
  return (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
}

// ===== 退回前置目标同源拓扑算法（与后端 BackEngine / ProcessDefinitionValidator 100% 对齐）=====
// 1. StrictUpstream(X) = ForwardReachable(startEvent, stopAt=X) ∩ BackwardReachableWithBarrier(X)
//    - 正向从 startEvent 出发、遇 X 不再向外扩散（防带环回边/多轮退回把下游误判为上游）
//    - 反向从 X 沿入边扩散、遇 backTargetAllowed===false 的不可逆 userTask 剪枝停止（不收录、不继续穿透）
// 2. branchScope(N) 成对深度计数（防并行汇合后退进并行块死锁 + current_branch_only 同分支约束）：
//    - 反向遍历遇并行/包容汇合（in>=2 && out<2）depth+1；遇分叉（out>=2）depth>0 则 depth-1，depth===0 命中分支入口连线 ID
function isParallelBlockGateway(type?: string): boolean {
  return type === "parallelGateway" || type === "inclusiveGateway";
}

function computeBranchScope(
  targetId: string,
  nodeById: ReadonlyMap<string, ProcessFlowNode>,
  inEdgesByNode: ReadonlyMap<string, Edge[]>,
  outEdgesByNode: ReadonlyMap<string, Edge[]>,
): string | null {
  const visited = new Set<string>([`${targetId}:0`]);
  const queue: Array<{ id: string; depth: number }> = [{ id: targetId, depth: 0 }];

  while (queue.length > 0) {
    const { id, depth } = queue.shift()!;
    for (const e of inEdgesByNode.get(id) ?? []) {
      const pred = nodeById.get(e.source);
      if (!pred) continue;
      let nextDepth = depth;
      if (isParallelBlockGateway(pred.type)) {
        const predOut = outEdgesByNode.get(pred.id)?.length ?? 0;
        const predIn = inEdgesByNode.get(pred.id)?.length ?? 0;
        if (predOut >= 2) {
          if (depth === 0) return e.id;
          nextDepth = depth - 1;
        } else if (predIn >= 2) {
          nextDepth = depth + 1;
        }
      }
      const nextKey = `${pred.id}:${nextDepth}`;
      if (!visited.has(nextKey)) {
        visited.add(nextKey);
        queue.push({ id: pred.id, depth: nextDepth });
      }
    }
  }
  return null;
}

function analyzeValidBackTargets(
  nodeId: string,
  nodes: ProcessFlowNode[],
  edges: Edge[],
  backParallelPolicy: string,
): {
  options: ProcessFlowNode[];
  emptyReason: string | null;
  hasBaseTargets: boolean;
  disableReason: string | null;
} {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const outEdgesByNode = new Map<string, Edge[]>();
  const inEdgesByNode = new Map<string, Edge[]>();

  for (const e of edges) {
    let outs = outEdgesByNode.get(e.source);
    if (!outs) {
      outs = [];
      outEdgesByNode.set(e.source, outs);
    }
    outs.push(e);
    let ins = inEdgesByNode.get(e.target);
    if (!ins) {
      ins = [];
      inEdgesByNode.set(e.target, ins);
    }
    ins.push(e);
  }

  // 1) 正向可达（从 startEvent 出发，遇到当前节点停止扩散）
  const startNode = nodes.find((n) => n.type === "startEvent");
  const forwardBeforeSelf = new Set<string>();
  let connectedFromStart = false;
  if (startNode) {
    const visited = new Set<string>([startNode.id]);
    const queue = [startNode.id];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur === nodeId) {
        connectedFromStart = true;
        continue;
      }
      forwardBeforeSelf.add(cur);
      for (const e of outEdgesByNode.get(cur) ?? []) {
        if (e.target === nodeId) {
          connectedFromStart = true;
          continue;
        }
        if (!visited.has(e.target)) {
          visited.add(e.target);
          queue.push(e.target);
        }
      }
    }
  }

  if (!connectedFromStart) {
    return {
      options: [],
      hasBaseTargets: false,
      disableReason: "请先从「开始」节点连线至当前节点后再开启驳回",
      emptyReason: "当前节点尚未从「开始」节点连通，请先连线形成上游路径，否则发布校验将不通过。",
    };
  }

  // 2) 反向可达（遇 backTargetAllowed === false 的不可逆 userTask 剪枝停止）
  const backwardAllowed = new Set<string>();
  const backwardVisited = new Set<string>([nodeId]);
  let hitIrreversibleBarrier = false;
  const bQueue = [nodeId];
  while (bQueue.length > 0) {
    const cur = bQueue.shift()!;
    for (const e of inEdgesByNode.get(cur) ?? []) {
      const srcId = e.source;
      if (backwardVisited.has(srcId)) continue;
      backwardVisited.add(srcId);
      const srcNode = nodeById.get(srcId);
      if (srcNode?.type === "userTask" && srcNode.data.backTargetAllowed === false) {
        if (forwardBeforeSelf.has(srcId)) hitIrreversibleBarrier = true;
        continue;
      }
      backwardAllowed.add(srcId);
      bQueue.push(srcId);
    }
  }

  // 3) 取严格前置上游 userTask，并套用并行块边界防死锁（规则 2）
  const scopeCache = new Map<string, string | null>();
  const scopeOf = (id: string) => {
    if (!scopeCache.has(id)) {
      scopeCache.set(id, computeBranchScope(id, nodeById, inEdgesByNode, outEdgesByNode));
    }
    return scopeCache.get(id)!;
  };
  const myScope = scopeOf(nodeId);

  const strictUpstreamTasks = nodes.filter(
    (n) =>
      n.id !== nodeId &&
      n.type === "userTask" &&
      forwardBeforeSelf.has(n.id) &&
      backwardAllowed.has(n.id),
  );

  const validBeforeParallelPolicy = strictUpstreamTasks.filter((t) => {
    const tScope = scopeOf(t.id);
    return tScope == null || tScope === myScope;
  });

  // 4) 若配置了 current_branch_only 且当前在并行分支内，仅保留同分支前置节点
  const options =
    backParallelPolicy === "current_branch_only" && myScope != null
      ? validBeforeParallelPolicy.filter((t) => scopeOf(t.id) === myScope)
      : validBeforeParallelPolicy;

  if (options.length > 0) {
    return { options, emptyReason: null, hasBaseTargets: true, disableReason: null };
  }

  if (validBeforeParallelPolicy.length > 0) {
    return {
      options: [],
      hasBaseTargets: true,
      disableReason: null,
      emptyReason:
        "当前节点在并行分支内且设为「仅退回当前同一分支」，同分支内无可退回前置节点；请改用「撤销全部分支统一收敛」或取消勾选驳回。",
    };
  }
  if (hitIrreversibleBarrier) {
    return {
      options: [],
      hasBaseTargets: false,
      disableReason: "上游用户任务已被不可逆节点截断，不可开启驳回",
      emptyReason: "上游用户任务已被不可逆节点截断，当前无合法可退回前置节点，直接发布将校验不通过。",
    };
  }
  return {
    options: [],
    hasBaseTargets: false,
    disableReason: "当前节点上游无可驳回的用户任务节点",
    emptyReason: "当前节点上游无合法可退回的用户任务节点，直接发布将校验不通过。",
  };
}

// 用户任务（userTask）属性配置：approvalType / passRate（仅会签）/ 候选用户/角色/部门。
// 候选值=逗号串入 node.data；展示名走 node.data.__names（运行时映射，保存前剥离）。
export function UserTaskConfig({
  node,
  nodes,
  edges,
  readOnly,
  mainFormBound,
  formId,
  formVersion,
  highlightField,
  onChange,
}: {
  node: ProcessFlowNode;
  /** 画布全部节点（驳回节点 backNodeId 枚举用） */
  nodes: ProcessFlowNode[];
  /** 画布全部连线（驳回节点按图反向可达算上游用） */
  edges: Edge[];
  readOnly: boolean;
  /** 流程是否已绑定表单+版本（决定「继承主表单字段」可否勾选） */
  mainFormBound: boolean;
  /** 主表单 id（继承主表单字段的字段权限配置用） */
  formId: string;
  /** 主表单版本（字段权限配置用） */
  formVersion: string;
  /** 当前预校验定位高亮的配置字段键名 */
  highlightField?: string | null;
  onChange: (patch: Partial<ProcessNodeData>) => void;
}) {
  const d = node.data;
  const approvalType = d.approvalType ?? "";
  const passRate = d.passRate ?? "1.00";
  const names = d.__names ?? {};
  const actionButtons = splitCsv(d.actionButtons);
  const backEnabled = actionButtons.includes("back");
  // 驳回默认值已显式落库（勾选「驳回」时写入），这里不再 ?? 兜底——保证「所见即所存」。
  const backType = d.backType ?? "prev";
  const backNodeId = d.backNodeId ?? "";
  const backCandidateNodeIds = splitCsv(d.backCandidateNodeIds);
  const backAssigneePolicy = d.backAssigneePolicy ?? "auto";
  const backReturnStrategy = d.backReturnStrategy ?? "normal";
  const backGatewayGuard = d.backGatewayGuard !== false;
  const backParallelPolicy = d.backParallelPolicy ?? "collapse_all";
  const backTargetAllowed = d.backTargetAllowed !== false;
  const backMultiInstancePolicy = d.backMultiInstancePolicy ?? "re_approve_all";
  // 随机人数（仅随机多人会签5/或签6 时可配；默认 1）。
  const randomCount = d.randomCount ?? 1;
  // 申请人自审：隐藏候选人/通过率/随机人数等联动配置（本人审批）。
  const isSelfReview = approvalType === SELF_REVIEW_TYPE;
  // 申请节点（固定 id=applyNode）：审批类型锁定「申请人自审」且禁开自审自动通过。
  const isApplyNode = node.id === APPLY_NODE.nodeId;
  // 自审批自动通过：String "1" 开 / "0" 关（默认关）。处理人为申请人时自动通过。
  const autoApproveIfSelf = d.autoApproveIfSelf === "1";

  // 驳回节点候选（backNodeId 与 backCandidateNodeIds 同源）及驳回按钮可用性判定。
  const {
    options: backNodeOptions,
    emptyReason: backEmptyReason,
    hasBaseTargets: hasBaseBackTargets,
    disableReason: backDisableReason,
  } = analyzeValidBackTargets(node.id, nodes, edges, backParallelPolicy);

  // 回显候选用户名：按已存 candidateUsers ids 拉展示名并入 __names（若无）。
  // 依赖 node.id + candidateUsers：切换到另一个 userTask 节点时必须重跑（否则两节点 candidateUsers 相同
  // 时 effect 不触发、第二节点 __names 缺失 → 显示 #id）。
  useEffect(() => {
    const ids = splitCsv(d.candidateUsers);
    const missing = ids.filter((id) => !names[id]);
    if (missing.length === 0) return;
    let cancelled = false;
    selectorInitByIds(missing.map(Number))
      .then((list) => {
        if (cancelled) return;
        const added: Record<string, string> = {};
        for (const u of list) added[String(u.id)] = u.nickname || u.username;
        if (Object.keys(added).length > 0) onChange({ __names: { ...names, ...added } });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // names 一并入 dep 会因 onChange 写 __names 而循环，故只读最新；node.id 保证切节点重跑。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id, d.candidateUsers]);

  // 合并展示名映射（选择器内部也会补，统一进 __names）。
  function mergeNames(added: Record<string, string>) {
    if (Object.keys(added).length === 0) return;
    onChange({ __names: { ...names, ...added } });
  }

  // passRate：限制 0.01~1 两位小数（匹配后端 0 < passRate <= 1，输入时宽松，失焦钳制）。仅会签显。
  function onPassRateChange(v: string) {
    onChange({ passRate: v });
  }
  function onPassRateBlur() {
    const n = Number(passRate);
    if (passRate.trim() === "" || Number.isNaN(n)) {
      onChange({ passRate: "1.00" });
      return;
    }
    const clamped = Math.min(1, Math.max(0.01, n));
    onChange({ passRate: clamped.toFixed(2) });
  }

  return (
    <div className="flex flex-col gap-3 border-t pt-3">
      <div
        data-validation-field="approvalType"
        className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "approvalType"))}
      >
        <Label className="text-xs">审批类型</Label>
        <Select
          value={approvalType}
          onValueChange={(v) => {
            const patch: Partial<ProcessNodeData> = { approvalType: v };
            // 选「随机多人会签/或签」（5/6）时补默认随机人数 1；切走则清掉。
            if (RANDOM_MULTI_TYPES.includes(v)) patch.randomCount = d.randomCount ?? 1;
            else patch.randomCount = undefined;
            // 选会签类（1/5/8）时补默认通过率；切走则清掉通过率与会签重审粒度。
            if (COUNTERSIGN_TYPES.includes(v)) {
              patch.passRate = d.passRate ?? "1.00";
            } else {
              patch.passRate = undefined;
              patch.backMultiInstancePolicy = undefined;
            }
            // 选「申请人自审」时清掉候选人配置（本人审批，无需候选用户/角色/部门）；切走不恢复。
            if (v === SELF_REVIEW_TYPE) {
              patch.candidateUsers = undefined;
              patch.candidateRoles = undefined;
              patch.candidateDepts = undefined;
            }
            onChange(patch);
          }}
          disabled={readOnly || isApplyNode}
        >
          <SelectTrigger className="h-9 w-full">
            <SelectValue placeholder="选择审批类型" />
          </SelectTrigger>
          <SelectContent position="popper">
            {APPROVAL_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 自审批自动通过：applyNode 禁止开启（退回后须停留在申请人处修改；旧草稿若已开允许关闭）。 */}
      <div
        data-validation-field="autoApproveIfSelf"
        className={cn(
          "flex items-center justify-between gap-2",
          validationFieldHighlight(highlightField, "autoApproveIfSelf"),
        )}
      >
        <Label htmlFor="auto-approve-if-self" className="text-xs">
          自审批自动通过
          <span className="block text-xs font-normal text-muted-foreground">
            {isApplyNode
              ? "申请节点不支持开启（退回后需停留申请人修改）"
              : "处理人为申请人时自动通过"}
          </span>
        </Label>
        <Switch
          id="auto-approve-if-self"
          checked={autoApproveIfSelf}
          disabled={readOnly || (isApplyNode && !autoApproveIfSelf)}
          onCheckedChange={(c) => onChange({ autoApproveIfSelf: c === true ? "1" : "0" })}
        />
      </div>

      {/* 目标侧通用属性（任意 userTask 常驻，与本节点是否开启驳回无关）：关闭即标记为不可逆节点。 */}
      <div
        data-validation-field="backTargetAllowed"
        className={cn(
          "flex items-center justify-between gap-2",
          validationFieldHighlight(highlightField, "backTargetAllowed"),
        )}
      >
        <Label htmlFor="back-target-allowed" className="text-xs">
          允许作为退回目标
          <span className="block text-xs font-normal text-muted-foreground">
            {backTargetAllowed
              ? "关闭后标记为不可逆节点（如已打款/已签章）"
              : "不可逆节点：禁止退回至此及跨过本节点退回上游"}
          </span>
        </Label>
        <Switch
          id="back-target-allowed"
          checked={backTargetAllowed}
          disabled={readOnly}
          onCheckedChange={(c) => onChange({ backTargetAllowed: c === true })}
        />
      </div>

      {COUNTERSIGN_TYPES.includes(approvalType) && (
        <>
          <div
            data-validation-field="passRate"
            className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "passRate"))}
          >
            <Label htmlFor="pass-rate" className="text-xs">会签通过率（0.01~1，两位小数）</Label>
            <Input
              id="pass-rate"
              type="number"
              min={0.01}
              max={1}
              step={0.01}
              value={passRate}
              disabled={readOnly}
              onChange={(e) => onPassRateChange(e.target.value)}
              onBlur={onPassRateBlur}
              className="h-9"
            />
          </div>

          <div
            data-validation-field="backMultiInstancePolicy"
            className={cn(
              "grid gap-1.5",
              validationFieldHighlight(highlightField, "backMultiInstancePolicy"),
            )}
          >
            <Label className="text-xs">被退回时重审粒度</Label>
            <Select
              value={backMultiInstancePolicy}
              onValueChange={(v) => onChange({ backMultiInstancePolicy: v })}
              disabled={readOnly}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="选择重审粒度" />
              </SelectTrigger>
              <SelectContent position="popper">
                {BACK_MULTI_INSTANCE_POLICIES.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs leading-snug text-muted-foreground">
              {BACK_MULTI_INSTANCE_POLICIES.find((p) => p.value === backMultiInstancePolicy)?.hint}
            </p>
          </div>
        </>
      )}

      {/* 随机人数：仅「随机多人会签/或签」（5/6）显示。正整数，默认 1，失焦钳制。 */}
      {RANDOM_MULTI_TYPES.includes(approvalType) && (
        <div
          data-validation-field="randomCount"
          className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "randomCount"))}
        >
          <Label htmlFor="random-count" className="text-xs">随机人数</Label>
          <Input
            id="random-count"
            type="number"
            min={1}
            step={1}
            value={randomCount}
            disabled={readOnly}
            onChange={(e) => {
              const n = parseInt(e.target.value, 10);
              onChange({ randomCount: Number.isNaN(n) ? 1 : n });
            }}
            onBlur={() => onChange({ randomCount: Math.max(1, Math.round(randomCount)) })}
            className="h-9"
          />
        </div>
      )}

      {/* 候选用户/角色/部门：申请人自审时隐藏（本人审批，无需候选人）。 */}
      {!isSelfReview && (
        <div
          data-validation-field="candidateUsers"
          className={cn(
            "flex flex-col gap-3",
            validationFieldHighlight(highlightField, "candidateUsers"),
          )}
        >
          <div className="grid gap-1.5">
            <Label className="text-xs">候选用户</Label>
            <CandidateUsersSelect
              value={d.candidateUsers ?? ""}
              names={names}
              disabled={readOnly}
              onChange={(ids, added) => {
                onChange({ candidateUsers: ids });
                mergeNames(added);
              }}
            />
          </div>

          <div className="grid gap-1.5">
            <Label className="text-xs">候选角色</Label>
            <CandidateRolesSelect
              value={d.candidateRoles ?? ""}
              disabled={readOnly}
              onChange={(ids, added) => {
                onChange({ candidateRoles: ids });
                mergeNames(added);
              }}
            />
          </div>

          <div className="grid gap-1.5">
            <Label className="text-xs">候选部门</Label>
            <CandidateDeptsSelect
              value={d.candidateDepts ?? ""}
              disabled={readOnly}
              onChange={(ids, added) => {
                onChange({ candidateDepts: ids });
                mergeNames(added);
              }}
            />
          </div>
        </div>
      )}

      {/* 操作按钮：固定枚举多选，逗号串入 node.data.actionButtons。无基础合法前置时禁新勾选「驳回」，已勾选允许取消（取消后即恢复禁用）。 */}
      <div
        data-validation-field="actionButtons"
        className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "actionButtons"))}
      >
        <Label className="text-xs">操作按钮</Label>
        <TooltipProvider>
          <div className="flex flex-wrap gap-1.5">
            {ACTION_BUTTONS.map((b) => {
              const on = actionButtons.includes(b.value);
              const backBlocked = b.value === "back" && !on && !hasBaseBackTargets;
              const chipDisabled = readOnly || backBlocked;
              const chip = (
                <button
                  key={b.value}
                  type="button"
                  disabled={chipDisabled}
                  onClick={() => {
                    const next = on
                      ? actionButtons.filter((x) => x !== b.value)
                      : [...actionButtons, b.value];
                    const patch: Partial<ProcessNodeData> = { actionButtons: next.join(",") };
                    if (b.value === "back" && on) {
                      // 取消勾选「驳回」时仅清 7 项发起驳回侧字段，保留目标侧 backTargetAllowed / backMultiInstancePolicy。
                      patch.backType = undefined;
                      patch.backNodeId = undefined;
                      patch.backCandidateNodeIds = undefined;
                      patch.backAssigneePolicy = undefined;
                      patch.backReturnStrategy = undefined;
                      patch.backGatewayGuard = undefined;
                      patch.backParallelPolicy = undefined;
                    } else if (b.value === "back" && !on) {
                      // 勾选「驳回」时显式写入默认值，保证所见即所存。
                      patch.backType = "prev";
                      patch.backAssigneePolicy = "auto";
                      patch.backReturnStrategy = "normal";
                      patch.backParallelPolicy = "collapse_all";
                    }
                    onChange(patch);
                  }}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors",
                    on
                      ? "border-primary bg-primary/10 text-primary"
                      : "bg-background text-muted-foreground hover:bg-accent",
                    chipDisabled && "cursor-not-allowed opacity-50 hover:bg-background",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-3.5 w-3.5 items-center justify-center rounded-full border",
                      on && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {on && <Check className="h-2.5 w-2.5" />}
                  </span>
                  {b.label}
                </button>
              );

              if (backBlocked && !readOnly && backDisableReason) {
                return (
                  <Tooltip key={b.value}>
                    <TooltipTrigger asChild>
                      <span tabIndex={0} className="inline-flex cursor-not-allowed">
                        {chip}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      {backDisableReason}
                    </TooltipContent>
                  </Tooltip>
                );
              }
              return chip;
            })}
          </div>
        </TooltipProvider>
      </div>

      {/* 驳回配置：勾选「驳回」后显示。 */}
      {backEnabled && (
        <div className="flex flex-col gap-3 rounded-md border bg-muted/30 p-3">
          {backEmptyReason && (
            <div className="flex items-start gap-1.5 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-xs leading-relaxed text-warning">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{backEmptyReason}</span>
            </div>
          )}
          <div
            data-validation-field="backType"
            className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "backType"))}
          >
            <Label className="text-xs">驳回方式</Label>
            <Select
              value={backType}
              onValueChange={(v) => {
                const patch: Partial<ProcessNodeData> = { backType: v };
                if (v !== "specific") patch.backNodeId = undefined;
                if (v !== "choose") patch.backCandidateNodeIds = undefined;
                onChange(patch);
              }}
              disabled={readOnly}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="选择驳回方式" />
              </SelectTrigger>
              <SelectContent position="popper">
                {BACK_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {backType === "specific" && (
            <div
              data-validation-field="backNodeId"
              className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "backNodeId"))}
            >
              <Label className="text-xs">驳回节点</Label>
              {backNodeOptions.length === 0 ? (
                <p className="rounded-md border border-dashed px-2.5 py-2 text-xs text-muted-foreground">
                  无可驳回的上游用户任务节点
                </p>
              ) : (
                <Select
                  value={backNodeId}
                  onValueChange={(v) => onChange({ backNodeId: v })}
                  disabled={readOnly}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue placeholder="选择驳回到的节点" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {backNodeOptions.map((n) => (
                      <SelectItem key={n.id} value={n.id}>
                        {n.data.label || n.id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          {backType === "choose" && (
            <div
              data-validation-field="backCandidateNodeIds"
              className={cn(
                "grid gap-1.5",
                validationFieldHighlight(highlightField, "backCandidateNodeIds"),
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">可选目标白名单（可选）</Label>
                {!readOnly && backCandidateNodeIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ backCandidateNodeIds: undefined })}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    清空
                  </button>
                )}
              </div>
              {backNodeOptions.length === 0 ? (
                <p className="rounded-md border border-dashed px-2.5 py-2 text-xs text-muted-foreground">
                  暂无可约束的上游用户任务节点
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {backNodeOptions.map((n) => {
                    const checked = backCandidateNodeIds.includes(n.id);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        disabled={readOnly}
                        onClick={() => {
                          const next = checked
                            ? backCandidateNodeIds.filter((x) => x !== n.id)
                            : [...backCandidateNodeIds, n.id];
                          onChange({
                            backCandidateNodeIds: next.length > 0 ? next.join(",") : undefined,
                          });
                        }}
                        className={cn(
                          "flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors",
                          checked
                            ? "border-primary bg-primary/10 text-primary"
                            : "bg-background text-muted-foreground hover:bg-accent",
                          readOnly && "cursor-not-allowed opacity-60",
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border",
                            checked && "border-primary bg-primary text-primary-foreground",
                          )}
                        >
                          {checked && <Check className="h-2.5 w-2.5" />}
                        </span>
                        <span className="truncate">{n.data.label || n.id}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="text-xs leading-snug text-muted-foreground">
                {backCandidateNodeIds.length === 0
                  ? "未选择表示不限范围（所有合规上游历史节点均可选）"
                  : `已限定 ${backCandidateNodeIds.length} 个候选目标节点`}
              </p>
            </div>
          )}

          <div
            data-validation-field="backAssigneePolicy"
            className={cn(
              "grid gap-1.5",
              validationFieldHighlight(highlightField, "backAssigneePolicy"),
            )}
          >
            <Label className="text-xs">回退后任务分配策略</Label>
            <Select
              value={backAssigneePolicy}
              onValueChange={(v) => onChange({ backAssigneePolicy: v })}
              disabled={readOnly}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="选择分配策略" />
              </SelectTrigger>
              <SelectContent position="popper">
                {BACK_ASSIGNEE_POLICIES.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs leading-snug text-muted-foreground">
              {BACK_ASSIGNEE_POLICIES.find((p) => p.value === backAssigneePolicy)?.hint ??
                "有上次办理人则派回，无则按配置重新分配"}
            </p>
          </div>

          {/* 重提后流转策略：normal / direct_return / choose_on_back */}
          <div
            data-validation-field="backReturnStrategy"
            className={cn(
              "grid gap-1.5",
              validationFieldHighlight(highlightField, "backReturnStrategy"),
            )}
          >
            <Label className="text-xs">重提后流转策略</Label>
            <Select
              value={backReturnStrategy}
              onValueChange={(v) => {
                const patch: Partial<ProcessNodeData> = { backReturnStrategy: v };
                if (v === "direct_return" || v === "choose_on_back") {
                  patch.backGatewayGuard = d.backGatewayGuard ?? true;
                } else {
                  patch.backGatewayGuard = undefined;
                }
                onChange(patch);
              }}
              disabled={readOnly}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="选择重提后流转策略" />
              </SelectTrigger>
              <SelectContent position="popper">
                {BACK_RETURN_STRATEGIES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs leading-snug text-muted-foreground">
              {BACK_RETURN_STRATEGIES.find((s) => s.value === backReturnStrategy)?.hint}
            </p>
          </div>

          {(backReturnStrategy === "direct_return" || backReturnStrategy === "choose_on_back") && (
            <div
              data-validation-field="backGatewayGuard"
              className={cn(
                "flex items-center justify-between gap-2",
                validationFieldHighlight(highlightField, "backGatewayGuard"),
              )}
            >
              <Label htmlFor="back-gateway-guard" className="text-xs">
                网关防绕过
                <span className="block text-xs font-normal text-muted-foreground">
                  表单条件字段变更导致网关路由变化时，自动降级重走流程
                </span>
              </Label>
              <Switch
                id="back-gateway-guard"
                checked={backGatewayGuard}
                disabled={readOnly}
                onCheckedChange={(c) => onChange({ backGatewayGuard: c === true })}
              />
            </div>
          )}

          {/* 并行/包容分支活跃时的退回粒度 */}
          <div
            data-validation-field="backParallelPolicy"
            className={cn(
              "grid gap-1.5",
              validationFieldHighlight(highlightField, "backParallelPolicy"),
            )}
          >
            <Label className="text-xs">并行分支退回粒度</Label>
            <Select
              value={backParallelPolicy}
              onValueChange={(v) => onChange({ backParallelPolicy: v })}
              disabled={readOnly}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="选择并行退回粒度" />
              </SelectTrigger>
              <SelectContent position="popper">
                {BACK_PARALLEL_POLICIES.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs leading-snug text-muted-foreground">
              {BACK_PARALLEL_POLICIES.find((p) => p.value === backParallelPolicy)?.hint}
            </p>
          </div>
        </div>
      )}

      {/* 是否继承主表单字段：仅流程绑定了表单才可勾选；勾选后展开字段权限配置。 */}
      <InheritMainFormField
        value={d.inheritMainForm ?? false}
        fieldPermissions={d.fieldPermissions ?? []}
        formId={formId}
        formVersion={formVersion}
        mainFormBound={mainFormBound}
        readOnly={readOnly}
        highlightField={highlightField}
        onChange={onChange}
      />
    </div>
  );
}

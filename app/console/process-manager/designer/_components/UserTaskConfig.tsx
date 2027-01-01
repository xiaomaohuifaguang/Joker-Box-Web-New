"use client";

import { useState } from "react";
import { AlertTriangle, ChevronRight, Eye, SlidersHorizontal } from "lucide-react";
import type { Edge } from "@xyflow/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  APPLY_NODE,
  type ProcessFlowNode,
  type ProcessNodeData,
} from "@/components/process-flow/nodes";
import type { ProcessApprovalMode, ProcessAssigneeStrategy } from "@/types";
import {
  CandidatePoolFields,
  parseCsvIds,
  useCandidateUserNames,
} from "./CandidateSelects";
import { InheritMainFormField } from "./InheritMainFormField";
import { InspectorSection } from "./InspectorPrimitives";
import { validationFieldHighlight } from "./ProcessValidationPanel";
import {
  SCOPE_ACTION_META,
  USER_TASK_ACTIONS,
  USER_TASK_ACTION_FIELD_TO_KEY,
  UserTaskActionsDialog,
  isScopeActionKey,
  summarizeUserTaskAction,
  type UserTaskActionKey,
} from "./UserTaskActionsDialog";

// 审批人分配策略与合法办理模式矩阵（单一真源，与后端 AssigneeStrategyEnum 对齐）。
const ASSIGNEE_STRATEGIES: ReadonlyArray<{
  value: ProcessAssigneeStrategy;
  label: string;
  shortLabel: string;
  modes: readonly ProcessApprovalMode[];
}> = [
  {
    value: "applicant_self",
    label: "申请人本人",
    shortLabel: "申请人本人",
    modes: ["single"],
  },
  {
    value: "specified",
    label: "指定候选范围",
    shortLabel: "指定",
    modes: ["single", "claim", "countersign", "sequential_countersign", "or_sign"],
  },
  {
    value: "random",
    label: "候选范围随机抽取",
    shortLabel: "随机",
    modes: ["single", "countersign", "sequential_countersign", "or_sign"],
  },
  {
    value: "prev_choose",
    label: "上一节点指定",
    shortLabel: "上节点选",
    modes: ["single", "countersign", "sequential_countersign", "or_sign"],
  },
];

// 审批办理模式（单一真源，与后端 ApprovalModeEnum 对齐）。
const APPROVAL_MODES: ReadonlyArray<{
  value: ProcessApprovalMode;
  label: string;
}> = [
  { value: "single", label: "单人审批" },
  { value: "claim", label: "候选池认领" },
  { value: "countersign", label: "并行会签" },
  { value: "sequential_countersign", label: "顺序会签" },
  { value: "or_sign", label: "并行或签" },
];

// 会签节点被退回时的重审粒度（backMultiInstancePolicy，默认 re_approve_all）。
const BACK_MULTI_INSTANCE_POLICIES = [
  {
    value: "re_approve_all",
    label: "全员重审",
    hint: "被退回至本会签节点时，所有会签人员重新审批",
    sequentialHint: "被退回至本节点时，所有会签人员按顺位重新审批",
  },
  {
    value: "skip_approved",
    label: "已通过人员免重审",
    hint: "仅未通过或新增人员重审，按整轮总人数折算通过率",
    sequentialHint: "仅未通过或新增人员按顺位重审，全部完成即通过",
  },
];

const APPLY_NODE_DELEGATE_DISABLED_REASON = "申请节点不支持配置转办、委派或加签";

// 多前置审批人指定下一跳 prev_choose 聚合策略（仅多人模式支持 union）。
const CHOOSE_MULTI_POLICIES = [
  {
    value: "last",
    label: "终签人决定",
    hint: "仅由触发离开本节点的最后一票审批人选择下一跳人员",
  },
  {
    value: "union",
    label: "全员汇总取并集",
    hint: "所有非前加签审批人均可提名，按提交顺序去重汇总并集（离节点时非空）",
  },
];

const APPROVAL_SECTION_FIELDS = new Set([
  "assigneeStrategy",
  "approvalMode",
  "chooseMultiPolicy",
  "autoApproveIfSelf",
  "passRate",
  "backMultiInstancePolicy",
  "randomCount",
  "candidateUsers",
]);

function supportsPassRateMode(mode: string): boolean {
  return mode === "countersign";
}

function isCountersignMode(mode: string): boolean {
  return mode === "countersign" || mode === "sequential_countersign";
}

function isMultiMode(mode: string): boolean {
  return mode === "countersign" || mode === "sequential_countersign" || mode === "or_sign";
}

function isRandomMultiMode(strategy: string, mode: string): boolean {
  return strategy === "random" && isMultiMode(mode);
}

function isPrevChooseMultiMode(strategy: string, mode: string): boolean {
  return strategy === "prev_choose" && isMultiMode(mode);
}

// 策略/模式切换时的附属字段清理（所见即所存）。
function buildApprovalPatch(
  nextStrategy: string,
  nextMode: string,
  current: ProcessNodeData,
): Partial<ProcessNodeData> {
  const hasPassRate = supportsPassRateMode(nextMode);
  const isCountersign = isCountersignMode(nextMode);
  const isRandomMulti = isRandomMultiMode(nextStrategy, nextMode);
  const patch: Partial<ProcessNodeData> = {
    assigneeStrategy: nextStrategy,
    approvalMode: nextMode,
    randomCount: isRandomMulti ? (current.randomCount ?? 1) : undefined,
    passRate: hasPassRate ? (current.passRate ?? "1.00") : undefined,
    backMultiInstancePolicy: isCountersign
      ? current.backMultiInstancePolicy
      : undefined,
    chooseMultiPolicy: isPrevChooseMultiMode(nextStrategy, nextMode)
      ? current.chooseMultiPolicy
      : undefined,
  };
  if (nextStrategy === "applicant_self") {
    patch.candidateUsers = undefined;
    patch.candidateRoles = undefined;
    patch.candidateDepts = undefined;
    for (const meta of Object.values(SCOPE_ACTION_META)) {
      if (current[meta.scopeField] === "candidate_pool") {
        patch[meta.scopeField] = "all";
      }
    }
  }
  return patch;
}
const ACTION_SECTION_FIELDS = new Set(["actionButtons", "backTargetAllowed"]);
const FORM_SECTION_FIELDS = new Set(["inheritMainForm", "fieldPermissions"]);

// ===== 退回前置目标同源拓扑算法（与后端 BackEngine / ProcessDefinitionValidator 100% 对齐）=====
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

// 用户任务（userTask）属性配置（方案 U3 + 可折叠分节）：
// - 审批与候选 / 任务操作（轻面板 + 注册表式操作规则曜石弹窗）/ 表单权限；
// - 绝不使用外层 fieldset[disabled]，确保只读态仍可折展分节、打开规则弹窗与字段权限弹窗。
export function UserTaskConfig({
  node,
  nodes,
  edges,
  readOnly,
  mainFormBound,
  formId,
  formVersion,
  highlightField,
  highlightSeq = 0,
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
  onChange: (patch: Partial<ProcessNodeData>) => void;
}) {
  const initialActionKey = highlightField ? USER_TASK_ACTION_FIELD_TO_KEY[highlightField] : undefined;
  const [actionsDialogOpen, setActionsDialogOpen] = useState(() => Boolean(initialActionKey));
  const [activeAction, setActiveAction] = useState<UserTaskActionKey>(initialActionKey ?? "back");

  const d = node.data;
  const assigneeStrategy = d.assigneeStrategy ?? "";
  const approvalMode = d.approvalMode ?? "";
  const passRate = d.passRate ?? "1.00";
  const names = d.__names ?? {};
  const actionButtons = parseCsvIds(d.actionButtons);
  const backCandidateNodeIds = parseCsvIds(d.backCandidateNodeIds);
  const backEnabled = actionButtons.includes("back");
  const backParallelPolicy = d.backParallelPolicy ?? "collapse_all";
  const backTargetAllowed = d.backTargetAllowed !== false;
  const backMultiInstancePolicy = d.backMultiInstancePolicy ?? "re_approve_all";
  const randomCount = d.randomCount ?? 1;
  const isSelfReview = assigneeStrategy === "applicant_self";
  const hasPassRate = supportsPassRateMode(approvalMode);
  const isCountersign = isCountersignMode(approvalMode);
  const isSequentialCountersign = approvalMode === "sequential_countersign";
  const isSpecifiedSequential =
    assigneeStrategy === "specified" && isSequentialCountersign;
  const isRandomMulti = isRandomMultiMode(assigneeStrategy, approvalMode);
  const isSpecifiedSingle =
    assigneeStrategy === "specified" && approvalMode === "single";
  const candidateUserCount = parseCsvIds(d.candidateUsers).length;
  const hasCandidateRolesOrDepts =
    parseCsvIds(d.candidateRoles).length > 0 || parseCsvIds(d.candidateDepts).length > 0;
  const isApplyNode = node.id === APPLY_NODE.nodeId;
  const autoApproveIfSelf = d.autoApproveIfSelf === "1";

  const {
    options: backNodeOptions,
    emptyReason: backEmptyReason,
    hasBaseTargets: hasBaseBackTargets,
    disableReason: backDisableReason,
  } = analyzeValidBackTargets(node.id, nodes, edges, backParallelPolicy);

  // 校验定位命中操作策略字段时，自动打开操作规则弹窗并切到对应操作。
  const [prevSeq, setPrevSeq] = useState(highlightSeq);
  if (prevSeq !== highlightSeq) {
    setPrevSeq(highlightSeq);
    const targetAction = highlightField ? USER_TASK_ACTION_FIELD_TO_KEY[highlightField] : undefined;
    if (targetAction) {
      setActiveAction(targetAction);
      setActionsDialogOpen(true);
    }
  }

  function mergeNames(added: Record<string, string>) {
    if (Object.keys(added).length === 0) return;
    onChange({ __names: { ...names, ...added } });
  }

  // 回显候选/转办/委派/抄送/加签用户名。
  useCandidateUserNames(
    node.id,
    [d.candidateUsers, d.transferUsers, d.delegateUsers, d.copyUsers, d.addSignUsers],
    names,
    mergeNames,
  );

  function onPassRateBlur() {
    const n = Number(passRate);
    if (passRate.trim() === "" || Number.isNaN(n)) {
      onChange({ passRate: "1.00" });
      return;
    }
    const clamped = Math.min(1, Math.max(0.01, n));
    onChange({ passRate: clamped.toFixed(2) });
  }

  function toggleAction(key: UserTaskActionKey, enable: boolean) {
    if (readOnly) return;
    const exists = actionButtons.includes(key);
    if (enable === exists) return;
    if (key === "back" && enable && !hasBaseBackTargets) return;
    if (
      (key === "transfer" || key === "delegate" || key === "add_sign") &&
      enable &&
      isApplyNode
    ) {
      return;
    }

    const next = enable
      ? [...actionButtons, key]
      : actionButtons.filter((x) => x !== key);
    const patch: Partial<ProcessNodeData> = { actionButtons: next.join(",") };

    if (key === "back" && !enable) {
      // 取消勾选「驳回」仅清 7 项发起侧字段，保留目标侧 backTargetAllowed / backMultiInstancePolicy。
      patch.backType = undefined;
      patch.backNodeId = undefined;
      patch.backCandidateNodeIds = undefined;
      patch.backAssigneePolicy = undefined;
      patch.backReturnStrategy = undefined;
      patch.backGatewayGuard = undefined;
      patch.backParallelPolicy = undefined;
    } else if (key === "back" && enable) {
      // 勾选「驳回」显式写入默认值，保证所见即所存。
      patch.backType = "prev";
      patch.backAssigneePolicy = "auto";
      patch.backReturnStrategy = "normal";
      patch.backParallelPolicy = "collapse_all";
    } else if (isScopeActionKey(key)) {
      const meta = SCOPE_ACTION_META[key];
      if (enable) {
        patch[meta.scopeField] = d[meta.scopeField] ?? "all";
      } else {
        patch[meta.scopeField] = undefined;
        patch[meta.usersField] = undefined;
        patch[meta.rolesField] = undefined;
        patch[meta.deptsField] = undefined;
      }
    }
    onChange(patch);
  }

  const strategyMeta = ASSIGNEE_STRATEGIES.find((s) => s.value === assigneeStrategy);
  const allowedModes = strategyMeta
    ? APPROVAL_MODES.filter((m) => strategyMeta.modes.includes(m.value))
    : APPROVAL_MODES;
  const modeLabel = APPROVAL_MODES.find((m) => m.value === approvalMode)?.label;
  const approvalSummary = isSelfReview
    ? "申请人本人"
    : strategyMeta && modeLabel
      ? `${strategyMeta.shortLabel} · ${modeLabel}${hasPassRate ? ` ${passRate}` : ""}`
      : strategyMeta?.label ?? modeLabel ?? "未配置";

  function getActionDisableReason(
    key: UserTaskActionKey,
    enabled: boolean,
  ): string | null {
    if (enabled) return null;
    if (key === "back" && !hasBaseBackTargets) {
      return backDisableReason ?? "当前节点上游无可驳回的用户任务节点";
    }
    if (
      (key === "transfer" || key === "delegate" || key === "add_sign") &&
      isApplyNode
    ) {
      return APPLY_NODE_DELEGATE_DISABLED_REASON;
    }
    return null;
  }

  const backPolicyMeta = BACK_MULTI_INSTANCE_POLICIES.find(
    (p) => p.value === backMultiInstancePolicy,
  );
  const backPolicyHint = isSequentialCountersign
    ? `顺序会签固定全员 100% 依次通过；${backPolicyMeta?.sequentialHint ?? ""}`
    : backPolicyMeta?.hint;

  const enabledWithConfig = USER_TASK_ACTIONS.filter(
    (a) => a.hasConfig && actionButtons.includes(a.key),
  );
  const enabledCount = USER_TASK_ACTIONS.filter((a) => actionButtons.includes(a.key)).length;
  const fieldPermCount = d.fieldPermissions?.length ?? 0;

  const forceApprovalToken =
    highlightField && APPROVAL_SECTION_FIELDS.has(highlightField)
      ? `${highlightSeq}:${highlightField}`
      : null;
  const forceActionToken =
    highlightField &&
    (ACTION_SECTION_FIELDS.has(highlightField) || Boolean(USER_TASK_ACTION_FIELD_TO_KEY[highlightField]))
      ? `${highlightSeq}:${highlightField}`
      : null;
  const forceFormToken =
    highlightField && FORM_SECTION_FIELDS.has(highlightField)
      ? `${highlightSeq}:${highlightField}`
      : null;

  return (
    <>
      {/* 1. 审批与候选 */}
      <InspectorSection
        title="审批与候选"
        summary={approvalSummary}
        forceOpenToken={forceApprovalToken}
      >
        <div
          data-validation-field="assigneeStrategy"
          className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "assigneeStrategy"))}
        >
          <Label className="text-xs text-muted-foreground">分配策略</Label>
          <Select
            value={assigneeStrategy}
            onValueChange={(v) => {
              const allowed =
                ASSIGNEE_STRATEGIES.find((s) => s.value === v)?.modes ??
                (["single"] as const);
              const nextMode = allowed.some((m) => m === approvalMode)
                ? approvalMode
                : allowed[0];
              onChange(buildApprovalPatch(v, nextMode, d));
            }}
            disabled={readOnly || isApplyNode}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="选择分配策略" />
            </SelectTrigger>
            <SelectContent position="popper">
              {ASSIGNEE_STRATEGIES.map((s) => (
                <SelectItem key={s.value} value={s.value} className="text-xs">
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div
          data-validation-field="approvalMode"
          className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "approvalMode"))}
        >
          <Label className="text-xs text-muted-foreground">办理模式</Label>
          <Select
            value={approvalMode}
            onValueChange={(v) => onChange(buildApprovalPatch(assigneeStrategy, v, d))}
            disabled={readOnly || isApplyNode || isSelfReview}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="选择办理模式" />
            </SelectTrigger>
            <SelectContent position="popper">
              {allowedModes.map((m) => (
                <SelectItem key={m.value} value={m.value} className="text-xs">
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isPrevChooseMultiMode(assigneeStrategy, approvalMode) && (
          <div
            data-validation-field="chooseMultiPolicy"
            className={cn(
              "grid gap-1.5",
              validationFieldHighlight(highlightField, "chooseMultiPolicy"),
            )}
          >
            <Label className="text-xs text-muted-foreground">多前置选人策略</Label>
            <Select
              value={d.chooseMultiPolicy ?? "last"}
              onValueChange={(v) => onChange({ chooseMultiPolicy: v })}
              disabled={readOnly}
            >
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue placeholder="选择聚合策略" />
              </SelectTrigger>
              <SelectContent position="popper">
                {CHOOSE_MULTI_POLICIES.map((p) => (
                  <SelectItem key={p.value} value={p.value} className="text-xs">
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] leading-snug text-muted-foreground">
              {
                CHOOSE_MULTI_POLICIES.find(
                  (p) => p.value === (d.chooseMultiPolicy ?? "last"),
                )?.hint
              }
            </p>
          </div>
        )}

        {isCountersign && (
          <div className={cn("grid gap-2", hasPassRate ? "grid-cols-2" : "grid-cols-1")}>
            {hasPassRate && (
              <div
                data-validation-field="passRate"
                className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "passRate"))}
              >
                <Label htmlFor="pass-rate" className="text-xs text-muted-foreground">
                  会签通过率
                </Label>
                <Input
                  id="pass-rate"
                  type="number"
                  min={0.01}
                  max={1}
                  step={0.01}
                  value={passRate}
                  disabled={readOnly}
                  onChange={(e) => onChange({ passRate: e.target.value })}
                  onBlur={onPassRateBlur}
                  className="h-8 font-mono text-xs"
                />
              </div>
            )}

            <div
              data-validation-field="backMultiInstancePolicy"
              className={cn(
                "grid gap-1.5",
                validationFieldHighlight(highlightField, "backMultiInstancePolicy"),
              )}
            >
              <Label className="text-xs text-muted-foreground">
                {isSequentialCountersign ? "退回重审粒度" : "重审粒度"}
              </Label>
              <Select
                value={backMultiInstancePolicy}
                onValueChange={(v) => onChange({ backMultiInstancePolicy: v })}
                disabled={readOnly}
              >
                <SelectTrigger className="h-8 w-full text-xs">
                  <SelectValue placeholder="选择重审粒度" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {BACK_MULTI_INSTANCE_POLICIES.map((p) => (
                    <SelectItem key={p.value} value={p.value} className="text-xs">
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {backPolicyHint && (
              <p
                className={cn(
                  "text-[11px] leading-snug text-muted-foreground",
                  hasPassRate && "col-span-2",
                )}
              >
                {backPolicyHint}
              </p>
            )}
          </div>
        )}

        {isRandomMulti && (
          <div
            data-validation-field="randomCount"
            className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "randomCount"))}
          >
            <Label htmlFor="random-count" className="text-xs text-muted-foreground">
              随机人数
            </Label>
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
              className="h-8 font-mono text-xs"
            />
          </div>
        )}

        {!isSelfReview && (
          <div
            data-validation-field="candidateUsers"
            className={cn(
              "space-y-2.5",
              validationFieldHighlight(highlightField, "candidateUsers"),
            )}
          >
            {isSpecifiedSingle && (
              <p className="text-[11px] leading-snug text-muted-foreground">
                单人审批须最终仅解析出 1 名办理人（如 1 名用户或仅含 1 人的角色/部门）。
              </p>
            )}

            {isSpecifiedSingle && candidateUserCount > 1 && (
              <div className="flex items-start gap-1.5 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-[11px] leading-relaxed text-warning">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  当前已直接选择 {candidateUserCount} 名用户，单人审批仅允许 1 人；多人请切换为认领、会签、或签或随机抽取。
                </span>
              </div>
            )}

            {isSpecifiedSequential && (
              <p className="text-[11px] leading-snug text-muted-foreground">
                审批顺位：指定用户（按配置顺序）→ 角色（组内按用户 ID 升序）→ 部门（组内按用户 ID 升序），同人保留首次顺位。
              </p>
            )}

            {isSpecifiedSequential && hasCandidateRolesOrDepts && (
              <div className="flex items-start gap-1.5 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-[11px] leading-relaxed text-warning">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  已配置角色或部门，组内多人将按用户 ID 升序依次审批（预校验将提示警告，不阻断发布）。
                </span>
              </div>
            )}

            <CandidatePoolFields
              users={d.candidateUsers ?? ""}
              roles={d.candidateRoles ?? ""}
              depts={d.candidateDepts ?? ""}
              names={names}
              orderedUsers={isSpecifiedSequential}
              disabled={readOnly}
              onChangeUsers={(ids) => onChange({ candidateUsers: ids })}
              onChangeRoles={(ids) => onChange({ candidateRoles: ids })}
              onChangeDepts={(ids) => onChange({ candidateDepts: ids })}
              onMergeNames={mergeNames}
            />
          </div>
        )}

        <div
          data-validation-field="autoApproveIfSelf"
          className={cn(
            "flex items-center justify-between gap-2 pt-0.5",
            validationFieldHighlight(highlightField, "autoApproveIfSelf"),
          )}
        >
          <Label htmlFor="auto-approve-if-self" className="text-xs">
            自审批自动通过
            <span className="block text-[11px] font-normal text-muted-foreground">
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
      </InspectorSection>

      {/* 2. 任务操作（轻面板 + 注册表式操作规则曜石弹窗，只读态全程可点开查看） */}
      <InspectorSection
        title="任务操作"
        badge={`${enabledCount}/${USER_TASK_ACTIONS.length}`}
        summary={
          enabledWithConfig.length > 0
            ? enabledWithConfig.map((a) => a.label).join(" / ")
            : `${enabledCount} 项已启`
        }
        forceOpenToken={forceActionToken}
      >
        <div
          data-validation-field="actionButtons"
          className={cn("space-y-2.5", validationFieldHighlight(highlightField, "actionButtons"))}
        >
          <TooltipProvider delayDuration={180}>
            <div className="flex flex-wrap gap-1.5">
              {USER_TASK_ACTIONS.map((meta) => {
                const Icon = meta.icon;
                const on = actionButtons.includes(meta.key);
                const blockReason = getActionDisableReason(meta.key, on);
                const chipDisabled = readOnly || blockReason != null;
                const chip = (
                  <button
                    key={meta.key}
                    type="button"
                    disabled={chipDisabled}
                    onClick={() => toggleAction(meta.key, !on)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                      on
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                      chipDisabled &&
                        (on ? "cursor-default" : "cursor-not-allowed opacity-50 hover:bg-background"),
                    )}
                  >
                    <Icon className="size-3" />
                    {meta.label}
                  </button>
                );

                if (blockReason && !readOnly) {
                  return (
                    <Tooltip key={meta.key}>
                      <TooltipTrigger asChild>
                        <span tabIndex={0} className="inline-flex cursor-not-allowed">
                          {chip}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        {blockReason}
                      </TooltipContent>
                    </Tooltip>
                  );
                }
                return chip;
              })}
            </div>
          </TooltipProvider>

          {backEnabled && backEmptyReason && (
            <div className="flex items-start gap-1.5 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-[11px] leading-relaxed text-warning">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>{backEmptyReason}</span>
            </div>
          )}

          {enabledWithConfig.length > 0 && (
            <div className="divide-y divide-border/60 rounded-lg border border-border/75 bg-background/70">
              {enabledWithConfig.map((meta) => (
                <button
                  key={meta.key}
                  type="button"
                  onClick={() => {
                    setActiveAction(meta.key);
                    setActionsDialogOpen(true);
                  }}
                  className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[11px] transition-colors hover:bg-muted/50"
                >
                  <span className="shrink-0 font-medium text-foreground">{meta.label}</span>
                  <span className="min-w-0 flex-1 truncate text-right text-muted-foreground">
                    {summarizeUserTaskAction(meta.key, d, nodes)}
                  </span>
                  <ChevronRight className="size-3 shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 w-full justify-between text-xs"
            onClick={() => {
              setActiveAction(enabledWithConfig[0]?.key ?? "back");
              setActionsDialogOpen(true);
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              {readOnly ? (
                <Eye className="size-3.5 text-brand" />
              ) : (
                <SlidersHorizontal className="size-3.5 text-brand" />
              )}
              {readOnly ? "查看操作规则" : "配置操作规则"}
            </span>
            <span className="rounded bg-brand/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-brand">
              {enabledWithConfig.length} 项规则
            </span>
          </Button>
        </div>

        {/* 目标侧通用属性（任意 userTask 常驻，与本节点是否开启驳回无关） */}
        <div
          data-validation-field="backTargetAllowed"
          className={cn(
            "flex items-center justify-between gap-2 pt-1",
            validationFieldHighlight(highlightField, "backTargetAllowed"),
          )}
        >
          <Label htmlFor="back-target-allowed" className="text-xs">
            允许作为退回目标
            <span className="block text-[11px] font-normal text-muted-foreground">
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
      </InspectorSection>

      {/* 3. 表单权限 */}
      <InspectorSection
        title="表单权限"
        summary={
          d.inheritMainForm
            ? fieldPermCount > 0
              ? `已设 ${fieldPermCount} 项`
              : "已继承主表单"
            : "未继承"
        }
        forceOpenToken={forceFormToken}
      >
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
      </InspectorSection>

      <UserTaskActionsDialog
        open={actionsDialogOpen}
        onOpenChange={setActionsDialogOpen}
        activeAction={activeAction}
        onActiveActionChange={setActiveAction}
        node={node}
        readOnly={readOnly}
        isSelfReview={isSelfReview}
        names={names}
        onMergeNames={mergeNames}
        actionButtons={actionButtons}
        backCandidateNodeIds={backCandidateNodeIds}
        getActionDisableReason={getActionDisableReason}
        backEmptyReason={backEmptyReason}
        backNodeOptions={backNodeOptions}
        highlightField={highlightField}
        highlightSeq={highlightSeq}
        onToggleAction={toggleAction}
        onChange={onChange}
      />
    </>
  );
}

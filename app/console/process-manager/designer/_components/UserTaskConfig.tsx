"use client";

import { useEffect, useState } from "react";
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
import { selectorInitByIds } from "@/lib/api/user";
import {
  APPLY_NODE,
  type ProcessFlowNode,
  type ProcessNodeData,
} from "@/components/process-flow/nodes";
import {
  CandidateDeptsSelect,
  CandidateRolesSelect,
  CandidateUsersSelect,
} from "./CandidateSelects";
import { InheritMainFormField } from "./InheritMainFormField";
import { InspectorSection } from "./InspectorPrimitives";
import { validationFieldHighlight } from "./ProcessValidationPanel";
import {
  USER_TASK_ACTIONS,
  USER_TASK_BACK_FIELDS,
  UserTaskActionsDialog,
  summarizeUserTaskAction,
  type UserTaskActionKey,
} from "./UserTaskActionsDialog";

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
const RANDOM_MULTI_TYPES = ["5", "6"];
// 会签类审批类型（可配 passRate 通过率）：会签1 / 随机多人会签5 / 上一节点选择多人会签8。
const COUNTERSIGN_TYPES = ["1", "5", "8"];

// 会签节点被退回时的重审粒度（backMultiInstancePolicy，默认 re_approve_all）。
const BACK_MULTI_INSTANCE_POLICIES = [
  { value: "re_approve_all", label: "全员重审", hint: "被退回至本会签节点时，所有会签人员重新审批" },
  { value: "skip_approved", label: "已通过人员免重审", hint: "仅未通过或新增人员重审，按整轮总人数折算通过率" },
];

const APPROVAL_SECTION_FIELDS = new Set([
  "approvalType",
  "autoApproveIfSelf",
  "passRate",
  "backMultiInstancePolicy",
  "randomCount",
  "candidateUsers",
]);
const ACTION_SECTION_FIELDS = new Set(["actionButtons", "backTargetAllowed"]);
const FORM_SECTION_FIELDS = new Set(["inheritMainForm", "fieldPermissions"]);

function splitCsv(s?: string): string[] {
  return (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
}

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
  const [actionsDialogOpen, setActionsDialogOpen] = useState(() =>
    Boolean(highlightField && USER_TASK_BACK_FIELDS.has(highlightField)),
  );
  const [activeAction, setActiveAction] = useState<UserTaskActionKey>("back");

  const d = node.data;
  const approvalType = d.approvalType ?? "";
  const passRate = d.passRate ?? "1.00";
  const names = d.__names ?? {};
  const actionButtons = splitCsv(d.actionButtons);
  const backCandidateNodeIds = splitCsv(d.backCandidateNodeIds);
  const backEnabled = actionButtons.includes("back");
  const backParallelPolicy = d.backParallelPolicy ?? "collapse_all";
  const backTargetAllowed = d.backTargetAllowed !== false;
  const backMultiInstancePolicy = d.backMultiInstancePolicy ?? "re_approve_all";
  const randomCount = d.randomCount ?? 1;
  const isSelfReview = approvalType === SELF_REVIEW_TYPE;
  const isApplyNode = node.id === APPLY_NODE.nodeId;
  const autoApproveIfSelf = d.autoApproveIfSelf === "1";

  const {
    options: backNodeOptions,
    emptyReason: backEmptyReason,
    hasBaseTargets: hasBaseBackTargets,
    disableReason: backDisableReason,
  } = analyzeValidBackTargets(node.id, nodes, edges, backParallelPolicy);

  // 校验定位命中驳回策略字段时，自动打开操作规则弹窗并切到「驳回」。
  const [prevSeq, setPrevSeq] = useState(highlightSeq);
  if (prevSeq !== highlightSeq) {
    setPrevSeq(highlightSeq);
    if (highlightField && USER_TASK_BACK_FIELDS.has(highlightField)) {
      setActiveAction("back");
      setActionsDialogOpen(true);
    }
  }

  // 回显候选用户名：按已存 candidateUsers ids 拉展示名并入 __names（若无）。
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

  function mergeNames(added: Record<string, string>) {
    if (Object.keys(added).length === 0) return;
    onChange({ __names: { ...names, ...added } });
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

  function toggleAction(key: UserTaskActionKey, enable: boolean) {
    if (readOnly) return;
    const exists = actionButtons.includes(key);
    if (enable === exists) return;
    if (key === "back" && enable && !hasBaseBackTargets) return;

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
    }
    onChange(patch);
  }

  const isCountersign = COUNTERSIGN_TYPES.includes(approvalType);
  const approvalLabel = APPROVAL_TYPES.find((t) => t.value === approvalType)?.label ?? "未选择";
  const approvalSummary = isCountersign ? `${approvalLabel} ${passRate}` : approvalLabel;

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
    (ACTION_SECTION_FIELDS.has(highlightField) || USER_TASK_BACK_FIELDS.has(highlightField))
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
          data-validation-field="approvalType"
          className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "approvalType"))}
        >
          <Label className="text-xs text-muted-foreground">审批类型</Label>
          <Select
            value={approvalType}
            onValueChange={(v) => {
              const patch: Partial<ProcessNodeData> = { approvalType: v };
              if (RANDOM_MULTI_TYPES.includes(v)) patch.randomCount = d.randomCount ?? 1;
              else patch.randomCount = undefined;
              if (COUNTERSIGN_TYPES.includes(v)) {
                patch.passRate = d.passRate ?? "1.00";
              } else {
                patch.passRate = undefined;
                patch.backMultiInstancePolicy = undefined;
              }
              if (v === SELF_REVIEW_TYPE) {
                patch.candidateUsers = undefined;
                patch.candidateRoles = undefined;
                patch.candidateDepts = undefined;
              }
              onChange(patch);
            }}
            disabled={readOnly || isApplyNode}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue placeholder="选择审批类型" />
            </SelectTrigger>
            <SelectContent position="popper">
              {APPROVAL_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value} className="text-xs">
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isCountersign && (
          <div className="grid grid-cols-2 gap-2">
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

            <div
              data-validation-field="backMultiInstancePolicy"
              className={cn(
                "grid gap-1.5",
                validationFieldHighlight(highlightField, "backMultiInstancePolicy"),
              )}
            >
              <Label className="text-xs text-muted-foreground">重审粒度</Label>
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
            <p className="col-span-2 text-[11px] leading-snug text-muted-foreground">
              {BACK_MULTI_INSTANCE_POLICIES.find((p) => p.value === backMultiInstancePolicy)?.hint}
            </p>
          </div>
        )}

        {RANDOM_MULTI_TYPES.includes(approvalType) && (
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
            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">候选用户</Label>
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

            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">候选角色</Label>
              <CandidateRolesSelect
                value={d.candidateRoles ?? ""}
                disabled={readOnly}
                onChange={(ids, added) => {
                  onChange({ candidateRoles: ids });
                  mergeNames(added);
                }}
              />
            </div>

            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">候选部门</Label>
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
        summary={backEnabled ? "含驳回策略" : `${enabledCount} 项已启`}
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
                const backBlocked = meta.key === "back" && !on && !hasBaseBackTargets;
                const chipDisabled = readOnly || backBlocked;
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

                if (backBlocked && !readOnly && backDisableReason) {
                  return (
                    <Tooltip key={meta.key}>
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
        actionButtons={actionButtons}
        backCandidateNodeIds={backCandidateNodeIds}
        hasBaseBackTargets={hasBaseBackTargets}
        backDisableReason={backDisableReason}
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

"use client";

import { useEffect } from "react";
import { Check } from "lucide-react";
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
  const actionButtons = (d.actionButtons ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const backEnabled = actionButtons.includes("back");
  // 驳回默认值已显式落库（勾选「驳回」时写入），这里不再 ?? 兜底——保证「所见即所存」。
  const backType = d.backType ?? "prev";
  const backNodeId = d.backNodeId ?? "";
  const backAssigneePolicy = d.backAssigneePolicy ?? "auto";
  // 随机人数（仅随机多人会签5/或签6 时可配；默认 1）。
  const randomCount = d.randomCount ?? 1;
  // 申请人自审：隐藏候选人/通过率/随机人数等联动配置（本人审批）。
  const isSelfReview = approvalType === SELF_REVIEW_TYPE;
  // 申请节点（固定 id=applyNode）：审批类型锁定「申请人自审」，只读不可改。
  const isApplyNode = node.id === APPLY_NODE.nodeId;
  // 自审批自动通过：String "1" 开 / "0" 关（默认关）。处理人为申请人时自动通过。
  const autoApproveIfSelf = d.autoApproveIfSelf === "1";

  // 驳回节点候选：沿入边反向 BFS 收集当前节点的所有上游（祖先），仅保留 userTask（与后端强校验一致）。
  // 「驳回」语义是回退到上游人工节点，不允许跳下游或服务任务/开始/结束/网关。
  const backNodeOptions = (() => {
    const upstream = new Set<string>();
    const queue = [node.id];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const e of edges) {
        if (e.target === cur && !upstream.has(e.source)) {
          upstream.add(e.source);
          queue.push(e.source);
        }
      }
    }
    upstream.delete(node.id); // 防御：成环时可能绕回自身，去掉
    return nodes.filter((n) => upstream.has(n.id) && n.type === "userTask");
  })();

  // 回显候选用户名：按已存 candidateUsers ids 拉展示名并入 __names（若无）。
  // 依赖 node.id + candidateUsers：切换到另一个 userTask 节点时必须重跑（否则两节点 candidateUsers 相同
  // 时 effect 不触发、第二节点 __names 缺失 → 显示 #id）。
  useEffect(() => {
    const ids = (d.candidateUsers ?? "").split(",").map((x) => x.trim()).filter(Boolean);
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
            // 选会签类（1/5/8）时补默认通过率；切走则清掉。
            if (COUNTERSIGN_TYPES.includes(v)) patch.passRate = d.passRate ?? "1.00";
            else patch.passRate = undefined;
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

      {/* 自审批自动通过：String "1"/"0" 显式落库（所见即所存），默认不勾选。 */}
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
            处理人为申请人时自动通过
          </span>
        </Label>
        <Switch
          id="auto-approve-if-self"
          checked={autoApproveIfSelf}
          disabled={readOnly}
          onCheckedChange={(c) => onChange({ autoApproveIfSelf: c === true ? "1" : "0" })}
        />
      </div>

      {COUNTERSIGN_TYPES.includes(approvalType) && (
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

      {/* 操作按钮：固定枚举多选，逗号串入 node.data.actionButtons。 */}
      <div
        data-validation-field="actionButtons"
        className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "actionButtons"))}
      >
        <Label className="text-xs">操作按钮</Label>
        <div className="flex flex-wrap gap-1.5">
          {ACTION_BUTTONS.map((b) => {
            const on = actionButtons.includes(b.value);
            return (
              <button
                key={b.value}
                type="button"
                disabled={readOnly}
                onClick={() => {
                  const next = on
                    ? actionButtons.filter((x) => x !== b.value)
                    : [...actionButtons, b.value];
                  const patch: Partial<ProcessNodeData> = { actionButtons: next.join(",") };
                  if (b.value === "back" && on) {
                    // 取消勾选「驳回」时清掉驳回相关配置。
                    patch.backType = undefined;
                    patch.backNodeId = undefined;
                    patch.backAssigneePolicy = undefined;
                  } else if (b.value === "back" && !on) {
                    // 勾选「驳回」时把默认值显式落库（不只显示兜底），保证保存传给接口：
                    //   驳回方式默认 prev(上一节点)、回退分配策略默认 auto(智能默认)。
                    patch.backType = "prev";
                    patch.backAssigneePolicy = "auto";
                  }
                  onChange(patch);
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors",
                  on
                    ? "border-primary bg-primary/10 text-primary"
                    : "bg-background text-muted-foreground hover:bg-accent",
                  readOnly && "cursor-not-allowed opacity-60",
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
          })}
        </div>
      </div>

      {/* 驳回配置：勾选「驳回」后显示。 */}
      {backEnabled && (
        <div className="flex flex-col gap-3 rounded-md border bg-muted/30 p-3">
          <div
            data-validation-field="backType"
            className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "backType"))}
          >
            <Label className="text-xs">驳回方式</Label>
            <Select
              value={backType}
              onValueChange={(v) => {
                const patch: Partial<ProcessNodeData> = { backType: v };
                // 切到非「指定节点」时清掉驳回节点。
                if (v !== "specific") patch.backNodeId = undefined;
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

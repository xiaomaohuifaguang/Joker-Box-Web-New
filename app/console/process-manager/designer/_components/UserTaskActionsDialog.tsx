"use client";

import { useEffect, useRef } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  Ban,
  Check,
  CheckCircle2,
  CornerUpLeft,
  Eye,
  SlidersHorizontal,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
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
import type { ProcessFlowNode, ProcessNodeData } from "@/components/process-flow/nodes";
import type { TaskAssigneeScope } from "@/types";
import {
  CandidateDeptsSelect,
  CandidateRolesSelect,
  CandidateUsersSelect,
  parseCsvIds,
} from "./CandidateSelects";
import { validationFieldHighlight } from "./ProcessValidationPanel";

export type UserTaskActionKey = "pass" | "back" | "reject" | "transfer" | "delegate";

interface UserTaskActionMeta {
  key: UserTaskActionKey;
  label: string;
  desc: string;
  icon: LucideIcon;
  hasConfig: boolean;
}

// 注册表式操作模型：后续新增操作时只需在此追加一项并补对应策略表单。
export const USER_TASK_ACTIONS: UserTaskActionMeta[] = [
  {
    key: "pass",
    label: "通过",
    desc: "流转至下一节点",
    icon: CheckCircle2,
    hasConfig: false,
  },
  {
    key: "back",
    label: "驳回",
    desc: "退回前置审批节点",
    icon: CornerUpLeft,
    hasConfig: true,
  },
  {
    key: "reject",
    label: "拒绝",
    desc: "直接终止流程实例",
    icon: Ban,
    hasConfig: false,
  },
  {
    key: "transfer",
    label: "转办",
    desc: "移交他人全权办理",
    icon: ArrowRightLeft,
    hasConfig: true,
  },
  {
    key: "delegate",
    label: "委派",
    desc: "委托他人协助并归还确认",
    icon: UserPlus,
    hasConfig: true,
  },
];

// 转办 / 委派选人范围选项（与后端 TaskAssigneeScopeEnum 对齐）。
const TASK_ASSIGNEE_SCOPES: ReadonlyArray<{
  value: TaskAssigneeScope;
  label: string;
  hint: string;
}> = [
  { value: "all", label: "全站有效用户", hint: "当前办理人可从全站有效用户中选择（自动排除本人）" },
  { value: "same_org", label: "同部门及下级", hint: "仅限当前办理人所属非根部门及下级子部门成员（多部门取并集）" },
  { value: "candidate_pool", label: "当前节点审批候选池", hint: "复用本节点审批候选人配置展开（申请人本人策略不可用）" },
  { value: "specified", label: "独立指定范围", hint: "为本操作单独指定用户、角色或部门（并集去重）" },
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

// 校验定位 field 键名 -> 所属操作弹窗 tab。
export const USER_TASK_ACTION_FIELD_TO_KEY: Record<string, UserTaskActionKey> = {
  backType: "back",
  backNodeId: "back",
  backCandidateNodeIds: "back",
  backAssigneePolicy: "back",
  backReturnStrategy: "back",
  backGatewayGuard: "back",
  backParallelPolicy: "back",
  transferScope: "transfer",
  transferUsers: "transfer",
  delegateScope: "delegate",
  delegateUsers: "delegate",
};

// 为面板摘要行与弹窗提供统一的一行规则描述。
export function summarizeUserTaskAction(
  key: UserTaskActionKey,
  data: ProcessNodeData,
  nodes: ProcessFlowNode[],
): string {
  if (key === "back") {
    const backType = data.backType ?? "prev";
    const typeLabel =
      backType === "specific" && data.backNodeId
        ? `至「${nodes.find((n) => n.id === data.backNodeId)?.data.label || data.backNodeId}」`
        : BACK_TYPES.find((t) => t.value === backType)?.label ?? "上一节点";
    const ret = data.backReturnStrategy ?? "normal";
    const retLabel =
      ret === "direct_return"
        ? "直返本节点"
        : ret === "choose_on_back"
          ? "动态选重提"
          : "原流程重走";
    return `${typeLabel} · ${retLabel}`;
  }
  if (key === "transfer" || key === "delegate") {
    const isTransfer = key === "transfer";
    const scope = (isTransfer ? data.transferScope : data.delegateScope) ?? "all";
    const scopeMeta = TASK_ASSIGNEE_SCOPES.find((s) => s.value === scope);
    if (scope !== "specified") return scopeMeta?.label ?? "全站有效用户";
    const u = parseCsvIds(isTransfer ? data.transferUsers : data.delegateUsers).length;
    const r = parseCsvIds(isTransfer ? data.transferRoles : data.delegateRoles).length;
    const d = parseCsvIds(isTransfer ? data.transferDepts : data.delegateDepts).length;
    const parts: string[] = [];
    if (u > 0) parts.push(`${u}人`);
    if (r > 0) parts.push(`${r}角色`);
    if (d > 0) parts.push(`${d}部门`);
    return parts.length > 0 ? `指定 · ${parts.join("/")}` : "独立指定范围";
  }
  return "";
}

// U3 响应式双栏「任务操作与规则」曜石弹窗：
// - 桌面（md+）：左 w-52 操作导航（含启停 Switch）+ 右宽幅双列策略区；
// - 手机（< md）：顶部可横滑操作胶囊条 + 详情顶栏集成 Switch + 单列策略区；
// - 只读态全程允许切换查看已配置规则，仅禁用启停 Switch 与表单输入。
export function UserTaskActionsDialog({
  open,
  onOpenChange,
  activeAction,
  onActiveActionChange,
  node,
  readOnly,
  isSelfReview,
  names,
  onMergeNames,
  actionButtons,
  backCandidateNodeIds,
  getActionDisableReason,
  backEmptyReason,
  backNodeOptions,
  highlightField,
  highlightSeq,
  onToggleAction,
  onChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeAction: UserTaskActionKey;
  onActiveActionChange: (key: UserTaskActionKey) => void;
  node: ProcessFlowNode;
  readOnly: boolean;
  isSelfReview: boolean;
  names: Record<string, string>;
  onMergeNames: (added: Record<string, string>) => void;
  actionButtons: string[];
  backCandidateNodeIds: string[];
  getActionDisableReason: (key: UserTaskActionKey, enabled: boolean) => string | null;
  backEmptyReason: string | null;
  backNodeOptions: ProcessFlowNode[];
  highlightField?: string | null;
  highlightSeq: number;
  onToggleAction: (key: UserTaskActionKey, enabled: boolean) => void;
  onChange: (patch: Partial<ProcessNodeData>) => void;
}) {
  const detailRef = useRef<HTMLDivElement>(null);
  const d = node.data;
  const backType = d.backType ?? "prev";
  const backNodeId = d.backNodeId ?? "";
  const backAssigneePolicy = d.backAssigneePolicy ?? "auto";
  const backReturnStrategy = d.backReturnStrategy ?? "normal";
  const backGatewayGuard = d.backGatewayGuard !== false;
  const backParallelPolicy = d.backParallelPolicy ?? "collapse_all";

  useEffect(() => {
    if (!open || !highlightField) return;
    const t = window.setTimeout(() => {
      const el = detailRef.current?.querySelector(
        `[data-validation-field="${CSS.escape(highlightField)}"]`,
      );
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    return () => window.clearTimeout(t);
  }, [open, highlightField, highlightSeq, activeAction]);

  const currentMeta =
    USER_TASK_ACTIONS.find((a) => a.key === activeAction) ?? USER_TASK_ACTIONS[0];
  const currentEnabled = actionButtons.includes(currentMeta.key);
  const enabledCount = USER_TASK_ACTIONS.filter((a) => actionButtons.includes(a.key)).length;

  function renderSwitch(meta: UserTaskActionMeta) {
    const enabled = actionButtons.includes(meta.key);
    const blockReason = getActionDisableReason(meta.key, enabled);
    const disabled = readOnly || blockReason != null;
    const sw = (
      <Switch
        disabled={disabled}
        checked={enabled}
        onCheckedChange={(c) => onToggleAction(meta.key, c === true)}
        aria-label={`启用${meta.label}`}
      />
    );
    if (blockReason && !readOnly) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="inline-flex cursor-not-allowed">
              {sw}
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            {blockReason}
          </TooltipContent>
        </Tooltip>
      );
    }
    return sw;
  }

  function renderDelegateScopeConfig(kind: "transfer" | "delegate") {
    const isTransfer = kind === "transfer";
    const scopeField = isTransfer ? "transferScope" : "delegateScope";
    const usersField = isTransfer ? "transferUsers" : "delegateUsers";
    const rolesField = isTransfer ? "transferRoles" : "delegateRoles";
    const deptsField = isTransfer ? "transferDepts" : "delegateDepts";
    const currentScope = (isTransfer ? d.transferScope : d.delegateScope) ?? "all";
    const currentUsers = (isTransfer ? d.transferUsers : d.delegateUsers) ?? "";
    const currentRoles = (isTransfer ? d.transferRoles : d.delegateRoles) ?? "";
    const currentDepts = (isTransfer ? d.transferDepts : d.delegateDepts) ?? "";
    const scopeMeta = TASK_ASSIGNEE_SCOPES.find((s) => s.value === currentScope);

    return (
      <div className={cn("min-w-0 space-y-4", currentScope === "specified" && "pb-16")}>
        <div
          data-validation-field={scopeField}
          className={cn("grid gap-1.5", validationFieldHighlight(highlightField, scopeField))}
        >
          <Label className="text-xs text-muted-foreground">
            {isTransfer ? "转办选人范围" : "委派选人范围"}
          </Label>
          <Select
            value={currentScope}
            onValueChange={(v) => {
              const patch: Partial<ProcessNodeData> = { [scopeField]: v };
              if (v !== "specified") {
                patch[usersField] = undefined;
                patch[rolesField] = undefined;
                patch[deptsField] = undefined;
              }
              onChange(patch);
            }}
            disabled={readOnly}
          >
            <SelectTrigger className="h-9 w-full text-xs">
              <SelectValue placeholder="选择选人范围" />
            </SelectTrigger>
            <SelectContent position="popper">
              {TASK_ASSIGNEE_SCOPES.map((s) => {
                const optionDisabled = s.value === "candidate_pool" && isSelfReview;
                return (
                  <SelectItem
                    key={s.value}
                    value={s.value}
                    disabled={optionDisabled}
                    className="text-xs"
                  >
                    {s.label}
                    {optionDisabled ? "（申请人本人策略不可用）" : ""}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          {scopeMeta && (
            <p className="text-[11px] leading-snug text-muted-foreground">{scopeMeta.hint}</p>
          )}
          {isSelfReview && currentScope === "candidate_pool" && (
            <div className="flex items-start gap-1.5 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-warning">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>当前节点分配策略为「申请人本人」，不允许使用审批候选池作为选人范围，请切换为其他范围。</span>
            </div>
          )}
        </div>

        {currentScope === "specified" && (
          <div
            data-validation-field={usersField}
            className={cn(
              "space-y-3 rounded-xl border border-border/75 bg-muted/20 p-3.5",
              validationFieldHighlight(highlightField, usersField),
            )}
          >
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-foreground">
                {isTransfer ? "转办独立候选池" : "委派独立候选池"}
              </div>
              <p className="text-[11px] leading-snug text-muted-foreground">
                用户、角色、部门至少配置一项，运行时取并集去重并自动排除当前办理人自身。
              </p>
            </div>

            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">候选用户</Label>
              <CandidateUsersSelect
                value={currentUsers}
                names={names}
                disabled={readOnly}
                onChange={(ids, added) => {
                  onChange({ [usersField]: ids || undefined });
                  onMergeNames(added);
                }}
              />
            </div>

            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">候选角色</Label>
              <CandidateRolesSelect
                value={currentRoles}
                disabled={readOnly}
                onChange={(ids, added) => {
                  onChange({ [rolesField]: ids || undefined });
                  onMergeNames(added);
                }}
              />
            </div>

            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">候选部门</Label>
              <CandidateDeptsSelect
                value={currentDepts}
                disabled={readOnly}
                onChange={(ids, added) => {
                  onChange({ [deptsField]: ids || undefined });
                  onMergeNames(added);
                }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ObsidianDialogContent
        icon={readOnly ? Eye : SlidersHorizontal}
        title={`任务操作与规则${d.label ? ` · ${d.label}` : ""}`}
        description={
          readOnly
            ? "只读查看各操作启用状态与已配置策略（可自由切换浏览）"
            : "启停与选择操作，集中配置各操作策略；后续新增操作只需追加注册项。"
        }
        className="w-[calc(100vw-1.5rem)] sm:max-w-3xl"
        bodyClassName="p-0"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <span className="truncate text-xs text-muted-foreground">
              已启用 <strong className="font-mono text-foreground">{enabledCount}</strong> /{" "}
              {USER_TASK_ACTIONS.length}
              {!readOnly && <span className="hidden sm:inline"> 项操作（实时保存至画布）</span>}
            </span>
            <Button size="sm" onClick={() => onOpenChange(false)}>
              {readOnly ? "关闭" : "完成"}
            </Button>
          </div>
        }
      >
        <TooltipProvider delayDuration={180}>
          <div className="flex h-[70dvh] max-h-[600px] flex-col overflow-hidden md:h-[58vh] md:min-h-[380px] md:flex-row">
            {/* 手机端：顶部横向可滚动操作胶囊条（只读态全程可点击切换） */}
            <div
              role="tablist"
              aria-label="操作列表"
              className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-border/75 bg-muted/20 px-3 py-2.5 md:hidden"
            >
              {USER_TASK_ACTIONS.map((meta) => {
                const Icon = meta.icon;
                const enabled = actionButtons.includes(meta.key);
                const selected = currentMeta.key === meta.key;
                return (
                  <button
                    key={meta.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => onActiveActionChange(meta.key)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs font-medium transition-colors",
                      selected
                        ? "border-brand bg-brand/12 text-brand"
                        : "border-border/80 bg-surface text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span>{meta.label}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "size-1.5 rounded-full",
                        enabled ? "bg-success" : "bg-muted-foreground/35",
                      )}
                    />
                  </button>
                );
              })}
            </div>

            {/* 桌面端：左侧操作导航栏（只读态全程可点击切换，仅禁用 Switch） */}
            <nav className="hidden w-52 shrink-0 divide-y divide-border/60 overflow-y-auto border-r border-border/75 bg-muted/20 md:block">
              {USER_TASK_ACTIONS.map((meta) => {
                const Icon = meta.icon;
                const enabled = actionButtons.includes(meta.key);
                const selected = currentMeta.key === meta.key;
                return (
                  <div
                    key={meta.key}
                    role="button"
                    tabIndex={0}
                    onClick={() => onActiveActionChange(meta.key)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onActiveActionChange(meta.key);
                      }
                    }}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 px-3 py-2.5 transition-colors",
                      selected ? "bg-brand/10" : "hover:bg-muted/60",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-lg",
                        enabled ? "bg-brand/15 text-brand" : "bg-muted text-muted-foreground",
                      )}
                    >
                      <Icon className="size-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className={cn(
                          "truncate text-xs font-semibold",
                          selected
                            ? "text-brand"
                            : enabled
                              ? "text-foreground"
                              : "text-muted-foreground",
                        )}
                      >
                        {meta.label}
                      </div>
                      <div className="truncate text-[11px] text-muted-foreground">{meta.desc}</div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                      {renderSwitch(meta)}
                    </div>
                  </div>
                );
              })}
            </nav>

            {/* 右侧/下方：规则详情区 */}
            <div ref={detailRef} className="min-w-0 flex-1 overflow-y-auto p-4 md:p-5">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-border/70 pb-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-brand">
                    <currentMeta.icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <span className="truncate">{currentMeta.label}</span>
                      {readOnly && (
                        <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          只读
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{currentMeta.desc}</div>
                  </div>
                </div>

                {!readOnly && <div className="shrink-0 md:hidden">{renderSwitch(currentMeta)}</div>}
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                    !readOnly && "hidden md:inline-flex",
                    currentEnabled
                      ? "bg-success/12 text-success"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {currentEnabled ? "已启用" : "未启用"}
                </span>
              </div>

              {!currentEnabled ? (
                <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 text-center text-xs text-muted-foreground">
                  <p>「{currentMeta.label}」当前未启用</p>
                  {!readOnly &&
                    (() => {
                      const blockReason = getActionDisableReason(currentMeta.key, false);
                      return blockReason ? (
                        <p className="max-w-xs text-[11px] leading-relaxed text-warning">
                          {blockReason}
                        </p>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onToggleAction(currentMeta.key, true)}
                        >
                          启用并配置规则
                        </Button>
                      );
                    })()}
                </div>
              ) : currentMeta.key === "transfer" || currentMeta.key === "delegate" ? (
                renderDelegateScopeConfig(currentMeta.key)
              ) : currentMeta.key === "back" ? (
                <fieldset disabled={readOnly} className="min-w-0 space-y-4">
                  {backEmptyReason && (
                    <div className="flex items-start gap-1.5 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-warning">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{backEmptyReason}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    <div
                      data-validation-field="backType"
                      className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "backType"))}
                    >
                      <Label className="text-xs text-muted-foreground">驳回方式</Label>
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
                        <SelectTrigger className="h-9 w-full text-xs">
                          <SelectValue placeholder="选择驳回方式" />
                        </SelectTrigger>
                        <SelectContent position="popper">
                          {BACK_TYPES.map((t) => (
                            <SelectItem key={t.value} value={t.value} className="text-xs">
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
                        <Label className="text-xs text-muted-foreground">驳回节点</Label>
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
                            <SelectTrigger className="h-9 w-full text-xs">
                              <SelectValue placeholder="选择驳回到的节点" />
                            </SelectTrigger>
                            <SelectContent position="popper">
                              {backNodeOptions.map((n) => (
                                <SelectItem key={n.id} value={n.id} className="text-xs">
                                  {n.data.label || n.id}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    )}
                  </div>

                  {backType === "choose" && (
                    <div
                      data-validation-field="backCandidateNodeIds"
                      className={cn(
                        "grid gap-1.5",
                        validationFieldHighlight(highlightField, "backCandidateNodeIds"),
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs text-muted-foreground">可选目标白名单（可选）</Label>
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
                                    ? "border-brand bg-brand/10 text-brand"
                                    : "bg-background text-muted-foreground hover:bg-accent",
                                  readOnly && "cursor-not-allowed opacity-60",
                                )}
                              >
                                <span
                                  className={cn(
                                    "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border",
                                    checked && "border-brand bg-brand text-primary-foreground",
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
                      <p className="text-[11px] leading-snug text-muted-foreground">
                        {backCandidateNodeIds.length === 0
                          ? "未选择表示不限范围（所有合规上游历史节点均可选）"
                          : `已限定 ${backCandidateNodeIds.length} 个候选目标节点`}
                      </p>
                    </div>
                  )}

                  <div className="space-y-3 rounded-xl border border-border/75 bg-muted/20 p-3.5">
                    <div className="text-xs font-semibold text-foreground">流转与并行策略</div>
                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                      <div
                        data-validation-field="backAssigneePolicy"
                        className={cn(
                          "grid gap-1.5",
                          validationFieldHighlight(highlightField, "backAssigneePolicy"),
                        )}
                      >
                        <Label className="text-xs text-muted-foreground">回退后任务分配策略</Label>
                        <Select
                          value={backAssigneePolicy}
                          onValueChange={(v) => onChange({ backAssigneePolicy: v })}
                          disabled={readOnly}
                        >
                          <SelectTrigger className="h-9 w-full text-xs">
                            <SelectValue placeholder="选择分配策略" />
                          </SelectTrigger>
                          <SelectContent position="popper">
                            {BACK_ASSIGNEE_POLICIES.map((p) => (
                              <SelectItem key={p.value} value={p.value} className="text-xs">
                                {p.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-[11px] leading-snug text-muted-foreground">
                          {BACK_ASSIGNEE_POLICIES.find((p) => p.value === backAssigneePolicy)?.hint ??
                            "有上次办理人则派回，无则按配置重新分配"}
                        </p>
                      </div>

                      <div
                        data-validation-field="backReturnStrategy"
                        className={cn(
                          "grid gap-1.5",
                          validationFieldHighlight(highlightField, "backReturnStrategy"),
                        )}
                      >
                        <Label className="text-xs text-muted-foreground">重提后流转策略</Label>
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
                          <SelectTrigger className="h-9 w-full text-xs">
                            <SelectValue placeholder="选择重提后流转策略" />
                          </SelectTrigger>
                          <SelectContent position="popper">
                            {BACK_RETURN_STRATEGIES.map((s) => (
                              <SelectItem key={s.value} value={s.value} className="text-xs">
                                {s.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-[11px] leading-snug text-muted-foreground">
                          {BACK_RETURN_STRATEGIES.find((s) => s.value === backReturnStrategy)?.hint}
                        </p>
                      </div>
                    </div>

                    <div
                      data-validation-field="backParallelPolicy"
                      className={cn(
                        "grid gap-1.5",
                        validationFieldHighlight(highlightField, "backParallelPolicy"),
                      )}
                    >
                      <Label className="text-xs text-muted-foreground">并行分支退回粒度</Label>
                      <Select
                        value={backParallelPolicy}
                        onValueChange={(v) => onChange({ backParallelPolicy: v })}
                        disabled={readOnly}
                      >
                        <SelectTrigger className="h-9 w-full text-xs">
                          <SelectValue placeholder="选择并行退回粒度" />
                        </SelectTrigger>
                        <SelectContent position="popper">
                          {BACK_PARALLEL_POLICIES.map((p) => (
                            <SelectItem key={p.value} value={p.value} className="text-xs">
                              {p.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-[11px] leading-snug text-muted-foreground">
                        {BACK_PARALLEL_POLICIES.find((p) => p.value === backParallelPolicy)?.hint}
                      </p>
                    </div>

                    {(backReturnStrategy === "direct_return" ||
                      backReturnStrategy === "choose_on_back") && (
                      <div
                        data-validation-field="backGatewayGuard"
                        className={cn(
                          "flex items-center justify-between gap-2 border-t border-border/60 pt-3",
                          validationFieldHighlight(highlightField, "backGatewayGuard"),
                        )}
                      >
                        <Label htmlFor="back-gateway-guard" className="text-xs">
                          网关防绕过
                          <span className="block text-[11px] font-normal text-muted-foreground">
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
                  </div>
                </fieldset>
              ) : (
                <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs leading-relaxed text-muted-foreground">
                  「{currentMeta.label}」目前无额外策略项（{currentMeta.desc}）。
                </div>
              )}
            </div>
          </div>
        </TooltipProvider>
      </ObsidianDialogContent>
    </Dialog>
  );
}

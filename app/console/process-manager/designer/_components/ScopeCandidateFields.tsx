"use client";

import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TaskAssigneeScope } from "@/types";
import { CandidatePoolFields } from "./CandidateSelects";
import { validationFieldHighlight } from "./ProcessValidationPanel";

// 转办 / 委派 / 抄送共用 4 档范围定义（单一真源，与后端 TaskAssigneeScopeEnum 对齐）。
export const TASK_ASSIGNEE_SCOPES: ReadonlyArray<{
  value: TaskAssigneeScope;
  label: string;
  hint: string;
}> = [
  { value: "all", label: "全站有效用户", hint: "当前办理人可从全站有效用户中选择（自动排除本人）" },
  { value: "same_org", label: "同部门及下级", hint: "仅限当前办理人所属非根部门及下级子部门成员（多部门取并集）" },
  { value: "candidate_pool", label: "当前节点审批候选池", hint: "复用本节点审批候选人配置展开（申请人本人策略不可用）" },
  { value: "specified", label: "独立指定范围", hint: "为本操作单独指定用户、角色或部门（并集去重）" },
];

// 范围 + 独立候选池表单（UserTaskActionsDialog 的 transfer/delegate/copy 与 startEvent 发起抄送共用）。
export function ScopeCandidateFields({
  scopeLabel,
  poolTitle,
  poolHint = "用户、角色、部门至少配置一项，运行时取并集去重并自动排除操作人自身。",
  scopeField,
  usersField,
  scope,
  users,
  roles,
  depts,
  names,
  readOnly,
  highlightField,
  allowCandidatePool = true,
  hideCandidatePoolOption = false,
  candidatePoolDisabledNote = "（申请人本人策略不可用）",
  candidatePoolWarning = "当前节点不允许使用审批候选池作为选人范围，请切换为其他范围。",
  bottomPad = false,
  onChangeScope,
  onChangeUsers,
  onChangeRoles,
  onChangeDepts,
  onMergeNames,
}: {
  scopeLabel: string;
  poolTitle: string;
  poolHint?: string;
  scopeField: string;
  usersField: string;
  scope: string;
  users: string;
  roles: string;
  depts: string;
  names: Record<string, string>;
  readOnly: boolean;
  highlightField?: string | null;
  allowCandidatePool?: boolean;
  hideCandidatePoolOption?: boolean;
  candidatePoolDisabledNote?: string;
  candidatePoolWarning?: string;
  /** 弹窗内展开独立候选池时预留底部滚动余量，避免内联下拉被裁切 */
  bottomPad?: boolean;
  onChangeScope: (nextScope: string) => void;
  onChangeUsers: (ids: string) => void;
  onChangeRoles: (ids: string) => void;
  onChangeDepts: (ids: string) => void;
  onMergeNames: (added: Record<string, string>) => void;
}) {
  const scopeMeta = TASK_ASSIGNEE_SCOPES.find((s) => s.value === scope);
  const options = TASK_ASSIGNEE_SCOPES.filter(
    (s) =>
      !(hideCandidatePoolOption && s.value === "candidate_pool" && scope !== "candidate_pool"),
  );

  return (
    <div className={cn("min-w-0 space-y-4", bottomPad && scope === "specified" && "pb-16")}>
      <div
        data-validation-field={scopeField}
        className={cn("grid gap-1.5", validationFieldHighlight(highlightField, scopeField))}
      >
        <Label className="text-xs text-muted-foreground">{scopeLabel}</Label>
        <Select value={scope} onValueChange={onChangeScope} disabled={readOnly}>
          <SelectTrigger className="h-9 w-full text-xs">
            <SelectValue placeholder="选择选人范围" />
          </SelectTrigger>
          <SelectContent position="popper">
            {options.map((s) => {
              const optionDisabled = s.value === "candidate_pool" && !allowCandidatePool;
              return (
                <SelectItem
                  key={s.value}
                  value={s.value}
                  disabled={optionDisabled}
                  className="text-xs"
                >
                  {s.label}
                  {optionDisabled ? candidatePoolDisabledNote : ""}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        {scopeMeta && (
          <p className="text-[11px] leading-snug text-muted-foreground">{scopeMeta.hint}</p>
        )}
        {!allowCandidatePool && scope === "candidate_pool" && (
          <div className="flex items-start gap-1.5 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-warning">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{candidatePoolWarning}</span>
          </div>
        )}
      </div>

      {scope === "specified" && (
        <div
          data-validation-field={usersField}
          className={cn(
            "space-y-3 rounded-xl border border-border/75 bg-muted/20 p-3.5",
            validationFieldHighlight(highlightField, usersField),
          )}
        >
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-foreground">{poolTitle}</div>
            <p className="text-[11px] leading-snug text-muted-foreground">{poolHint}</p>
          </div>
          <CandidatePoolFields
            users={users}
            roles={roles}
            depts={depts}
            names={names}
            disabled={readOnly}
            onChangeUsers={onChangeUsers}
            onChangeRoles={onChangeRoles}
            onChangeDepts={onChangeDepts}
            onMergeNames={onMergeNames}
          />
        </div>
      )}
    </div>
  );
}

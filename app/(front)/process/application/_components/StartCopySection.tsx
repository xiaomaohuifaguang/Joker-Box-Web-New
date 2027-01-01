"use client";

import { useState } from "react";
import { Send, UserPlus, X } from "lucide-react";
import { useUser } from "@/hooks/useUser";
import { getStartCopyCandidates } from "@/lib/api/process";
import { Textarea } from "@/components/ui/textarea";
import type { SelectorUser, TaskAssigneeScope } from "@/types";
import { SCOPE_LABELS, ScopedUserPickerDialog } from "./ScopedUserPickerDialog";

// 发起页 / 草稿编辑页共用的「发起抄送」区块（仅 startEvent 开启 allowCopy 时渲染）。
// 草稿 saveDraft 不暂存抄送人，仅在 POST /processInstance/start 提交时随 ccUserIds / ccRemark 一并落库。
export function StartCopySection({
  allowCopy,
  copyScope,
  definitionId,
  version,
  users,
  remark,
  disabled,
  onUsersChange,
  onRemarkChange,
}: {
  allowCopy?: boolean;
  copyScope?: TaskAssigneeScope | (string & {});
  definitionId?: number;
  version?: string;
  users: SelectorUser[];
  remark: string;
  disabled?: boolean;
  onUsersChange: (users: SelectorUser[]) => void;
  onRemarkChange: (remark: string) => void;
}) {
  const { user } = useUser();
  const [open, setOpen] = useState(false);

  if (!allowCopy) return null;

  const effectiveScope = copyScope || "all";
  const scopeLabel = SCOPE_LABELS[effectiveScope] ?? "指定范围";

  return (
    <div className="space-y-2.5 border-t border-border/60 pt-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-xs font-medium text-foreground">发起抄送</span>
          <span className="ml-1.5 text-[11px] text-muted-foreground">可选 · {scopeLabel}</span>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen(true)}
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-border/75 bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-brand/45 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <UserPlus className="size-3" />
          选择人员
        </button>
      </div>

      {users.length > 0 && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {users.map((u) => {
              const label = u.nickname || u.username || `#${u.id}`;
              return (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-xs text-foreground ring-1 ring-brand/20"
                >
                  <span className="max-w-28 truncate">{label}</span>
                  {!disabled && (
                    <button
                      type="button"
                      aria-label={`移除抄送人 ${label}`}
                      onClick={() => onUsersChange(users.filter((x) => x.id !== u.id))}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
          <Textarea
            value={remark}
            onChange={(e) => onRemarkChange(e.target.value)}
            placeholder="抄送附言（可选，最多 500 字）…"
            maxLength={500}
            disabled={disabled}
            className="field-sizing-fixed h-16 text-xs"
          />
        </>
      )}

      <ScopedUserPickerDialog
        open={open}
        sessionId={`start-copy|${definitionId ?? ""}|${version ?? ""}`}
        mode="multiple"
        title="选择抄送人"
        description="发起流程后，所选人员将在审批中心「抄送我的」中收到只读知会。"
        icon={Send}
        scope={effectiveScope}
        currentUserId={user?.userId}
        initialSelected={users}
        loadCandidates={
          definitionId != null
            ? () => getStartCopyCandidates(definitionId, version)
            : undefined
        }
        confirmText="确定"
        allowEmpty
        onOpenChange={setOpen}
        onConfirm={(picked) => {
          onUsersChange(picked);
        }}
      />
    </div>
  );
}

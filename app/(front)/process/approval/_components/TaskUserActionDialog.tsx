"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, Check, Loader2, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { notifyApiError } from "@/lib/api";
import {
  delegateProcessTask,
  getTaskActionCandidates,
  transferProcessTask,
} from "@/lib/api/process";
import { selectorUserByScope } from "@/lib/api/user";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type {
  ProcessTaskDelegateAction,
  SelectorUser,
  TaskAssigneeScope,
} from "@/types";

const SCOPE_LABELS: Record<string, string> = {
  all: "全站有效用户",
  same_org: "同部门及下级",
  candidate_pool: "当前节点审批候选池",
  specified: "节点指定范围",
};

// 前台审批页·转办/委派选人弹窗：
// - all / same_org：直接调用 POST /user/selectorByScope（客户端排除当前登录人自身）；
// - candidate_pool / specified：弹窗打开时懒加载 GET /processTask/actionCandidates（后端已剔除自身与同会签已有待办人），本地关键字筛选。
export function TaskUserActionDialog({
  open,
  action,
  taskId,
  scope,
  currentUserId,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  action: ProcessTaskDelegateAction | null;
  taskId?: string;
  scope?: TaskAssigneeScope | (string & {});
  currentUserId?: number;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const effectiveScope = scope || "all";
  const isRemoteScope = effectiveScope === "all" || effectiveScope === "same_org";
  const isTransfer = action === "transfer";

  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<SelectorUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [remark, setRemark] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // 弹窗打开或目标任务/动作/范围切换时重置表单状态（render 期内条件重置，避免 effect 内同步 setState）。
  const sessionKey = open && action ? `${action}|${taskId ?? ""}|${effectiveScope}` : "";
  const [prevSessionKey, setPrevSessionKey] = useState(sessionKey);
  if (prevSessionKey !== sessionKey) {
    setPrevSessionKey(sessionKey);
    setQuery("");
    setUsers([]);
    setSelectedId(null);
    setRemark("");
    setLoading(Boolean(sessionKey && taskId));
  }

  // 远程搜索范围（all / same_org）：关键字变动时切回加载态（防抖触发查询）。
  const remoteQuery = isRemoteScope ? query.trim() : "";
  const remoteFetchKey =
    sessionKey && isRemoteScope ? `${sessionKey}|${remoteQuery}` : "";
  const [prevRemoteKey, setPrevRemoteKey] = useState(remoteFetchKey);
  if (prevRemoteKey !== remoteFetchKey) {
    setPrevRemoteKey(remoteFetchKey);
    if (remoteFetchKey) setLoading(true);
  }

  useEffect(() => {
    if (!open || !action || !taskId) return;
    let cancelled = false;

    if (isRemoteScope) {
      const delay = remoteQuery ? 250 : 0;
      const timer = window.setTimeout(() => {
        selectorUserByScope({
          ...(effectiveScope === "same_org" ? { currentUserOrgOnly: true } : {}),
          search: remoteQuery || undefined,
          limit: 30,
        })
          .then((list) => {
            if (cancelled) return;
            setUsers(
              currentUserId != null
                ? list.filter((u) => u.id !== currentUserId)
                : list,
            );
          })
          .catch((err) => {
            if (cancelled) return;
            setUsers([]);
            notifyApiError(err, "加载可选用户失败");
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
      }, delay);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    getTaskActionCandidates(taskId, action)
      .then((list) => {
        if (!cancelled) setUsers(list);
      })
      .catch((err) => {
        if (cancelled) return;
        setUsers([]);
        notifyApiError(err, "加载可选人员失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, action, taskId, effectiveScope, isRemoteScope, remoteQuery, currentUserId]);

  const filteredUsers = useMemo(() => {
    if (isRemoteScope) return users;
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const nick = (u.nickname || "").toLowerCase();
      const uname = (u.username || "").toLowerCase();
      const org = (u.orgNames ?? []).join(" ").toLowerCase();
      return nick.includes(q) || uname.includes(q) || org.includes(q);
    });
  }, [isRemoteScope, users, query]);

  async function handleConfirm() {
    if (!action || !taskId || selectedId == null || submitting) return;
    setSubmitting(true);
    const trimmedRemark = remark.trim() || undefined;
    try {
      if (action === "transfer") {
        await transferProcessTask({
          taskId,
          targetUserId: selectedId,
          remark: trimmedRemark,
        });
        toast.success("已转办");
      } else {
        await delegateProcessTask({
          taskId,
          targetUserId: selectedId,
          remark: trimmedRemark,
        });
        toast.success("已委派");
      }
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      notifyApiError(err, isTransfer ? "转办失败" : "委派失败");
    } finally {
      setSubmitting(false);
    }
  }

  const actionLabel = isTransfer ? "转办" : "委派";
  const scopeLabel = SCOPE_LABELS[effectiveScope] ?? "指定范围";
  const emptyText = query.trim()
    ? "未找到匹配的用户"
    : effectiveScope === "same_org"
      ? "当前部门及下级暂无其他可选成员"
      : isRemoteScope
        ? "暂无可选用户"
        : "当前节点配置范围内暂无其他可选人员";

  return (
    <Dialog
      open={open && action != null}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand/12 text-brand">
              {isTransfer ? (
                <ArrowRightLeft className="size-4" />
              ) : (
                <UserPlus className="size-4" />
              )}
            </span>
            <span>{actionLabel}任务</span>
            <Badge variant="secondary" className="ml-1 text-[11px] font-normal">
              {scopeLabel}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            {isTransfer
              ? "选择目标办理人后，当前任务将直接移交对方全权办理。"
              : "选择目标受托人协助处理；对方回复委派后，任务将回到你的待办由你最终审批。"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isRemoteScope
                  ? "输入姓名或账号搜索…"
                  : "在可选范围内筛选姓名、账号或部门…"
              }
              disabled={submitting}
              className="h-9 pl-9 text-xs"
            />
          </div>

          <div className="max-h-56 overflow-y-auto rounded-xl border border-border/75 bg-background/60 p-1.5">
            {loading ? (
              <div className="flex items-center justify-center gap-1.5 py-8 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                正在加载可选人员…
              </div>
            ) : filteredUsers.length === 0 ? (
              <p className="px-3 py-8 text-center text-xs text-muted-foreground">
                {emptyText}
              </p>
            ) : (
              <div className="space-y-1">
                {filteredUsers.map((u) => {
                  const selected = selectedId === u.id;
                  const displayName = u.nickname || u.username || `#${u.id}`;
                  const orgText = (u.orgNames ?? []).filter(Boolean).join(" / ");
                  return (
                    <button
                      key={u.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => setSelectedId(u.id)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                        selected
                          ? "bg-brand/12 text-foreground ring-1 ring-brand/35"
                          : "hover:bg-accent/70",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                          selected
                            ? "border-brand bg-brand text-background"
                            : "border-border bg-background",
                        )}
                      >
                        {selected && <Check className="size-2.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="truncate text-xs font-medium text-foreground">
                            {displayName}
                          </span>
                          {u.username && u.username !== displayName && (
                            <span className="truncate font-mono text-[11px] text-muted-foreground">
                              {u.username}
                            </span>
                          )}
                        </div>
                        {orgText && (
                          <div className="truncate text-[11px] text-muted-foreground">
                            {orgText}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs text-muted-foreground">
              {actionLabel}说明（可空）
            </label>
            <Textarea
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder={`填写${actionLabel}原因或交接说明…`}
              maxLength={500}
              disabled={submitting}
              className="field-sizing-fixed h-20 text-xs"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            type="button"
            disabled={selectedId == null || submitting}
            onClick={handleConfirm}
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            确认{actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

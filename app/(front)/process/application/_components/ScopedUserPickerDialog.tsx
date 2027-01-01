"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { notifyApiError } from "@/lib/api";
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
import type { SelectorUser, TaskAssigneeScope } from "@/types";

export const SCOPE_LABELS: Record<string, string> = {
  all: "全站有效用户",
  same_org: "同部门及下级",
  candidate_pool: "当前节点审批候选池",
  specified: "节点指定范围",
};

function userDisplayName(u: SelectorUser): string {
  return u.nickname || u.username || `#${u.id}`;
}

// 通用范围选人弹窗（转办 / 委派 / 办理抄送 / 发起与草稿抄送 四处共用）：
// - all / same_org：防抖调用 POST /user/selectorByScope（客户端排除 currentUserId）；
// - candidate_pool / specified：打开弹窗时通过 loadCandidates 懒加载一次，本地关键字筛选；
// - mode="multiple" 时跨搜索关键字保留已选人员并展示可移除胶囊条。
export function ScopedUserPickerDialog({
  open,
  sessionId,
  mode,
  title,
  description,
  icon: Icon,
  scope,
  currentUserId,
  initialSelected,
  loadCandidates,
  withRemark = false,
  allowEmpty = false,
  ordered = false,
  topSlot,
  remarkLabel = "说明（可空）",
  remarkPlaceholder = "填写说明…",
  confirmText = "确认",
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  /** 标识本次弹窗会话（变更即重置搜索词/已选/附言并重拉候选） */
  sessionId: string;
  mode: "single" | "multiple";
  title: string;
  description: string;
  icon: LucideIcon;
  scope?: TaskAssigneeScope | (string & {});
  currentUserId?: number;
  initialSelected?: SelectorUser[];
  /** candidate_pool / specified 模式下打开弹窗懒加载 1 次 */
  loadCandidates?: () => Promise<SelectorUser[]>;
  withRemark?: boolean;
  /** 允许空选确认（用于发起抄送弹窗中取消全部已选并确认清空） */
  allowEmpty?: boolean;
  /** 多选时展示 1 → 2 → 3 顺位编号并支持前后调序（前/后加签用） */
  ordered?: boolean;
  /** 弹窗主体顶部扩展区（如加签方式切换） */
  topSlot?: ReactNode;
  remarkLabel?: string;
  remarkPlaceholder?: string;
  confirmText?: string;
  onOpenChange: (open: boolean) => void;
  /** 返回 true 或 resolve 表示成功并关闭弹窗；抛错时弹窗保持打开（由内部或调用方 toast） */
  onConfirm: (selected: SelectorUser[], remark?: string) => Promise<void> | void;
}) {
  const effectiveScope = scope || "all";
  const isRemoteScope = effectiveScope === "all" || effectiveScope === "same_org";

  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<SelectorUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<SelectorUser[]>([]);
  const [remark, setRemark] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadCandidatesRef = useRef(loadCandidates);
  useEffect(() => {
    loadCandidatesRef.current = loadCandidates;
  });

  // 打开弹窗或会话标识/范围变化时重置（render 期内条件重置，避免 effect 同步 setState）。
  const sessionKey = open ? `${sessionId}|${effectiveScope}` : "";
  const [prevSessionKey, setPrevSessionKey] = useState(sessionKey);
  if (prevSessionKey !== sessionKey) {
    setPrevSessionKey(sessionKey);
    setQuery("");
    setUsers([]);
    setSelected(sessionKey ? (initialSelected ?? []) : []);
    setRemark("");
    setLoading(Boolean(sessionKey));
  }

  // 远程搜索范围仅在去空格关键字变化时置 loading 并重拉。
  const remoteQuery = isRemoteScope ? query.trim() : "";
  const remoteFetchKey = sessionKey && isRemoteScope ? `${sessionKey}|${remoteQuery}` : "";
  const [prevRemoteKey, setPrevRemoteKey] = useState(remoteFetchKey);
  if (prevRemoteKey !== remoteFetchKey) {
    setPrevRemoteKey(remoteFetchKey);
    if (remoteFetchKey) setLoading(true);
  }

  useEffect(() => {
    if (!open || !sessionKey) return;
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

    const loader = loadCandidatesRef.current;
    if (!loader) {
      const timer = window.setTimeout(() => {
        if (!cancelled) setLoading(false);
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    loader()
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
  }, [open, sessionKey, effectiveScope, isRemoteScope, remoteQuery, currentUserId]);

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

  const selectedIdSet = useMemo(() => new Set(selected.map((u) => u.id)), [selected]);

  function toggleUser(u: SelectorUser) {
    if (mode === "single") {
      setSelected([u]);
      return;
    }
    setSelected((prev) =>
      prev.some((x) => x.id === u.id)
        ? prev.filter((x) => x.id !== u.id)
        : [...prev, u],
    );
  }

  function moveSelected(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= selected.length) return;
    setSelected((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  async function handleConfirm() {
    if ((!allowEmpty && selected.length === 0) || submitting) return;
    setSubmitting(true);
    try {
      await onConfirm(selected, withRemark ? remark.trim() || undefined : undefined);
      onOpenChange(false);
    } catch {
      // 错误提示由调用方 notifyApiError 处理，弹窗保持打开以便修改重试。
    } finally {
      setSubmitting(false);
    }
  }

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
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand/12 text-brand">
              <Icon className="size-4" />
            </span>
            <span>{title}</span>
            <Badge variant="secondary" className="ml-1 text-[11px] font-normal">
              {scopeLabel}
            </Badge>
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {topSlot}

          {mode === "multiple" && selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/70 bg-muted/30 p-2">
              {selected.map((u, idx) => (
                <div key={u.id} className="inline-flex items-center gap-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-background px-2 py-0.5 text-xs text-foreground ring-1 ring-border/70">
                    {ordered && (
                      <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand/15 font-mono text-[10px] font-medium text-brand">
                        {idx + 1}
                      </span>
                    )}
                    <span className="max-w-28 truncate">{userDisplayName(u)}</span>
                    {ordered && selected.length > 1 && (
                      <>
                        <button
                          type="button"
                          disabled={submitting || idx === 0}
                          aria-label={`前移 ${userDisplayName(u)}`}
                          onClick={() => moveSelected(idx, -1)}
                          className="text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <ChevronLeft className="size-3" />
                        </button>
                        <button
                          type="button"
                          disabled={submitting || idx === selected.length - 1}
                          aria-label={`后移 ${userDisplayName(u)}`}
                          onClick={() => moveSelected(idx, 1)}
                          className="text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <ChevronRight className="size-3" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={submitting}
                      aria-label={`移除 ${userDisplayName(u)}`}
                      onClick={() => setSelected((prev) => prev.filter((x) => x.id !== u.id))}
                      className="text-muted-foreground hover:text-foreground disabled:opacity-40"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                  {ordered && idx < selected.length - 1 && (
                    <span aria-hidden className="text-[11px] text-muted-foreground">
                      →
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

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
                  const isPicked = selectedIdSet.has(u.id);
                  const rank = ordered && mode === "multiple" ? selected.findIndex((x) => x.id === u.id) : -1;
                  const displayName = userDisplayName(u);
                  const orgText = (u.orgNames ?? []).filter(Boolean).join(" / ");
                  return (
                    <button
                      key={u.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => toggleUser(u)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                        isPicked
                          ? "bg-brand/12 text-foreground ring-1 ring-brand/35"
                          : "hover:bg-accent/70",
                      )}
                    >
                      {ordered && mode === "multiple" ? (
                        <span
                          className={cn(
                            "flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-medium transition-colors",
                            isPicked
                              ? "bg-brand text-background"
                              : "border border-border bg-background text-transparent",
                          )}
                        >
                          {rank !== -1 ? rank + 1 : ""}
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center border transition-colors",
                            mode === "single" ? "rounded-full" : "rounded",
                            isPicked
                              ? "border-brand bg-brand text-background"
                              : "border-border bg-background",
                          )}
                        >
                          {isPicked && <Check className="size-2.5" />}
                        </span>
                      )}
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

          {withRemark && (
            <div className="grid gap-1.5">
              <label className="text-xs text-muted-foreground">{remarkLabel}</label>
              <Textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder={remarkPlaceholder}
                maxLength={500}
                disabled={submitting}
                className="field-sizing-fixed h-20 text-xs"
              />
            </div>
          )}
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
            disabled={(!allowEmpty && selected.length === 0) || submitting}
            onClick={handleConfirm}
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {confirmText}
            {mode === "multiple" && selected.length > 0 ? `（${selected.length}）` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

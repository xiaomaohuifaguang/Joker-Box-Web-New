"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useUser } from "@/hooks/useUser";
import { notifyApiError } from "@/lib/api";
import {
  claimProcessTask,
  getProcessInstanceInfo,
} from "@/lib/api/process";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Container } from "@/components/Container";
import { ProcessFlowButtons } from "@/components/process-flow/ProcessFlowButtons";
import {
  PROCESS_INSTANCE_STATUS,
  PROCESS_INSTANCE_STATUS_FALLBACK,
  type ProcessInstance,
} from "@/types";
import { ProcessWorkHeader } from "./ProcessWorkHeader";
import {
  hasProcessForm,
  seedProcessFormValues,
  useHasVisibleProcessForm,
  ProcessFormFields,
} from "./ProcessForm";

// 查看实例详情视图（方案 B1 · 自适应居中收束）：
// 外层固定 @container/work max-w-6xl；有可见表单时 @4xl/work 走 8/4 双栏，窄容器自动缩单栏；无表单或全隐藏时收束为居中 w-full max-w-4xl 批办卡。
// showClaim=true（待认领进入）时，提供「确认认领」按钮。
export function DetailView({
  instanceId,
  taskId,
  onBack,
  showClaim,
  onClaimed,
}: {
  instanceId: number;
  taskId?: string;
  onBack: () => void;
  showClaim?: boolean;
  onClaimed?: () => void;
}) {
  const { user } = useUser();
  const [detail, setDetail] = useState<ProcessInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  // 查看态默认不引入联动规则（全量静态展示已存数据）；切换后严格按联动（该隐就隐），但始终只读。
  const [useLinkage, setUseLinkage] = useState(false);

  const [prevKey, setPrevKey] = useState(`${instanceId}|${taskId ?? ""}`);
  const depKey = `${instanceId}|${taskId ?? ""}`;
  if (prevKey !== depKey) {
    setPrevKey(depKey);
    setDetail(null);
    setLoading(true);
  }

  useEffect(() => {
    let cancelled = false;
    getProcessInstanceInfo(instanceId, taskId)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [instanceId, taskId]);

  async function handleClaim() {
    if (taskId == null || claiming) return;
    setClaiming(true);
    try {
      await claimProcessTask({ taskId });
      toast.success("认领成功");
      onClaimed?.();
    } catch (err) {
      notifyApiError(err, "认领失败");
    } finally {
      setClaiming(false);
    }
  }

  const showForm = hasProcessForm(detail?.taskForm);
  const formValues = useMemo(
    () => seedProcessFormValues(detail?.taskForm),
    [detail],
  );
  const hasVisibleForm = useHasVisibleProcessForm(detail?.taskForm, formValues, {
    readOnly: true,
    linkage: useLinkage,
  });
  // 仅当表单定义了联动规则时才提供切换（否则切换无意义）。
  const hasLinkage =
    (detail?.taskForm?.globalForm?.linkageRules?.length ?? 0) > 0;

  const st =
    PROCESS_INSTANCE_STATUS[detail?.processStatus ?? ""] ??
    PROCESS_INSTANCE_STATUS_FALLBACK;
  const subtitle = `${detail?.processDefinitionName ?? ""}${
    detail?.processDefinitionVersion ? ` · v${detail.processDefinitionVersion}` : ""
  }`;
  const delegateeName = detail?.assigneeName || detail?.assignee || "";
  const isPendingDelegate =
    detail?.delegationState === "PENDING" && delegateeName.length > 0;
  const isOwnerViewer =
    user?.userId != null &&
    detail?.owner != null &&
    String(user.userId) === String(detail.owner);
  const delegationBanner = isPendingDelegate ? (
    <div className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs text-foreground">
      <UserCheck className="mt-0.5 size-4 shrink-0 text-warning" />
      <p className="leading-relaxed">
        {!isOwnerViewer && detail?.ownerName
          ? `本任务已由「${detail.ownerName}」委派给「${delegateeName}」处理中。`
          : `本任务已委派给「${delegateeName}」处理中，待对方回复归还后将回到你的「待办」列表。`}
      </p>
    </div>
  ) : null;

  const linkageSwitch = hasLinkage ? (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <Switch
        checked={useLinkage}
        onCheckedChange={setUseLinkage}
        aria-label="按联动规则显示"
      />
      按联动规则显示
    </label>
  ) : null;

  return (
    <Container className="@container/work max-w-6xl flex-1 py-8 md:py-10">
      <div className="mb-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="-ml-2 rounded-full text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          返回
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 @4xl/work:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-border/65 bg-surface p-6 shadow-sm @4xl/work:col-span-8">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-9 w-72 max-w-full" />
            <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2">
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl sm:col-span-2" />
            </div>
          </div>
          <div className="space-y-4 @4xl/work:col-span-4">
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        </div>
      ) : detail == null ? (
        <div className="mx-auto w-full max-w-4xl rounded-2xl border border-border/65 bg-surface px-6 py-16 text-center text-sm text-muted-foreground shadow-sm">
          加载失败，请返回重试。
        </div>
      ) : hasVisibleForm ? (
        <div className="grid grid-cols-1 items-start gap-5 @4xl/work:grid-cols-12">
          {/* 左 8 列：只读表单单据 */}
          <article className="space-y-6 rounded-2xl border border-border/65 bg-surface p-6 shadow-sm sm:p-7 @4xl/work:col-span-8">
            <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border/60 pb-5">
              <div className="min-w-0">
                <p className="font-mono text-xs tracking-wider text-muted-foreground">
                  <span className="mr-0.5 text-foreground/70">№</span>
                  {detail.code || "—"}
                </p>
                <h1 className="mt-1.5 font-brand text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                  {detail.title || "未命名流程"}
                </h1>
              </div>
              {linkageSwitch}
            </header>

            {delegationBanner}

            {showForm && detail.taskForm && (
              <ProcessFormFields
                form={detail.taskForm}
                readOnly
                linkage={useLinkage}
                values={formValues}
                errors={{}}
                onChange={() => {}}
              />
            )}
          </article>

          {/* 右 4 列：粘性工单信息 + 任务认领 */}
          <aside className="space-y-4 @4xl/work:sticky @4xl/work:top-[calc(var(--front-chrome-h,4rem)+1rem)] @4xl/work:col-span-4 @4xl/work:self-start">
            <section className="rounded-2xl border border-border/65 bg-surface p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">工单信息</span>
                <Badge variant={st.variant} className="motion-safe:-rotate-2">
                  {st.label}
                </Badge>
              </div>
              <dl className="mt-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">流程</dt>
                  <dd className="truncate font-medium text-foreground">{subtitle || "-"}</dd>
                </div>
                {detail.taskName && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">当前任务</dt>
                    <dd className="truncate rounded-full bg-brand/12 px-2 py-0.5 font-medium text-foreground">
                      {detail.taskName}
                    </dd>
                  </div>
                )}
                {isPendingDelegate && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">当前受托人</dt>
                    <dd className="truncate font-medium text-foreground">
                      {delegateeName}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">创建时间</dt>
                  <dd className="font-mono text-foreground tabular-nums">
                    {detail.createTime || "-"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">更新时间</dt>
                  <dd className="font-mono text-foreground tabular-nums">
                    {detail.updateTime || "-"}
                  </dd>
                </div>
              </dl>
              <ProcessFlowButtons
                fullWidth
                className="mt-4"
                definitionId={detail.processDefinitionId}
                version={detail.processDefinitionVersion}
                track={detail.processTrack}
              />
            </section>

            {showClaim && (
              <section className="space-y-3 rounded-2xl border border-border/65 bg-surface p-5 shadow-sm">
                <h2 className="text-xs font-medium text-muted-foreground">任务认领</h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  认领后该任务将进入你的「待办」列表，由你负责处理。
                </p>
                <button
                  type="button"
                  disabled={claiming}
                  onClick={handleClaim}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-medium text-background shadow-2xs transition-opacity hover:opacity-90 disabled:opacity-60 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {claiming && <Loader2 className="size-4 animate-spin" />}
                  确认认领
                </button>
              </section>
            )}
          </aside>
        </div>
      ) : (
        /* 无可见表单：居中 w-full max-w-4xl 自适应详情卡 */
        <article className="mx-auto w-full max-w-4xl rounded-2xl border border-border/65 bg-surface shadow-sm">
          <div className="rounded-t-2xl border-b border-border/65 bg-background/40 px-6 py-6 sm:px-7">
            <ProcessWorkHeader
              code={detail.code}
              title={detail.title}
              subtitle={subtitle}
              processStatus={detail.processStatus}
              taskName={detail.taskName}
              action={
                <ProcessFlowButtons
                  definitionId={detail.processDefinitionId}
                  version={detail.processDefinitionVersion}
                  track={detail.processTrack}
                />
              }
            />
          </div>

          <div className="space-y-5 p-6 sm:p-7">
            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border/60 bg-background/45 p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">创建时间</dt>
                <dd className="mt-1 font-mono text-foreground tabular-nums">
                  {detail.createTime || "-"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">更新时间</dt>
                <dd className="mt-1 font-mono text-foreground tabular-nums">
                  {detail.updateTime || "-"}
                </dd>
              </div>
            </dl>

            {delegationBanner}

            {linkageSwitch && (
              <div className="flex items-center justify-end">{linkageSwitch}</div>
            )}
          </div>

          {showClaim && (
            <footer className="flex items-center justify-end rounded-b-2xl border-t border-border/70 bg-background/35 px-6 py-4 sm:px-7">
              <button
                type="button"
                disabled={claiming}
                onClick={handleClaim}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-medium text-background shadow-2xs transition-opacity hover:opacity-90 disabled:opacity-60 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {claiming && <Loader2 className="size-4 animate-spin" />}
                确认认领
              </button>
            </footer>
          )}
        </article>
      )}
    </Container>
  );
}

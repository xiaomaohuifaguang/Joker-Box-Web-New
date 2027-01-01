"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRightLeft,
  CornerUpLeft,
  Loader2,
  Reply,
  Send,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useUser } from "@/hooks/useUser";
import { notifyApiError } from "@/lib/api";
import {
  addSignProcessTask,
  backProcessTask,
  copyProcessTask,
  delegateProcessTask,
  getProcessInstanceInfo,
  getTaskActionCandidates,
  passProcessTask,
  rejectProcessTask,
  resolveDelegateTask,
  transferProcessTask,
} from "@/lib/api/process";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Container } from "@/components/Container";
import { ProcessFlowButtons } from "@/components/process-flow/ProcessFlowButtons";
import type { DynamicFormRendererHandle } from "@/app/console/form/dynamicForm-manager/_components/DynamicFormRenderer";
import {
  hasProcessForm,
  seedProcessFormValues,
  useHasVisibleProcessForm,
  ProcessFormFields,
} from "../../application/_components/ProcessForm";
import {
  NextTaskCandidatePicker,
  compactChooseMap,
  missingChooseNodes,
  selectableChooseInfos,
} from "../../application/_components/NextTaskCandidatePicker";
import { ProcessWorkHeader } from "../../application/_components/ProcessWorkHeader";
import { ScopedUserPickerDialog } from "../../application/_components/ScopedUserPickerDialog";
import {
  PROCESS_BUTTON_ACTIONS,
  PROCESS_INSTANCE_STATUS,
  PROCESS_INSTANCE_STATUS_FALLBACK,
  type ProcessAddSignType,
  type ProcessButtonActionKey,
  type ProcessInstance,
  type ProcessTaskCandidateAction,
  type SelectorUser,
} from "@/types";

const ADD_SIGN_MODE_META: Record<
  ProcessAddSignType,
  { label: string; desc: string }
> = {
  before: {
    label: "前加签",
    desc: "在当前审批前按顺序依次审批，全部通过后回到你继续审批。",
  },
  after: {
    label: "后加签",
    desc: "视为你已同意（并保存当前已填表单），按顺序流经加签人全部通过后推进下一节点。",
  },
  parallel: {
    label: "并加签",
    desc: "向当前多实例节点动态追加同级正式审批人，不影响你当前办理。",
  },
};

const USER_ACTION_META = {
  add_sign: {
    title: "加签",
    icon: Users,
    remarkLabel: "加签说明（可空）",
    remarkPlaceholder: "填写加签原因或审批提示…",
    confirmText: "确认加签",
  },
  copy: {
    title: "抄送流程",
    description: "选择需要知会的人员；抄送不会改变当前任务状态或已填写的表单内容。",
    icon: Send,
    remarkLabel: "抄送附言（可空）",
    remarkPlaceholder: "填写抄送附言…",
    confirmText: "确认抄送",
  },
  delegate: {
    title: "委派任务",
    description: "选择目标受托人协助处理；对方回复委派后，任务将回到你的待办由你最终审批。",
    icon: UserPlus,
    remarkLabel: "委派说明（可空）",
    remarkPlaceholder: "填写委派原因或交接说明…",
    confirmText: "确认委派",
  },
  transfer: {
    title: "转办任务",
    description: "选择目标办理人后，当前任务将直接移交对方全权办理。",
    icon: ArrowRightLeft,
    remarkLabel: "转办说明（可空）",
    remarkPlaceholder: "填写转办原因或交接说明…",
    confirmText: "确认转办",
  },
} as const;

// 处理任务视图（方案 B1 · 自适应居中收束）：
// 外层固定 @container/work max-w-6xl；有可见表单时 @4xl/work 走 8/4 双栏签批台（左表单 / 右粘性工单信息与签批决策），窄容器自动缩单栏；
// 未绑定表单或节点无可见字段时收束为居中 w-full max-w-4xl 精致批办卡，避免左侧大片留白。
export function HandleView({
  instanceId,
  taskId,
  onBack,
  onDone,
  actionLabels,
}: {
  instanceId: number;
  taskId?: string;
  onBack: () => void;
  onDone: () => void;
  actionLabels?: Partial<Record<ProcessButtonActionKey, string>>;
}) {
  const { user } = useUser();
  const [detail, setDetail] = useState<ProcessInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  // 下一用户任务候选人选择（prev_choose）：nodeId -> 选中人员 id 集合。
  const [choose, setChoose] = useState<Record<string, number[]>>({});
  const rendererRef = useRef<DynamicFormRendererHandle>(null);

  // 待确认的动作（点开确认框）；转办/委派选人弹窗；提交中；审批意见；驳回目标节点（choose）；重提流转策略（choose_on_back）。
  const [confirmAction, setConfirmAction] = useState<
    "pass" | "reject" | "back" | "resolve_delegate" | null
  >(null);
  const [userAction, setUserAction] = useState<ProcessTaskCandidateAction | null>(null);
  const [addSignType, setAddSignType] = useState<ProcessAddSignType>("before");
  const [submitting, setSubmitting] = useState(false);
  const [remark, setRemark] = useState("");
  const [targetNodeId, setTargetNodeId] = useState("");
  const [returnStrategy, setReturnStrategy] = useState<"normal" | "direct_return">("normal");
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [prevKey, setPrevKey] = useState(`${instanceId}|${taskId ?? ""}`);
  const depKey = `${instanceId}|${taskId ?? ""}`;
  if (prevKey !== depKey) {
    setPrevKey(depKey);
    setDetail(null);
    setLoading(true);
    setChoose({});
  }

  useEffect(() => {
    let cancelled = false;
    getProcessInstanceInfo(instanceId, taskId)
      .then((data) => {
        if (cancelled) return;
        setDetail(data);
        setValues(seedProcessFormValues(data.taskForm));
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

  const showForm = hasProcessForm(detail?.taskForm);
  const hasVisibleForm = useHasVisibleProcessForm(detail?.taskForm, values, {
    readOnly: false,
    linkage: true,
  });

  // 可用审批按钮（后端 buttonActions 控制）；未知动作不渲染。
  const actions = (detail?.buttonActions ?? []).filter(
    (a) => PROCESS_BUTTON_ACTIONS[a] != null,
  );
  // 按钮文案：优先 actionLabels 覆盖，缺省取 PROCESS_BUTTON_ACTIONS。
  const labelOf = (a: ProcessButtonActionKey) =>
    actionLabels?.[a] ?? PROCESS_BUTTON_ACTIONS[a].label;
  // 驳回方式：choose 时需用户从 availableBackTargets 选目标节点；prev/specific 直接驳回。
  const backConfig = detail?.backConfig;
  const backTargets = backConfig?.availableBackTargets ?? [];
  const backBlockedReason = backConfig?.backBlockedReason?.trim() || null;
  const pendingDirectReturn = detail?.pendingDirectReturn ?? null;
  const directReturnName =
    pendingDirectReturn?.returnToNodeName || pendingDirectReturn?.returnToNodeId || "";
  const isChooseReturnStrategy = backConfig?.backReturnStrategy === "choose_on_back";
  const isDelegatedPending = detail?.delegationState === "PENDING";
  const isDelegatedResolved = detail?.delegationState === "RESOLVED";
  const delegatorName = detail?.ownerName || detail?.owner || "原办理人";
  const isBeforeAddSign = detail?.addSignType === "before";
  const isAfterAddSign = detail?.addSignType === "after";
  const isTempAddSign = isBeforeAddSign || isAfterAddSign;
  const addSignFromName = detail?.addSignFromUserName || detail?.addSignFromUserId || "原办理人";
  const addSignPendingCount = detail?.addSignPendingCount ?? 0;
  // 前加签与后加签非链尾人通过时不强拦必填（已填值仍随 globalFormData 提交保存）。
  const skipPassFormValidate =
    isBeforeAddSign || (isAfterAddSign && addSignPendingCount > 0);
  const allowedAddSignTypes: ProcessAddSignType[] =
    detail?.allowedAddSignTypes && detail.allowedAddSignTypes.length > 0
      ? detail.allowedAddSignTypes
      : ["before", "after"];

  const hasChooseCandidates =
    pendingDirectReturn?.gatewayGuardEnabled === true &&
    selectableChooseInfos(detail?.nextUserTaskInfos).length > 0;

  // 点按钮 -> 通过/提交前前置校验表单与候选人（避免先填意见后报错白填、弹窗遮挡字段）；
  // resolve_delegate 与临时加签非完成态通过仅保存已填表单值，不强拦未填必填项。
  function openConfirm(action: "pass" | "reject" | "back" | "resolve_delegate") {
    if (action === "back" && backBlockedReason) return;
    if (action === "pass") {
      if (showForm && !skipPassFormValidate) {
        const errs = rendererRef.current?.validate() ?? {};
        setErrors(errs);
        if (Object.keys(errs).length > 0) {
          rendererRef.current?.scrollToFirstError(errs);
          toast.error("请完善表单必填项");
          return;
        }
      }
      if (pendingDirectReturn == null) {
        const missing = missingChooseNodes(detail?.nextUserTaskInfos, choose);
        if (missing.length > 0) {
          toast.error(`请为以下节点选择处理人：${missing.join("、")}`);
          return;
        }
      }
    }
    setRemark("");
    setTargetNodeId("");
    setReturnStrategy("normal");
    setConfirmAction(action);
  }

  // 确认提交：pass（完成态）校验表单必填带 globalFormData；resolve_delegate / 临时加签非完成态仅带已填值不拦必填；
  // reject 只带 remark；back 在 choose 时必带 targetNodeId、choose_on_back 时必带 returnStrategy。
  async function submit() {
    if (confirmAction == null || submitting || taskId == null) return;
    let globalFormData: Record<string, unknown> | undefined;
    if (confirmAction === "pass" && showForm) {
      if (!skipPassFormValidate) {
        const errs = rendererRef.current?.validate() ?? {};
        setErrors(errs);
        if (Object.keys(errs).length > 0) {
          setConfirmAction(null);
          rendererRef.current?.scrollToFirstError(errs);
          toast.error("请完善表单必填项");
          return;
        }
      }
      globalFormData = rendererRef.current?.collectAllData() ?? {};
    } else if (confirmAction === "resolve_delegate" && showForm) {
      globalFormData = rendererRef.current?.collectAllData() ?? {};
    }
    if (
      confirmAction === "back" &&
      backConfig?.backType === "choose" &&
      !targetNodeId
    ) {
      toast.error("请选择驳回的目标节点");
      return;
    }
    // 通过时校验 prev_choose 候选人已选；命中直返栈时跳过前置强拦（未触发网关降级直返无需选人，真降级由后端提示补选）。
    if (confirmAction === "pass" && pendingDirectReturn == null) {
      const missing = missingChooseNodes(detail?.nextUserTaskInfos, choose);
      if (missing.length > 0) {
        setConfirmAction(null);
        toast.error(`请为以下节点选择处理人：${missing.join("、")}`);
        return;
      }
    }
    setSubmitting(true);
    const trimmedRemark = remark.trim() || undefined;
    const actionLabel = labelOf(confirmAction);
    try {
      if (confirmAction === "pass") {
        const nodeCandidateUsersChoose = compactChooseMap(choose);
        await passProcessTask({
          taskId,
          remark: trimmedRemark,
          ...(globalFormData ? { globalFormData } : {}),
          ...(nodeCandidateUsersChoose ? { nodeCandidateUsersChoose } : {}),
        });
      } else if (confirmAction === "resolve_delegate") {
        await resolveDelegateTask({
          taskId,
          remark: trimmedRemark,
          ...(globalFormData ? { globalFormData } : {}),
        });
      } else if (confirmAction === "reject") {
        await rejectProcessTask({ taskId, remark: trimmedRemark });
      } else {
        await backProcessTask({
          taskId,
          remark: trimmedRemark,
          ...(backConfig?.backType === "choose" ? { targetNodeId } : {}),
          ...(isChooseReturnStrategy ? { returnStrategy } : {}),
        });
      }
      toast.success(confirmAction === "resolve_delegate" ? "已回复委派" : `已${actionLabel}`);
      setConfirmAction(null);
      onDone();
    } catch (err) {
      notifyApiError(err, `${actionLabel}失败`);
    } finally {
      setSubmitting(false);
    }
  }

  const confirmMeta =
    confirmAction != null ? PROCESS_BUTTON_ACTIONS[confirmAction] : null;
  const confirmLabel = confirmAction != null ? labelOf(confirmAction) : null;
  const st =
    PROCESS_INSTANCE_STATUS[detail?.processStatus ?? ""] ??
    PROCESS_INSTANCE_STATUS_FALLBACK;
  const subtitle = `${detail?.processDefinitionName ?? ""}${
    detail?.processDefinitionVersion ? ` · v${detail.processDefinitionVersion}` : ""
  }`;

  const directReturnBanner = pendingDirectReturn ? (
    <div className="flex items-start gap-2.5 rounded-xl border border-info/35 bg-info/10 px-4 py-3 text-xs text-foreground">
      <CornerUpLeft className="mt-0.5 size-4 shrink-0 text-info" />
      <p className="leading-relaxed">
        本任务由「<span className="font-medium">{directReturnName}</span>
        」驳回，提交后将直接返回「<span className="font-medium">{directReturnName}</span>」
        {pendingDirectReturn.gatewayGuardEnabled
          ? "；若修改了分支条件字段，将自动按原流程重新审批。"
          : "处理。"}
      </p>
    </div>
  ) : null;

  const delegationBanner = isDelegatedPending ? (
    <div className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs text-foreground">
      <Reply className="mt-0.5 size-4 shrink-0 text-warning" />
      <p className="leading-relaxed">
        本任务由「<span className="font-medium">{delegatorName}</span>
        」委派给你协助处理。你可补充表单或直接填写意见，点击「{labelOf("resolve_delegate")}」将归还对方最终审批（未填必填项不阻断回复）。
      </p>
    </div>
  ) : isDelegatedResolved ? (
    <div className="flex items-start gap-2.5 rounded-xl border border-info/35 bg-info/10 px-4 py-3 text-xs text-foreground">
      <UserCheck className="mt-0.5 size-4 shrink-0 text-info" />
      <p className="leading-relaxed">
        本任务的委派已由受托人回复归还，请核对表单与审批轨迹后继续最终审批。
      </p>
    </div>
  ) : null;

  const addSignBanner = isTempAddSign ? (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs text-foreground",
        isBeforeAddSign
          ? "border-warning/35 bg-warning/10"
          : "border-info/35 bg-info/10",
      )}
    >
      <Users
        className={cn(
          "mt-0.5 size-4 shrink-0",
          isBeforeAddSign ? "text-warning" : "text-info",
        )}
      />
      <p className="leading-relaxed">
        本任务由「<span className="font-medium">{addSignFromName}</span>」发起
        <span className="font-medium">{isBeforeAddSign ? "前加签" : "后加签"}</span>。
        {isBeforeAddSign
          ? addSignPendingCount > 0
            ? `通过后将依次流向后续 ${addSignPendingCount} 位加签人（未填必填项不阻断通过）。`
            : `通过后将返回「${addSignFromName}」继续审批（未填必填项不阻断通过）。`
          : addSignPendingCount > 0
            ? `通过后将依次流向后续 ${addSignPendingCount} 位加签人（未填必填项不阻断通过）。`
            : "你为本加签链最后一位审批人，通过后流程将推进至下一节点。"}
      </p>
    </div>
  ) : null;

  function actionButtonClass(
    action: ProcessButtonActionKey,
    full?: boolean,
  ) {
    return cn(
      "inline-flex items-center justify-center rounded-xl text-xs font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
      full && "w-full",
      action === "pass" || action === "resolve_delegate"
        ? "h-10 bg-brand px-5 text-sm text-background shadow-2xs hover:opacity-90"
        : action === "reject"
          ? "h-9 border border-destructive/30 bg-destructive/6 px-4 text-destructive hover:bg-destructive/12"
          : "h-9 border border-border/75 bg-background px-4 text-foreground hover:border-brand/45",
    );
  }

  function renderSecondaryAction(
    action: "add_sign" | "copy" | "transfer" | "delegate" | "reject" | "back",
    full?: boolean,
    extraClassName?: string,
  ) {
    const isBlockedBack = action === "back" && backBlockedReason != null;
    const cls = cn(actionButtonClass(action, full), extraClassName);
    if (isBlockedBack) {
      return (
        <Tooltip key={action}>
          <TooltipTrigger asChild>
            <span
              tabIndex={0}
              className={cn("inline-flex cursor-not-allowed", full && "w-full", extraClassName)}
            >
              <button type="button" disabled className={actionButtonClass(action, full)}>
                {labelOf("back")}
              </button>
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            {backBlockedReason}
          </TooltipContent>
        </Tooltip>
      );
    }
    return (
      <button
        key={action}
        type="button"
        onClick={() => {
          if (action === "add_sign") {
            setAddSignType(allowedAddSignTypes[0] ?? "before");
            setUserAction("add_sign");
          } else if (action === "transfer" || action === "delegate" || action === "copy") {
            setUserAction(action);
          } else {
            openConfirm(action);
          }
        }}
        className={cls}
      >
        {labelOf(action)}
      </button>
    );
  }

  const primaryAction: "pass" | "resolve_delegate" | null = actions.includes("pass")
    ? "pass"
    : actions.includes("resolve_delegate")
      ? "resolve_delegate"
      : null;
  const secondaryActions = (
    ["add_sign", "copy", "transfer", "delegate", "back", "reject"] as const
  ).filter((a) => actions.includes(a));

  function refreshDetailSilently() {
    if (!taskId) return;
    getProcessInstanceInfo(instanceId, taskId)
      .then((latest) => {
        if (!mountedRef.current) return;
        setDetail((prev) =>
          prev ? { ...latest, taskForm: prev.taskForm } : latest,
        );
        const selectableIds = new Set(
          selectableChooseInfos(latest.nextUserTaskInfos)
            .map((i) => i.nodeId)
            .filter((id): id is string => id != null),
        );
        setChoose((prev) => {
          let changed = false;
          const next: Record<string, number[]> = {};
          for (const [nodeId, ids] of Object.entries(prev)) {
            if (selectableIds.has(nodeId)) {
              next[nodeId] = ids;
            } else {
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      })
      .catch(() => {});
  }

  async function handleUserActionConfirm(picked: SelectorUser[], actionRemark?: string) {
    if (!userAction || !taskId) return;
    const actionLabel = labelOf(userAction);
    const targetUserIds = picked.map((u) => u.id);
    try {
      if (userAction === "copy") {
        await copyProcessTask({ taskId, targetUserIds, remark: actionRemark });
        toast.success(`已抄送 ${picked.length} 人`);
        refreshDetailSilently();
        return;
      }
      if (userAction === "add_sign") {
        const globalFormData =
          addSignType === "after" && showForm
            ? (rendererRef.current?.collectAllData() ?? {})
            : undefined;
        await addSignProcessTask({
          taskId,
          addSignType,
          targetUserIds,
          remark: actionRemark,
          ...(globalFormData ? { globalFormData } : {}),
        });
        if (addSignType === "parallel") {
          toast.success(`已并加签 ${picked.length} 人`);
          refreshDetailSilently();
          return;
        }
        toast.success(addSignType === "after" ? "已通过并后加签" : "已前加签");
        onDone();
        return;
      }
      if (userAction === "transfer") {
        await transferProcessTask({
          taskId,
          targetUserId: picked[0].id,
          remark: actionRemark,
        });
        toast.success("已转办");
      } else {
        await delegateProcessTask({
          taskId,
          targetUserId: picked[0].id,
          remark: actionRemark,
        });
        toast.success("已委派");
      }
      onDone();
    } catch (err) {
      notifyApiError(err, `${actionLabel}失败`);
      throw err;
    }
  }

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
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        </div>
      ) : detail == null ? (
        <div className="mx-auto w-full max-w-4xl rounded-2xl border border-border/65 bg-surface px-6 py-16 text-center text-sm text-muted-foreground shadow-sm">
          加载失败，请返回重试。
        </div>
      ) : hasVisibleForm ? (
        <div className="grid grid-cols-1 items-start gap-5 @4xl/work:grid-cols-12">
          {/* 左 8 列：表单单据 */}
          <article className="space-y-6 rounded-2xl border border-border/65 bg-surface p-6 shadow-sm sm:p-7 @4xl/work:col-span-8">
            <header className="border-b border-border/60 pb-5">
              <p className="font-mono text-xs tracking-wider text-muted-foreground">
                <span className="mr-0.5 text-foreground/70">№</span>
                {detail.code || "—"}
              </p>
              <h1 className="mt-1.5 font-brand text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                {detail.title || "未命名流程"}
              </h1>
            </header>

            {directReturnBanner}
            {delegationBanner}
            {addSignBanner}

            {showForm && detail.taskForm && (
              <ProcessFormFields
                form={detail.taskForm}
                values={values}
                errors={errors}
                onChange={(id, v) => {
                  setValues((s) => ({ ...s, [id]: v }));
                }}
                onErrorsChange={setErrors}
                rendererRef={rendererRef}
              />
            )}
          </article>

          {/* 右 4 列：粘性工单信息 + 签批决策台 */}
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
                {isDelegatedPending && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">原委派人</dt>
                    <dd className="truncate font-medium text-foreground">
                      {delegatorName}
                    </dd>
                  </div>
                )}
                {isTempAddSign && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">
                      {isBeforeAddSign ? "前加签发起人" : "后加签发起人"}
                    </dt>
                    <dd className="truncate font-medium text-foreground">
                      {addSignFromName}
                    </dd>
                  </div>
                )}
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

            <section className="space-y-4 rounded-2xl border border-border/65 bg-surface p-5 shadow-sm">
              <h2 className="text-xs font-medium text-muted-foreground">签批决策</h2>

              <NextTaskCandidatePicker
                columns={1}
                className="mt-0"
                infos={detail.nextUserTaskInfos}
                value={choose}
                disabled={submitting}
                onChange={(nodeId, ids) => setChoose((s) => ({ ...s, [nodeId]: ids }))}
              />

              {hasChooseCandidates && (
                <p className="text-xs text-muted-foreground">
                  直返时无需选人；若本次修改触发条件变更重走流程，将按此处所选人员流转。
                </p>
              )}

              {actions.length > 0 && (
                <TooltipProvider>
                  <div className="space-y-2 pt-1">
                    {primaryAction && (
                      <button
                        type="button"
                        onClick={() => openConfirm(primaryAction)}
                        className={actionButtonClass(primaryAction, true)}
                      >
                        {labelOf(primaryAction)}
                      </button>
                    )}
                    {secondaryActions.length > 0 && (
                      <div
                        className={cn(
                          "grid gap-2",
                          secondaryActions.length > 1 ? "grid-cols-2" : "grid-cols-1",
                        )}
                      >
                        {secondaryActions.map((a, idx) =>
                          renderSecondaryAction(
                            a,
                            true,
                            secondaryActions.length > 1 &&
                              secondaryActions.length % 2 === 1 &&
                              idx === secondaryActions.length - 1
                              ? "col-span-2"
                              : undefined,
                          ),
                        )}
                      </div>
                    )}
                    {actions.includes("back") && backBlockedReason && (
                      <p className="text-xs text-muted-foreground">
                        当前不可驳回：{backBlockedReason}
                      </p>
                    )}
                  </div>
                </TooltipProvider>
              )}
            </section>
          </aside>
        </div>
      ) : (
        /* 无可见表单：收束为居中 w-full max-w-4xl 自适应批办卡 */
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

            {directReturnBanner}
            {delegationBanner}
            {addSignBanner}

            <NextTaskCandidatePicker
              columns={2}
              className="mt-0"
              infos={detail.nextUserTaskInfos}
              value={choose}
              disabled={submitting}
              onChange={(nodeId, ids) => setChoose((s) => ({ ...s, [nodeId]: ids }))}
            />

            {hasChooseCandidates && (
              <p className="text-xs text-muted-foreground">
                直返时无需选人；若本次修改触发条件变更重走流程，将按此处所选人员流转。
              </p>
            )}
          </div>

          {actions.length > 0 && (
            <footer className="flex flex-col gap-2 rounded-b-2xl border-t border-border/70 bg-background/35 px-6 py-4 sm:px-7">
              <TooltipProvider>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {secondaryActions.map((a) => renderSecondaryAction(a))}
                  {primaryAction && (
                    <button
                      type="button"
                      onClick={() => openConfirm(primaryAction)}
                      className={actionButtonClass(primaryAction)}
                    >
                      {labelOf(primaryAction)}
                    </button>
                  )}
                </div>
              </TooltipProvider>
              {actions.includes("back") && backBlockedReason && (
                <p className="text-right text-xs text-muted-foreground">
                  当前不可驳回：{backBlockedReason}
                </p>
              )}
            </footer>
          )}
        </article>
      )}

      <AlertDialog
        open={confirmAction != null}
        onOpenChange={(open) => {
          if (!open && !submitting) setConfirmAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认{confirmLabel ?? ""}？</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction === "pass"
                ? isBeforeAddSign
                  ? addSignPendingCount > 0
                    ? `通过后将流向下一位前加签人（剩余 ${addSignPendingCount} 人），不会阻断未填必填项。`
                    : `通过后将返回「${addSignFromName}」继续审批，不会阻断未填必填项。`
                  : isAfterAddSign && addSignPendingCount > 0
                    ? `通过后将流向下一位后加签人（剩余 ${addSignPendingCount} 人），不会阻断未填必填项。`
                    : pendingDirectReturn
                      ? `提交后将直返至「${directReturnName}」${pendingDirectReturn.gatewayGuardEnabled ? "（若分支条件变化将自动重走流程）" : ""}。`
                      : "通过后流程将进入下一节点。"
                : confirmAction === "resolve_delegate"
                  ? `回复后将保存已填表单数据（不校验未填必填项），并将任务归还给「${delegatorName}」最终审批。`
                  : confirmAction === "back"
                    ? `${
                        backConfig?.resolvedBackTarget
                          ? `驳回后流程将回退至「${backConfig.resolvedBackTarget.nodeName || backConfig.resolvedBackTarget.nodeId}」。`
                          : "驳回后流程将回退到目标节点。"
                      }${
                        backConfig?.backReturnStrategy === "direct_return"
                          ? `对方修改重提后将直返当前节点${backConfig.backGatewayGuard ? "（分支条件变更时自动重走流程）" : ""}。`
                          : ""
                      }`
                    : "拒绝后流程将被终止。"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-3 py-2">
            {confirmAction === "back" && backConfig?.backType === "choose" && (
              <div className="grid gap-1.5">
                <label className="text-sm text-muted-foreground">
                  驳回目标节点
                </label>
                <Select
                  value={targetNodeId}
                  onValueChange={setTargetNodeId}
                  disabled={submitting}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择要驳回到的节点" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {backTargets.map((n) => (
                      <SelectItem key={n.nodeId} value={n.nodeId ?? ""}>
                        {n.nodeName ?? n.nodeId}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {confirmAction === "back" && isChooseReturnStrategy && (
              <div className="grid gap-1.5">
                <label className="text-sm text-muted-foreground">
                  对方修改重提后流转方式
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: "normal", label: "按原流程重走" },
                      { value: "direct_return", label: "修改后直返本节点" },
                    ] as const
                  ).map((opt) => {
                    const active = returnStrategy === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={submitting}
                        onClick={() => setReturnStrategy(opt.value)}
                        className={cn(
                          "rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors",
                          active
                            ? "border-brand/50 bg-brand/12 text-foreground"
                            : "bg-background text-muted-foreground hover:bg-accent",
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {returnStrategy === "direct_return" && backConfig?.backGatewayGuard && (
                  <p className="text-xs text-muted-foreground">
                    已开启网关防绕过：若对方修改了分支条件字段，将自动按原流程重走。
                  </p>
                )}
              </div>
            )}
            <div className="grid gap-1.5">
              <label className="text-sm text-muted-foreground">
                {confirmAction === "resolve_delegate" ? "回复意见（可空）" : "审批意见（可空）"}
              </label>
              <Textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder={
                  confirmAction === "resolve_delegate" ? "填写回复意见…" : "填写审批意见…"
                }
                rows={3}
                maxLength={500}
                disabled={submitting}
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>取消</AlertDialogCancel>
            <Button
              variant={confirmMeta?.variant ?? "default"}
              disabled={submitting}
              onClick={submit}
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              确认{confirmLabel ?? ""}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {(() => {
        const dialogMeta = userAction ? USER_ACTION_META[userAction] : USER_ACTION_META.transfer;
        const isAddSign = userAction === "add_sign";
        const scope =
          userAction === "add_sign"
            ? detail?.addSignScope
            : userAction === "copy"
              ? detail?.copyScope
              : userAction === "delegate"
                ? detail?.delegateScope
                : detail?.transferScope;
        return (
          <ScopedUserPickerDialog
            open={userAction != null}
            sessionId={`${userAction ?? ""}|${taskId ?? ""}`}
            mode={userAction === "copy" || isAddSign ? "multiple" : "single"}
            ordered={isAddSign && addSignType !== "parallel"}
            title={dialogMeta.title}
            description={
              isAddSign
                ? ADD_SIGN_MODE_META[addSignType].desc
                : USER_ACTION_META[userAction ?? "transfer"].description
            }
            icon={dialogMeta.icon}
            scope={scope}
            currentUserId={user?.userId}
            loadCandidates={
              taskId && userAction
                ? () => getTaskActionCandidates(taskId, userAction)
                : undefined
            }
            topSlot={
              isAddSign ? (
                <div className="space-y-1.5">
                  <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${allowedAddSignTypes.length}, minmax(0, 1fr))` }}>
                    {allowedAddSignTypes.map((t) => {
                      const active = addSignType === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setAddSignType(t)}
                          className={cn(
                            "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                            active
                              ? "border-brand bg-brand/12 text-brand"
                              : "border-border bg-background text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {ADD_SIGN_MODE_META[t].label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : undefined
            }
            withRemark
            remarkLabel={dialogMeta.remarkLabel}
            remarkPlaceholder={dialogMeta.remarkPlaceholder}
            confirmText={dialogMeta.confirmText}
            onOpenChange={(open) => {
              if (!open) setUserAction(null);
            }}
            onConfirm={handleUserActionConfirm}
          />
        );
      })()}
    </Container>
  );
}

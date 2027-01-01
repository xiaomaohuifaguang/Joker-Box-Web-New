"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { notifyApiError } from "@/lib/api";
import {
  getProcessInstanceInfo,
  saveProcessDraft,
  startProcessInstance,
} from "@/lib/api/process";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Container } from "@/components/Container";
import { ProcessFlowButtons } from "@/components/process-flow/ProcessFlowButtons";
import type { DynamicFormRendererHandle } from "@/app/console/form/dynamicForm-manager/_components/DynamicFormRenderer";
import {
  hasProcessForm,
  seedProcessFormValues,
  useHasVisibleProcessForm,
  ProcessFormFields,
} from "./ProcessForm";
import {
  NextTaskCandidatePicker,
  compactChooseMap,
  missingChooseNodes,
} from "./NextTaskCandidatePicker";
import { StartCopySection } from "./StartCopySection";
import type {
  NextUserTaskInfo,
  SelectorUser,
  TaskAssigneeScope,
  TaskFormVO,
} from "@/types";

// 编辑草稿视图（方案 B1 · 自适应居中收束）：
// 外层固定 @container/work max-w-6xl；有可见表单时 @4xl/work 走 8/4 双栏，窄容器自动缩单栏；无表单或全隐藏时收束为居中 w-full max-w-4xl 草稿卡。
// 按 id 回填标题与表单，改后存草稿/发起（body 带 id 提交既有草稿）。
export function EditView({
  instanceId,
  onBack,
  onDone,
}: {
  instanceId: number;
  onBack: () => void;
  onDone: (kind: "start" | "draft") => void;
}) {
  const [definitionId, setDefinitionId] = useState<number | null>(null);
  const [metaName, setMetaName] = useState("");
  const [metaVersion, setMetaVersion] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<"start" | "draft" | null>(null);
  const [form, setForm] = useState<TaskFormVO | undefined>(undefined);
  const [nextInfos, setNextInfos] = useState<NextUserTaskInfo[] | undefined>(undefined);
  const [allowCopy, setAllowCopy] = useState(false);
  const [copyScope, setCopyScope] = useState<TaskAssigneeScope | (string & {}) | undefined>(
    undefined,
  );
  const [ccUsers, setCcUsers] = useState<SelectorUser[]>([]);
  const [ccRemark, setCcRemark] = useState("");
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  // 下一用户任务候选人选择（prev_choose）：nodeId -> 选中人员 id 集合。
  const [choose, setChoose] = useState<Record<string, number[]>>({});
  const rendererRef = useRef<DynamicFormRendererHandle>(null);

  const showForm = hasProcessForm(form);
  const hasVisibleForm = useHasVisibleProcessForm(form, values, {
    readOnly: false,
    linkage: true,
  });

  const [prevId, setPrevId] = useState(instanceId);
  if (prevId !== instanceId) {
    setPrevId(instanceId);
    setLoading(true);
    setChoose({});
    setAllowCopy(false);
    setCopyScope(undefined);
    setCcUsers([]);
    setCcRemark("");
  }

  useEffect(() => {
    let cancelled = false;
    getProcessInstanceInfo(instanceId)
      .then((data) => {
        if (cancelled) return;
        setDefinitionId(data.processDefinitionId ?? null);
        setMetaName(data.processDefinitionName ?? "");
        setMetaVersion(data.processDefinitionVersion ?? "");
        setTitle(data.title ?? "");
        setForm(data.taskForm);
        setNextInfos(data.nextUserTaskInfos);
        setAllowCopy(data.allowCopy === true);
        setCopyScope(data.copyScope);
        setValues(seedProcessFormValues(data.taskForm));
      })
      .catch(() => {
        if (cancelled) return;
        setDefinitionId(null);
        toast.error("加载草稿失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [instanceId]);

  async function submit(kind: "start" | "draft") {
    if (definitionId == null || submitting) return;
    if (showForm && kind === "start") {
      const errs = rendererRef.current?.validate() ?? {};
      setErrors(errs);
      if (Object.keys(errs).length > 0) {
        rendererRef.current?.scrollToFirstError(errs);
        toast.error("请完善表单必填项");
        return;
      }
    }
    // 发起时校验 prev_choose 候选人已选；存草稿不校验。
    if (kind === "start") {
      const missing = missingChooseNodes(nextInfos, choose);
      if (missing.length > 0) {
        toast.error(`请为以下节点选择处理人：${missing.join("、")}`);
        return;
      }
    }
    const globalFormData = showForm
      ? (rendererRef.current?.collectAllData() ?? {})
      : undefined;
    setSubmitting(kind);
    try {
      const base = {
        id: instanceId,
        processDefinitionId: definitionId,
        title: title.trim() || undefined,
        ...(globalFormData ? { globalFormData } : {}),
      };
      if (kind === "start") {
        const nodeCandidateUsersChoose = compactChooseMap(choose);
        await startProcessInstance({
          ...base,
          ...(nodeCandidateUsersChoose ? { nodeCandidateUsersChoose } : {}),
          ...(ccUsers.length > 0
            ? {
                ccUserIds: ccUsers.map((u) => u.id),
                ...(ccRemark.trim() ? { ccRemark: ccRemark.trim() } : {}),
              }
            : {}),
        });
      } else {
        await saveProcessDraft(base);
      }
      toast.success(kind === "start" ? "已发起" : "已存草稿");
      onDone(kind);
    } catch (err) {
      notifyApiError(err, kind === "start" ? "发起失败" : "保存失败");
    } finally {
      setSubmitting(null);
    }
  }

  const titleInput = (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-foreground">流程标题</label>
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="可留空，由系统自动生成"
        maxLength={100}
        className="h-10 rounded-xl bg-background/60"
      />
    </div>
  );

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
            <Skeleton className="h-9 w-64 max-w-full" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
            </div>
          </div>
          <div className="space-y-4 @4xl/work:col-span-4">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        </div>
      ) : hasVisibleForm ? (
        <div className="grid grid-cols-1 items-start gap-5 @4xl/work:grid-cols-12">
          {/* 左 8 列：编辑草稿表单 */}
          <article className="space-y-6 rounded-2xl border border-border/65 bg-surface p-6 shadow-sm sm:p-7 @4xl/work:col-span-8">
            <header className="border-b border-border/60 pb-5">
              <p className="font-mono text-xs text-muted-foreground">
                草稿编辑{metaVersion ? ` · v${metaVersion}` : ""}
              </p>
              <h1 className="mt-1 font-brand text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                {metaName || "编辑草稿"}
              </h1>
            </header>

            {titleInput}

            {showForm && form && (
              <ProcessFormFields
                form={form}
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

          {/* 右 4 列：流程信息 + 操作 */}
          <aside className="space-y-4 @4xl/work:sticky @4xl/work:top-[calc(var(--front-chrome-h,4rem)+1rem)] @4xl/work:col-span-4 @4xl/work:self-start">
            <section className="rounded-2xl border border-border/65 bg-surface p-5 shadow-xs">
              <span className="text-xs font-medium text-muted-foreground">流程信息</span>
              <dl className="mt-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">流程名称</dt>
                  <dd className="truncate font-medium text-foreground">{metaName || "-"}</dd>
                </div>
                {metaVersion && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">版本</dt>
                    <dd className="font-mono text-foreground">v{metaVersion}</dd>
                  </div>
                )}
              </dl>
              <ProcessFlowButtons
                fullWidth
                className="mt-4"
                definitionId={definitionId ?? undefined}
                version={metaVersion || undefined}
              />
            </section>

            <section className="space-y-4 rounded-2xl border border-border/65 bg-surface p-5 shadow-sm">
              <h2 className="text-xs font-medium text-muted-foreground">草稿操作</h2>
              <NextTaskCandidatePicker
                columns={1}
                className="mt-0"
                infos={nextInfos}
                value={choose}
                disabled={submitting != null}
                onChange={(nodeId, ids) => setChoose((s) => ({ ...s, [nodeId]: ids }))}
              />
              <StartCopySection
                allowCopy={allowCopy}
                copyScope={copyScope}
                definitionId={definitionId ?? undefined}
                version={metaVersion || undefined}
                users={ccUsers}
                remark={ccRemark}
                disabled={submitting != null}
                onUsersChange={setCcUsers}
                onRemarkChange={setCcRemark}
              />
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={submitting != null}
                  onClick={() => submit("start")}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-medium text-background shadow-2xs transition-opacity hover:opacity-90 disabled:opacity-60 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {submitting === "start" && <Loader2 className="size-4 animate-spin" />}
                  发起
                </button>
                <button
                  type="button"
                  disabled={submitting != null}
                  onClick={() => submit("draft")}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-border/75 bg-background text-xs font-medium text-foreground transition-colors hover:border-brand/45 disabled:opacity-60 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {submitting === "draft" && <Loader2 className="size-3.5 animate-spin" />}
                  存草稿
                </button>
              </div>
            </section>
          </aside>
        </div>
      ) : (
        /* 无可见表单：居中 w-full max-w-4xl 自适应草稿卡 */
        <article className="mx-auto w-full max-w-4xl rounded-2xl border border-border/65 bg-surface shadow-sm">
          <header className="flex flex-wrap items-start justify-between gap-4 rounded-t-2xl border-b border-border/65 bg-background/40 px-6 py-6 sm:px-7">
            <div className="min-w-0">
              <p className="font-mono text-xs text-muted-foreground">
                草稿编辑{metaVersion ? ` · v${metaVersion}` : ""}
              </p>
              <h1 className="mt-1 font-brand text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                {metaName || "编辑草稿"}
              </h1>
            </div>
            <ProcessFlowButtons
              definitionId={definitionId ?? undefined}
              version={metaVersion || undefined}
            />
          </header>

          <div className="space-y-5 p-6 sm:p-7">
            {titleInput}

            <NextTaskCandidatePicker
              columns={2}
              className="mt-0"
              infos={nextInfos}
              value={choose}
              disabled={submitting != null}
              onChange={(nodeId, ids) => setChoose((s) => ({ ...s, [nodeId]: ids }))}
            />

            <StartCopySection
              allowCopy={allowCopy}
              copyScope={copyScope}
              definitionId={definitionId ?? undefined}
              version={metaVersion || undefined}
              users={ccUsers}
              remark={ccRemark}
              disabled={submitting != null}
              onUsersChange={setCcUsers}
              onRemarkChange={setCcRemark}
            />
          </div>

          <footer className="flex flex-wrap items-center justify-end gap-2 rounded-b-2xl border-t border-border/70 bg-background/35 px-6 py-4 sm:px-7">
            <button
              type="button"
              disabled={submitting != null}
              onClick={() => submit("draft")}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-border/75 bg-surface px-4 text-xs font-medium text-foreground transition-colors hover:border-brand/45 disabled:opacity-60 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {submitting === "draft" && <Loader2 className="size-3.5 animate-spin" />}
              存草稿
            </button>
            <button
              type="button"
              disabled={submitting != null}
              onClick={() => submit("start")}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-medium text-background shadow-2xs transition-opacity hover:opacity-90 disabled:opacity-60 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {submitting === "start" && <Loader2 className="size-4 animate-spin" />}
              发起
            </button>
          </footer>
        </article>
      )}
    </Container>
  );
}

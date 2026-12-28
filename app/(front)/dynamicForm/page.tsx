"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { RequirePermission } from "@/components/RequirePermission";
import { ErrorState } from "@/components/ErrorState";
import { Container } from "@/components/Container";
import { Button } from "@/components/ui/button";
import { useDynamicFormFieldTypes } from "@/hooks/useDynamicFormFieldTypes";
import { useDynamicFormFill } from "@/hooks/useDynamicFormFill";
import { useOrgTreeIndex } from "@/lib/org-tree";
import {
  DynamicFormRenderer,
  type DynamicFormRendererHandle,
} from "@/app/console/form/dynamicForm-manager/_components/DynamicFormRenderer";
import {
  rulesUseOrgTree,
  type LinkageEvalContext,
} from "@/app/console/form/dynamicForm-manager/_components/linkage";
import { FormFillSkeleton } from "./_components/FormFillSkeleton";
import { computeFormProgress } from "./_components/formProgress";
import { FormSubmittedCard } from "./_components/FormSubmittedCard";

// 前台动态表单填写页（方案 A · 雅致表单纸）：/dynamicForm?formId=&version=。由 FRONT ROUTE（LOGIN）权限守卫。
// 渲染引擎复用设计器的 DynamicFormRenderer；提交走 /dynamicForm/submit。
export default function DynamicFormPage() {
  return (
    <RequirePermission>
      <Suspense fallback={<FormFillSkeleton />}>
        <DynamicFormFill />
      </Suspense>
    </RequirePermission>
  );
}

function DynamicFormFill() {
  const params = useSearchParams();
  const formId = params.get("formId");
  const version = params.get("version");
  const {
    status,
    form,
    loadError,
    values,
    errors,
    setErrors,
    submittedAt,
    setValue,
    submit,
    reset,
    refill,
  } = useDynamicFormFill(formId, version);
  const rendererRef = useRef<DynamicFormRendererHandle>(null);

  // 动态同步浏览器页签标题为表单名称。
  const formName = form?.name?.trim();
  useEffect(() => {
    if (!formName) return;
    const expected = `${formName} - Joker Box`;
    const sync = () => {
      if (document.title !== expected) document.title = expected;
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => {
      observer.disconnect();
      document.title = "Joker Box";
    };
  }, [formName]);

  const allFields = useMemo(
    () =>
      form
        ? [...(form.fields ?? []), ...(form.groups ?? []).flatMap((g) => g.fields)]
        : [],
    [form],
  );
  const linkageRules = useMemo(() => form?.linkageRules ?? [], [form]);
  const fieldMap = useMemo(
    () => new Map(allFields.map((f) => [f.fieldId, f])),
    [allFields],
  );

  // 与 DynamicFormRenderer 共用模块级缓存，保证进度统计准确且不重复发请求。
  const needOrgTree = useMemo(
    () => rulesUseOrgTree(linkageRules),
    [linkageRules],
  );
  const { index: orgIndex } = useOrgTreeIndex(needOrgTree);
  const needFieldTypes = useMemo(
    () => linkageRules.some((r) => r.enable) && allFields.some((f) => f.type === "CUSTOM"),
    [linkageRules, allFields],
  );
  const { descriptors } = useDynamicFormFieldTypes(needFieldTypes);
  const evalCtx: LinkageEvalContext = useMemo(
    () => ({ fields: fieldMap, orgParentMap: orgIndex.parentMap, descriptors }),
    [fieldMap, orgIndex.parentMap, descriptors],
  );

  const progress = useMemo(
    () =>
      form
        ? computeFormProgress(form, values, errors, evalCtx)
        : {
            totalVisible: 0,
            filledVisible: 0,
            totalRequired: 0,
            filledRequired: 0,
            errorCount: 0,
            percent: 0,
          },
    [form, values, errors, evalCtx],
  );

  if (status === "loading") {
    return <FormFillSkeleton />;
  }
  if (status === "error" || !form) {
    return (
      <ErrorState
        code="404"
        title="表单不可用"
        message={loadError ?? "这张表单不存在或已下线。"}
      />
    );
  }

  // 提交成功：雅致回执卡 + 再填一次（重拉 info）。
  if (status === "submitted") {
    return (
      <FormSubmittedCard
        formName={form.name}
        version={version || form.version}
        submittedAt={submittedAt}
        onRefill={refill}
      />
    );
  }

  const submitting = status === "submitting";
  const remainingRequired = Math.max(
    0,
    progress.totalRequired - progress.filledRequired,
  );
  const displayVersion = version || form.version;

  function handleReset() {
    reset();
    rendererRef.current?.clearEdgeTriggers();
    toast.info("已重置表单");
  }

  return (
    <Container className="flex-1 py-8 md:py-10">
      {/* 不加 overflow-hidden：确保吸底操作坞与内联下拉面板（级联/多选/选人）不被裁剪。 */}
      <article className="mx-auto w-full max-w-4xl rounded-2xl border border-border/65 bg-surface shadow-sm">
        <header className="relative overflow-hidden rounded-t-2xl border-b border-border/65 bg-background/40 px-6 py-7 sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {displayVersion && (
              <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground ring-1 ring-border/70">
                v{displayVersion}
              </span>
            )}
            {progress.totalRequired > 0 && (
              <span className="rounded-full bg-brand/12 px-2.5 py-0.5 text-[11px] font-medium text-foreground ring-1 ring-brand/22 tabular-nums">
                必填 {progress.filledRequired} / {progress.totalRequired}
              </span>
            )}
          </div>

          <h1 className="mt-3 font-brand text-3xl font-normal tracking-tight text-foreground">
            {form.name}
          </h1>
          {form.description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {form.description}
            </p>
          )}

          <div
            className="absolute right-0 bottom-0 left-0 h-0.5 bg-border/50"
            aria-hidden
          >
            <div
              className="h-full bg-brand transition-[width] duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </header>

        <div className="space-y-5 p-6 sm:p-8">
          {progress.errorCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-xs text-destructive">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" aria-hidden />
                <span>
                  有 {progress.errorCount} 项内容未通过校验，请修正后重新提交。
                </span>
              </div>
              <button
                type="button"
                onClick={() => rendererRef.current?.scrollToFirstError(errors)}
                className="font-medium underline underline-offset-4 hover:opacity-80"
              >
                定位首个错误
              </button>
            </div>
          )}

          <DynamicFormRenderer
            ref={rendererRef}
            fields={form.fields ?? []}
            groups={form.groups ?? []}
            linkageRules={linkageRules}
            values={values}
            errors={errors}
            onChange={setValue}
            onErrorsChange={setErrors}
          />
        </div>

        {allFields.length > 0 && (
          <footer className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-border/70 bg-surface/95 px-6 py-3.5 backdrop-blur-md sm:px-8">
            <div className="text-xs text-muted-foreground tabular-nums">
              {progress.errorCount > 0 ? (
                <span className="font-medium text-destructive">
                  待修正 {progress.errorCount} 项错误
                </span>
              ) : progress.totalRequired > 0 ? (
                remainingRequired > 0 ? (
                  <span>还差 {remainingRequired} 项必填</span>
                ) : (
                  <span className="font-medium text-foreground">
                    必填项已全部完成
                  </span>
                )
              ) : (
                <span>
                  已填写 {progress.filledVisible} / {progress.totalVisible} 项
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={submitting}
                onClick={handleReset}
                className="rounded-full text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
                重置
              </Button>
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  void submit(
                    () => rendererRef.current?.validate() ?? {},
                    () => rendererRef.current?.collectData() ?? {},
                    (errs) => rendererRef.current?.scrollToFirstError(errs),
                  )
                }
                className="inline-flex h-9 items-center rounded-full bg-brand px-5 text-sm font-medium text-background shadow-2xs transition-opacity hover:opacity-90 disabled:opacity-60 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {submitting ? "提交中…" : "提交表单"}
              </button>
            </div>
          </footer>
        )}
      </article>
    </Container>
  );
}

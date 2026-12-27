"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { type ApiError, notifyApiError } from "@/lib/api";
import {
  extractDynamicFormFieldErrors,
  getDynamicFormInfo,
  submitDynamicForm,
} from "@/lib/api/dynamicForm";
import type { DynamicForm } from "@/types";

type FillStatus = "loading" | "error" | "filling" | "submitting" | "submitted";

// 前台动态表单填写页数据：按 formId+version 拉 info，管 values/errors/submit/refill。
// 渲染/联动/校验/收集在 DynamicFormRenderer；本 hook 只持状态与提交。
export function useDynamicFormFill(formId: string | null, version: string | null) {
  const [status, setStatus] = useState<FillStatus>("loading");
  const [form, setForm] = useState<DynamicForm | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  // 竞态守卫：重拉/参数变化时旧响应不覆盖新状态。
  const loadSeq = useRef(0);

  // start：同步重置状态（refill 在事件回调里调，合法）。effect 不走这里——见下。
  // version 可省略（后端对已发布表单默认取最新线上版本）。
  const start = useCallback(() => {
    if (!formId) {
      // 递增序号，阻断上一 formId 在途请求回来覆盖错误态。
      loadSeq.current += 1;
      setStatus("error");
      setLoadError("缺少参数 formId");
      setForm(null);
      setSubmittedAt(null);
      return false;
    }
    setStatus("loading");
    setLoadError(null);
    setSubmittedAt(null);
    return true;
  }, [formId]);

  // fetch：异步拉 info（填报态传 resolveDefault=true 解析动态默认值并水合 displayValue）。
  const fetchInfo = useCallback(async () => {
    const seq = ++loadSeq.current;
    try {
      const info = await getDynamicFormInfo(formId as string, version || undefined, true);
      if (seq !== loadSeq.current) return;
      setForm(info);
      setValues({});
      setErrors({});
      setStatus("filling");
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setForm(null);
      setLoadError(e instanceof Error ? e.message : "加载失败");
      setStatus("error");
    }
  }, [formId, version]);

  // effect 里同步 setState 被 react-hooks/set-state-in-effect 禁 -> 整个 start 进微任务。
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      if (start()) void fetchInfo();
    });
    return () => {
      cancelled = true;
    };
  }, [start, fetchInfo]);

  const load = useCallback(() => {
    if (start()) void fetchInfo();
  }, [start, fetchInfo]);

  const setValue = useCallback((fieldId: string, v: unknown) => {
    setValues((prev) => ({ ...prev, [fieldId]: v }));
    setErrors((prev) => {
      if (!(fieldId in prev)) return prev;
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  }, []);

  // validate/collect/scrollToFirstError 由页面从渲染器 handle 传入；
  // 本地校验与后端结构化 fieldErrors 共用同一套字段错误态、聚焦滚动与单条汇总提示。
  const submit = useCallback(
    async (
      validate: () => Record<string, string>,
      collect: () => Record<string, unknown>,
      scrollToFirstError?: (fieldErrors: Record<string, string>) => void,
    ) => {
      if (!formId) return;
      const nextErrors = validate();
      setErrors(nextErrors);
      const count = Object.keys(nextErrors).length;
      if (count > 0) {
        scrollToFirstError?.(nextErrors);
        toast.error(`${count} 个字段校验未通过`);
        return;
      }
      setStatus("submitting");
      try {
        await submitDynamicForm({
          formId,
          version: version || form?.version || undefined,
          data: collect(),
        });
        setSubmittedAt(format(new Date(), "yyyy-MM-dd HH:mm:ss"));
        setStatus("submitted");
      } catch (e) {
        setStatus("filling");
        const fieldErrors = extractDynamicFormFieldErrors(e);
        if (fieldErrors) {
          setErrors(fieldErrors);
          scrollToFirstError?.(fieldErrors);
          toast.error((e as ApiError).message || "表单校验未通过");
          return;
        }
        notifyApiError(e, "提交失败");
      }
    },
    [formId, version, form],
  );

  // 重置当前输入与错误态（不重拉 info）。
  const reset = useCallback(() => {
    setValues({});
    setErrors({});
  }, []);

  // 再填一次：重拉 info 保证一致性（load 内已清 values/errors + 状态回 filling）。
  const refill = useCallback(() => {
    void load();
  }, [load]);

  return {
    status,
    form,
    loadError,
    values,
    errors,
    submittedAt,
    setValue,
    submit,
    reset,
    refill,
  };
}

"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { AlertCircle, ChevronDown, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { useOrgTreeIndex } from "@/lib/org-tree";
import { useDynamicFormFieldTypes } from "@/hooks/useDynamicFormFieldTypes";
import type {
  DynamicFormField,
  DynamicFormFieldGroup,
  DynamicFormLinkageRule,
} from "@/types";
import { FIELD_REGISTRY } from "./fields/registry";
import { getCustomEmptyValue } from "./fields/custom/registry";
import type { CustomFieldScene } from "./fields/custom/types";
import { groupKey } from "./designer-state";
import {
  computeFieldState,
  evalRule,
  findValueRule,
  rulesUseOrgTree,
  type EffectiveFieldState,
  type LinkageEvalContext,
} from "./linkage";
import { validateFieldState } from "./validate";
import { useRemoteOptions, type RemoteStatus } from "./useRemoteOptions";

interface DynamicFormRendererProps {
  fields: DynamicFormField[];
  groups: DynamicFormFieldGroup[];
  linkageRules: DynamicFormLinkageRule[];
  values: Record<string, unknown>;
  errors: Record<string, string>;
  onChange: (fieldId: string, v: unknown) => void;
  disabled?: boolean; // 整表只读（实例详情预览）：强制禁用所有控件。默认 false
  scene?: CustomFieldScene; // 渲染场景（默认 disabled ? "detail" : "fill"）
}

export interface DynamicFormRendererHandle {
  validate: () => Record<string, string>;
  collectData: () => Record<string, unknown>;
  collectAllData: () => Record<string, unknown>;
  clearEdgeTriggers: () => void;
  /** 按表单字段渲染顺序定位第一个出错字段并平滑滚动到视口中央（兼容刚展开的折叠分组） */
  scrollToFirstError: (fieldErrors: Record<string, string>) => void;
}

// 共享填写态渲染器：按 fields/groups/linkageRules 用真实控件按 24 栅格渲染，
// 管联动求值 + 远程选项 + 校验 + 数据收集。受控：值/错误由父持有。
// 设计器预览（FormPreviewDialog）与前台填写页（/dynamicForm）共用。
export const DynamicFormRenderer = forwardRef<
  DynamicFormRendererHandle,
  DynamicFormRendererProps
>(function DynamicFormRenderer(
  { fields, groups, linkageRules, values, errors, onChange, disabled, scene },
  ref,
) {
  const effectiveScene: CustomFieldScene = scene ?? (disabled ? "detail" : "fill");
  const allFields = useMemo(
    () => [...fields, ...groups.flatMap((g) => g.fields)],
    [fields, groups],
  );
  const fieldMap = useMemo(
    () => new Map(allFields.map((f) => [f.fieldId, f])),
    [allFields],
  );
  // 若联动规则含 UNDER_ORG / NOT_UNDER_ORG，按需加载组织树缓存供本地同步求值。
  const needOrgTree = useMemo(() => rulesUseOrgTree(linkageRules), [linkageRules]);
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

  function valueOf(f: DynamicFormField) {
    return f.fieldId in values ? values[f.fieldId] : f.defaultValue;
  }
  // 当前值（含 defaultValue 回退），供联动求值、远程选项依赖替换与自定义组件上下文。
  function currentValues(): Record<string, unknown> {
    const v: Record<string, unknown> = {};
    for (const f of allFields) v[f.fieldId] = valueOf(f);
    return v;
  }
  const vals = currentValues();
  // 远程选项（optionSource.type==="API"）：依赖值变化自动重拉；已去手动兜底。
  const { optionsOf, statusOf } = useRemoteOptions(allFields, vals);
  // 每字段有效状态（每次渲染重算，值变即变）。
  const effState = new Map<string, EffectiveFieldState>(
    allFields.map((f) => {
      const isApi = f.optionSource?.type === "API";
      const status = isApi ? statusOf(f.fieldId) : undefined;
      const fieldWithRemote: DynamicFormField = isApi
        ? { ...f, options: optionsOf(f) ?? [] }
        : f;
      const st = computeFieldState(fieldWithRemote, linkageRules, vals, evalCtx);
      // 数据源异常的 API 字段当禁用：required 置 0、options 空、disabled。
      const st2: EffectiveFieldState =
        status === "error"
          ? { ...st, required: "0", options: [], disabled: true }
          : st;
      return [f.fieldId, st2];
    }),
  );

  const containerRef = useRef<HTMLDivElement>(null);

  // VALUE 规则边沿触发：条件由不满足→满足时赋一次。ref 记上次结果。
  const valueRulePrev = useRef<Map<string, boolean>>(new Map());
  const valueChainCount = useRef(0);
  const valueChainWarned = useRef(false);
  useEffect(() => {
    if (disabled) return;
    const v: Record<string, unknown> = {};
    for (const f of allFields) v[f.fieldId] = valueOf(f);
    const orderedValueRules = linkageRules
      .map((rule, idx) => ({ rule, idx }))
      .filter(({ rule }) => findValueRule(rule))
      .sort((a, b) => (a.rule.sortOrder ?? 0) - (b.rule.sortOrder ?? 0));
    let assigned = false;
    for (const { rule, idx } of orderedValueRules) {
      if (effState.get(rule.targetFieldId)?.disabled) continue;
      const key = rule.id ?? `__idx_${idx}:${rule.targetFieldId}`;
      const hit = evalRule(rule, v, evalCtx);
      const prev = valueRulePrev.current.get(key) ?? false;
      if (hit && !prev && valueChainCount.current < 10) {
        onChange(rule.targetFieldId, rule.actionValue);
        assigned = true;
      }
      valueRulePrev.current.set(key, hit);
    }
    if (assigned) {
      valueChainCount.current += 1;
      if (valueChainCount.current >= 10 && !valueChainWarned.current) {
        valueChainWarned.current = true;
        toast.error("联动规则存在循环赋值，已停止");
      }
    } else {
      valueChainCount.current = 0;
      valueChainWarned.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, evalCtx, linkageRules, disabled]);

  useImperativeHandle(ref, () => ({
    // 逐字段校验：隐/禁跳过（数据源异常已并入 disabled）。返回 fieldId->错误（空=通过）。
    validate() {
      const nextErrors: Record<string, string> = {};
      for (const f of allFields) {
        const st = effState.get(f.fieldId);
        if (!st || !st.visible || st.disabled) continue;
        const msg = validateFieldState(f, st, valueOf(f));
        if (msg) nextErrors[f.fieldId] = msg;
      }
      return nextErrors;
    },
    // 收集提交数据：隐/禁不进，完全空（undefined/null/""）跳过，false/0/空数组保留。
    collectData() {
      const data: Record<string, unknown> = {};
      for (const f of allFields) {
        const st = effState.get(f.fieldId);
        if (!st || !st.visible || st.disabled) continue;
        const v = valueOf(f);
        if (v === undefined || v === null || v === "") continue;
        data[f.fieldId] = v;
      }
      return data;
    },
    // 收集提交数据（保留空键）：隐/禁仍不进，但可见可编辑字段即使为空也带键（CUSTOM 发规范空结构，其余 undefined/null->""）。
    // 供「键存在即更新」的后端（如流程 globalFormData）用：清空字段需显式发键覆盖旧值。
    collectAllData() {
      const data: Record<string, unknown> = {};
      for (const f of allFields) {
        const st = effState.get(f.fieldId);
        if (!st || !st.visible || st.disabled) continue;
        const v = valueOf(f);
        if (f.type === "CUSTOM" && (v === undefined || v === null || v === "")) {
          data[f.fieldId] = getCustomEmptyValue(f);
        } else {
          data[f.fieldId] = v === undefined || v === null ? "" : v;
        }
      }
      return data;
    },
    // 清 VALUE 边沿记录 + 循环熔断计数（reset / 重拉后用，按初始态重新触发）。
    clearEdgeTriggers() {
      valueRulePrev.current.clear();
      valueChainCount.current = 0;
      valueChainWarned.current = false;
    },
    // 按表单字段定义顺序定位首个可见出错字段并平滑滚动（rAF 等待折叠分组展开后再定位）。
    scrollToFirstError(fieldErrors: Record<string, string>) {
      const firstId =
        allFields.find(
          (f) => f.fieldId in fieldErrors && effState.get(f.fieldId)?.visible !== false,
        )?.fieldId ??
        allFields.find((f) => f.fieldId in fieldErrors)?.fieldId ??
        Object.keys(fieldErrors)[0];
      if (!firstId) return;
      const run = () => {
        const root = containerRef.current ?? document;
        const escaped =
          typeof CSS !== "undefined" && typeof CSS.escape === "function"
            ? CSS.escape(firstId)
            : firstId.replace(/"/g, '\\"');
        const el = root.querySelector(`[data-field-id="${escaped}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(run);
      } else {
        run();
      }
    },
  }));

  if (allFields.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">还没有字段</p>;
  }
  return (
    <div ref={containerRef} data-df-renderer="true" className="df-renderer flex flex-col gap-7">
      {fields.length > 0 && (
        <RendererGroup
          fields={fields}
          valueOf={valueOf}
          formData={vals}
          errors={errors}
          onChange={onChange}
          effState={effState}
          statusOf={statusOf}
          forceDisabled={disabled}
          scene={effectiveScene}
        />
      )}
      {groups.map((g) => (
        <RendererGroup
          key={groupKey(g)}
          title={g.name}
          collapsed={g.collapsed === "1"}
          fields={g.fields}
          valueOf={valueOf}
          formData={vals}
          errors={errors}
          onChange={onChange}
          effState={effState}
          statusOf={statusOf}
          forceDisabled={disabled}
          scene={effectiveScene}
        />
      ))}
    </div>
  );
});

function RendererGroup({
  title,
  collapsed: initCollapsed,
  fields,
  valueOf,
  formData,
  errors,
  onChange,
  effState,
  statusOf,
  forceDisabled,
  scene,
}: {
  title?: string;
  collapsed?: boolean;
  fields: DynamicFormField[];
  valueOf: (f: DynamicFormField) => unknown;
  formData: Record<string, unknown>;
  errors: Record<string, string>;
  onChange: (fieldId: string, v: unknown) => void;
  effState: Map<string, EffectiveFieldState>;
  statusOf: (fieldId: string) => RemoteStatus;
  forceDisabled?: boolean;
  scene: CustomFieldScene;
}) {
  const [collapsed, setCollapsed] = useState(!!initCollapsed);
  const visibleFields = fields.filter((f) => effState.get(f.fieldId)?.visible);
  const errorCount = visibleFields.filter((f) => Boolean(errors[f.fieldId])).length;
  const hasError = fields.some((f) => Boolean(errors[f.fieldId]));
  const isOpen = !collapsed || hasError;
  if (visibleFields.length === 0) return null;

  const gridContent = (
    <div className="df-grid">
      {visibleFields.map((f) => {
        const st = effState.get(f.fieldId);
        if (!st) return null;
        const isApi = f.optionSource?.type === "API";
        const status = isApi ? statusOf(f.fieldId) : undefined;
        return (
          <RendererField
            key={f.fieldId}
            field={{
              ...f,
              options: st.options,
              pattern: st.pattern,
              span: st.span,
              required: st.required,
              props: isApi
                ? {
                    ...f.props,
                    __sourceError: status === "error",
                    __sourceLoading: status === "loading",
                  }
                : f.props,
            }}
            value={valueOf(f)}
            formData={formData}
            error={errors[f.fieldId]}
            onChange={(v) => onChange(f.fieldId, v)}
            formDisabled={forceDisabled}
            fieldDisabled={st.disabled}
            sourceError={status === "error"}
            scene={scene}
          />
        );
      })}
    </div>
  );

  if (!title) {
    return gridContent;
  }

  return (
    <section className="space-y-4">
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="flex w-full items-center gap-2.5 border-b border-border/75 pb-2.5 text-left transition-colors hover:border-foreground/30"
      >
        <span className="h-3.5 w-1 shrink-0 rounded-full bg-brand" aria-hidden />
        <span className="text-sm font-semibold tracking-tight text-foreground">
          {title}
        </span>
        {errorCount > 0 && (
          <span className="rounded-full bg-destructive/12 px-2 py-0.5 text-[11px] font-medium text-destructive">
            {errorCount} 项待修正
          </span>
        )}
        <ChevronDown
          className={cn(
            "ml-auto size-4 text-muted-foreground transition-transform",
            !isOpen && "-rotate-90",
          )}
        />
      </button>
      {isOpen && gridContent}
    </section>
  );
}

function RendererField({
  field,
  value,
  formData,
  error,
  onChange,
  formDisabled,
  fieldDisabled,
  sourceError,
  scene,
}: {
  field: DynamicFormField;
  value: unknown;
  formData: Record<string, unknown>;
  error?: string;
  onChange: (v: unknown) => void;
  formDisabled?: boolean;
  fieldDisabled?: boolean;
  sourceError?: boolean;
  scene: CustomFieldScene;
}) {
  const meta = FIELD_REGISTRY[field.type];
  const span = field.span ?? 24;
  const Control = meta?.Control;
  const effectiveDisabled = Boolean(formDisabled || fieldDisabled);
  // 锁图标规则：整表只读态不显示锁图标；仅可编辑态中存在单个只读字段时才显示轻量锁标。
  const showFieldLock = !formDisabled && Boolean(fieldDisabled) && !sourceError;

  return (
    <div
      data-field-id={field.fieldId}
      data-df-invalid={error ? "true" : undefined}
      data-df-readonly={effectiveDisabled ? "true" : undefined}
      data-df-narrow={span <= 6 ? "true" : undefined}
      className="df-field flex min-w-0 flex-col gap-1.5"
      style={{ "--df-span": span } as CSSProperties}
    >
      <Label
        className={cn(
          "flex items-center gap-1 text-xs font-medium",
          error
            ? "text-destructive"
            : effectiveDisabled
              ? "text-muted-foreground"
              : "text-foreground/90",
        )}
      >
        <span>{field.title}</span>
        {field.required === "1" && !effectiveDisabled && (
          <span className="text-destructive" aria-hidden>
            *
          </span>
        )}
        {showFieldLock && (
          <span
            title="只读"
            aria-label="只读"
            className="inline-flex items-center text-muted-foreground/70"
          >
            <Lock className="size-3" aria-hidden />
          </span>
        )}
      </Label>
      <div className="min-w-0">
        {Control ? (
          <Control
            field={field}
            value={value}
            onChange={onChange}
            disabled={effectiveDisabled}
            displayValue={field.displayValue}
            formData={formData}
            scene={scene}
          />
        ) : (
          <p className="text-xs text-muted-foreground">不支持的字段类型：{field.type}</p>
        )}
      </div>
      {error && (
        <p className="flex items-start gap-1 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

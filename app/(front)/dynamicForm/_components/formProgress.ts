import {
  computeFieldState,
  isEmptyValue,
  type LinkageEvalContext,
} from "@/app/console/form/dynamicForm-manager/_components/linkage";
import type { DynamicForm, DynamicFormField } from "@/types";

export interface FormProgress {
  totalVisible: number;
  filledVisible: number;
  totalRequired: number;
  filledRequired: number;
  errorCount: number;
  percent: number;
}

function isFieldFilled(field: DynamicFormField, value: unknown): boolean {
  if (field.type === "DATERANGE") {
    return Array.isArray(value) && Boolean(value[0]) && Boolean(value[1]);
  }
  if (typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  return !isEmptyValue(value);
}

// 基于真实可见且未禁用的字段与当前联动结果计算填报进度。
export function computeFormProgress(
  form: DynamicForm,
  values: Record<string, unknown>,
  errors: Record<string, string>,
  evalCtx: LinkageEvalContext,
): FormProgress {
  const ungrouped = form.fields ?? [];
  const groups = form.groups ?? [];
  const rules = form.linkageRules ?? [];
  const allFields = [...ungrouped, ...groups.flatMap((g) => g.fields)];

  const currentValues: Record<string, unknown> = {};
  for (const f of allFields) {
    currentValues[f.fieldId] = f.fieldId in values ? values[f.fieldId] : f.defaultValue;
  }

  let totalVisible = 0;
  let filledVisible = 0;
  let totalRequired = 0;
  let filledRequired = 0;
  let errorCount = 0;

  for (const f of allFields) {
    const st = computeFieldState(f, rules, currentValues, evalCtx);
    if (!st.visible || st.disabled) continue;

    const filled = isFieldFilled(f, currentValues[f.fieldId]);
    totalVisible += 1;
    if (filled) filledVisible += 1;
    if (st.required === "1") {
      totalRequired += 1;
      if (filled) filledRequired += 1;
    }
    if (f.fieldId in errors) errorCount += 1;
  }

  const percent =
    totalRequired > 0
      ? Math.round((filledRequired / totalRequired) * 100)
      : totalVisible > 0
        ? Math.round((filledVisible / totalVisible) * 100)
        : 0;

  return {
    totalVisible,
    filledVisible,
    totalRequired,
    filledRequired,
    errorCount,
    percent,
  };
}

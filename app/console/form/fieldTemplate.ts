// 字段模板（dynamicFormFieldTemplate）的纯函数助手：fieldTemplate 字段 = JSON.stringify(完整 DynamicFormField)。
// 供模板管理（dynamicFormFieldTemplate）与设计器（dynamicForm-manager）两侧共用。

import { randomId } from "@/lib/utils";
import type {
  DynamicFormField,
  DynamicFormFieldGroupTemplate,
  DynamicFormFieldTemplate,
  DynamicFormLinkageNode,
  DynamicFormLinkageRule,
} from "@/types";
import { FIELD_REGISTRY } from "./dynamicForm-manager/_components/fields/registry";
import { joinFieldPath, splitFieldPath } from "./dynamicForm-manager/_components/linkage";

function isValidFieldObject(v: unknown): v is DynamicFormField {
  if (v == null || typeof v !== "object") return false;
  const f = v as DynamicFormField;
  if (typeof f.type !== "string" || !(f.type in FIELD_REGISTRY)) return false;
  if (f.type === "CUSTOM" && (!f.customType || typeof f.customType !== "string")) return false;
  return true;
}

function stripRuntimeFields(
  f: DynamicFormField,
): Omit<DynamicFormField, "id" | "value" | "displayValue" | "displaySummary"> {
  const { id, value, displayValue, displaySummary, props, ...rest } = f;
  void id;
  void value;
  void displayValue;
  void displaySummary;
  if (!props) return rest;
  const cleanProps: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) {
    if (!k.startsWith("__")) cleanProps[k] = v;
  }
  return Object.keys(cleanProps).length > 0 ? { ...rest, props: cleanProps } : rest;
}

// fieldTemplate JSON -> DynamicFormField；parse 失败 / type 不在 FIELD_REGISTRY -> null。
export function parseFieldTemplate(raw?: string): DynamicFormField | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return isValidFieldObject(v) ? v : null;
  } catch {
    return null;
  }
}

// 模板 -> 可插入设计器画布的字段：剥实例键 id/value/displayValue/displaySummary，重新生成 fieldId，sort 由调用方定。
export function fieldFromTemplate(
  tpl: DynamicFormFieldTemplate,
  sort: number,
): DynamicFormField | null {
  const f = parseFieldTemplate(tpl.fieldTemplate);
  if (!f) return null;
  return { ...stripRuntimeFields(f), fieldId: randomId(), sort };
}

// ---- 字段组合模板（dynamicFormFieldGroupTemplate）：fieldsTemplate/linkageRules 为 JSON 串 ----

// fieldsTemplate JSON -> DynamicFormField[]：逐条剥 id/value/displayValue/displaySummary。保留原始 fieldId。
export function fieldsFromTemplate(raw?: string): DynamicFormField[] | null {
  if (!raw) return null;
  let arr: unknown;
  try {
    arr = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(arr)) return null;
  const out: DynamicFormField[] = [];
  arr.forEach((v, i) => {
    if (isValidFieldObject(v)) {
      out.push({ ...stripRuntimeFields(v), sort: i });
    }
  });
  return out.length ? out : null;
}

// ---- 插入设计器画布：重生成 fieldId + 同步改写联动规则引用 ----

function remapFieldPath(path: string | undefined, idMap: Map<string, string>): string | undefined {
  if (!path) return undefined;
  const { rootFieldId, subKey } = splitFieldPath(path);
  const nextRoot = idMap.get(rootFieldId) ?? rootFieldId;
  return joinFieldPath(nextRoot, subKey);
}

function cloneValue<T>(v: T): T {
  if (v == null || typeof v !== "object") return v;
  if (typeof structuredClone === "function") return structuredClone(v);
  return JSON.parse(JSON.stringify(v)) as T;
}

// 替换 optionSource.params 字符串中的 ${oldFieldId} 占位引用。
function remapOptionSourceParams(
  field: DynamicFormField,
  idMap: Map<string, string>,
): DynamicFormField {
  const params = field.optionSource?.params;
  if (!params) return field;
  let changed = false;
  const nextParams: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (typeof v === "string") {
      const replaced = v.replace(/\$\{([^}]+)\}/g, (match, refId: string) => {
        const mapped = idMap.get(refId);
        if (!mapped) return match;
        changed = true;
        return `\${${mapped}}`;
      });
      nextParams[k] = replaced;
    } else {
      nextParams[k] = v;
    }
  }
  if (!changed) return field;
  return {
    ...field,
    optionSource: {
      ...field.optionSource!,
      params: nextParams,
    },
  };
}

// 深拷贝联动规则并改写所有 fieldId 引用（条件树 triggerFieldId 含 fieldId.subKey / targetFieldId），
// 仅保留目标在新字段集内的规则；剥离节点旧 id/ruleId/parentId，不误改 triggerValue/actionValue。
function remapLinkageRules(
  rules: DynamicFormLinkageRule[],
  idMap: Map<string, string>,
): DynamicFormLinkageRule[] {
  const validIds = new Set(idMap.values());
  const remapNode = (n: DynamicFormLinkageNode): DynamicFormLinkageNode => {
    const { id, ruleId, parentId, ...rest } = n;
    void id;
    void ruleId;
    void parentId;
    return {
      ...rest,
      triggerFieldId: remapFieldPath(n.triggerFieldId, idMap),
      triggerValue: cloneValue(n.triggerValue),
      children: n.children?.map(remapNode),
    };
  };
  return rules
    .map((r) => ({
      ...r,
      id: undefined,
      targetFieldId: idMap.get(r.targetFieldId) ?? r.targetFieldId,
      conditionTree: (r.conditionTree ?? []).map(remapNode),
      actionValue: cloneValue(r.actionValue),
    }))
    .filter((r) => validIds.has(r.targetFieldId));
}

// 组合模板 -> 插入画布的字段 + 改写引用后的规则。字段重生成 fieldId，同步改写规则引用与组内远程数据源占位。
export function groupFromTemplate(
  tpl: Pick<DynamicFormFieldGroupTemplate, "fieldsTemplate" | "linkageRules">,
  sortBase: number,
): { fields: DynamicFormField[]; rules: DynamicFormLinkageRule[] } | null {
  const rawFields = fieldsFromTemplate(tpl.fieldsTemplate);
  if (!rawFields) return null;
  const idMap = new Map<string, string>();
  const remapped = rawFields.map((f, i) => {
    const nid = randomId();
    idMap.set(f.fieldId, nid);
    return { ...f, fieldId: nid, sort: sortBase + i };
  });
  const fields = remapped.map((f) => remapOptionSourceParams(f, idMap));
  const rawRules = rulesFromTemplate(tpl.linkageRules);
  return { fields, rules: remapLinkageRules(rawRules, idMap) };
}

// linkageRules JSON -> DynamicFormLinkageRule[]：逐条剥 id。全失败 / 非数组 -> []。
export function rulesFromTemplate(raw?: string): DynamicFormLinkageRule[] {
  if (!raw) return [];
  let arr: unknown;
  try {
    arr = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(arr)) return [];
  const out: DynamicFormLinkageRule[] = [];
  arr.forEach((v, i) => {
    if (
      v != null &&
      typeof v === "object" &&
      typeof (v as DynamicFormLinkageRule).name === "string" &&
      typeof (v as DynamicFormLinkageRule).targetFieldId === "string" &&
      typeof (v as DynamicFormLinkageRule).actionType === "string"
    ) {
      const { id, ...rest } = v as DynamicFormLinkageRule;
      void id;
      out.push({ ...rest, sortOrder: i });
    }
  });
  return out;
}

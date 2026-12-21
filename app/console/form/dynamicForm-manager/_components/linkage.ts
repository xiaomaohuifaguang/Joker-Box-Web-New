import { isOrgDescendantOrSelf } from "@/lib/org-tree";
import { findFieldDescriptor } from "@/hooks/useDynamicFormFieldTypes";
import type {
  DynamicFormField,
  DynamicFormLinkageNode,
  DynamicFormLinkageRule,
  DynamicFormOption,
  FieldTypeDescriptor,
  FieldValueType,
} from "@/types";

// 联动规则求值引擎（纯函数，无 React 依赖，可独立校验）。
// 条件树任意嵌套：AND/OR 节点的 children 可含 CONDITION 或子 AND/OR（evalNode 递归）。
// 语义：条件满足才执行动作；不满足一律回字段原配置（含字段默认 visible）。SHOW/HIDE 不再反义。
// 支持 CUSTOM 字段子维度路径（fieldId.subKey）及 ORG_ID_LIST / USER_ID_LIST / NUMBER / STRING 精确真值表；
// 原有 19 种基础字段比较语义 100% 保持历史兼容。

type Values = Record<string, unknown>;

export interface LinkageEvalContext {
  fields?: Map<string, DynamicFormField>;
  orgParentMap?: Map<number, number | null>;
  descriptors?: FieldTypeDescriptor[];
}

export function splitFieldPath(path?: string): { rootFieldId: string; subKey: string } {
  if (!path) return { rootFieldId: "", subKey: "" };
  const idx = path.indexOf(".");
  if (idx < 0) return { rootFieldId: path, subKey: "" };
  return { rootFieldId: path.slice(0, idx), subKey: path.slice(idx + 1) };
}

export function joinFieldPath(rootFieldId: string, subKey?: string): string {
  return subKey ? `${rootFieldId}.${subKey}` : rootFieldId;
}

export function isEmptyValue(v: unknown): boolean {
  if (v == null || v === "") return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === "object") {
    const obj = v as Record<string, unknown>;
    // ORG_USER_SELECTOR
    if ("orgIds" in obj || "userIds" in obj) {
      const o = Array.isArray(obj.orgIds) ? obj.orgIds : [];
      const u = Array.isArray(obj.userIds) ? obj.userIds : [];
      return o.length === 0 && u.length === 0;
    }
    // DEMO_PURCHASE_ITEMS
    if ("items" in obj) {
      return !Array.isArray(obj.items) || obj.items.length === 0;
    }
    // DEMO_COMPANY_CARD
    if ("creditCode" in obj || "companyName" in obj) {
      const code = typeof obj.creditCode === "string" ? obj.creditCode.trim() : "";
      const name = typeof obj.companyName === "string" ? obj.companyName.trim() : "";
      return code === "" && name === "";
    }
  }
  return false;
}

function toIdSet(v: unknown): Set<number> {
  const out = new Set<number>();
  if (Array.isArray(v)) {
    for (const item of v) {
      if (typeof item === "number") {
        if (Number.isInteger(item)) out.add(item);
      } else if (typeof item === "string" && item.trim() !== "") {
        const n = Number(item.trim());
        if (Number.isInteger(n)) out.add(n);
      }
    }
  } else if (typeof v === "number" && Number.isInteger(v)) {
    out.add(v);
  } else if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.trim());
    if (Number.isInteger(n)) out.add(n);
  }
  return out;
}

// ORG_ID_LIST / USER_ID_LIST 严格集合比较（定稿 5.3 真值表）。
function evalIdListCondition(
  cond: DynamicFormLinkageNode["triggerCondition"],
  actualRaw: unknown,
  targetRaw: unknown,
  orgParentMap?: Map<number, number | null>,
): boolean {
  const actual = toIdSet(actualRaw);
  const target = toIdSet(targetRaw);
  const actualEmpty = actual.size === 0;
  const targetEmpty = target.size === 0;

  switch (cond) {
    case "EMPTY":
      return actualEmpty;
    case "NOT_EMPTY":
      return !actualEmpty;
    case "EQ": {
      if (actualEmpty && targetEmpty) return true;
      if (actualEmpty || targetEmpty) return false;
      if (actual.size !== target.size) return false;
      for (const a of actual) if (!target.has(a)) return false;
      return true;
    }
    case "NE":
      return !evalIdListCondition("EQ", actualRaw, targetRaw, orgParentMap);
    case "IN": {
      if (actualEmpty || targetEmpty) return false;
      for (const a of actual) if (target.has(a)) return true;
      return false;
    }
    case "NOT_IN":
      return !evalIdListCondition("IN", actualRaw, targetRaw, orgParentMap);
    case "UNDER_ORG": {
      if (actualEmpty || targetEmpty) return false;
      const pm = orgParentMap ?? new Map<number, number | null>();
      for (const a of actual) {
        for (const t of target) {
          if (isOrgDescendantOrSelf(a, t, pm)) return true;
        }
      }
      return false;
    }
    case "NOT_UNDER_ORG":
      return !evalIdListCondition("UNDER_ORG", actualRaw, targetRaw, orgParentMap);
    case "CONTAINS_ALL": {
      if (actualEmpty || targetEmpty) return false;
      for (const t of target) if (!actual.has(t)) return false;
      return true;
    }
    default:
      return false;
  }
}

function num(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const s = v.trim();
    if (s === "") return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

// CUSTOM 数值子维度比较（Demo 定稿 4.1 真值表：精确数值比较 + 空值互逆）。
function evalCustomNumberCondition(
  cond: DynamicFormLinkageNode["triggerCondition"],
  actualRaw: unknown,
  targetRaw: unknown,
): boolean {
  const a = num(actualRaw);
  const t = num(targetRaw);
  switch (cond) {
    case "EMPTY":
      return a == null;
    case "NOT_EMPTY":
      return a != null;
    case "EQ":
      if (a == null && t == null) return true;
      if (a == null || t == null) return false;
      return a === t;
    case "NE":
      return !evalCustomNumberCondition("EQ", actualRaw, targetRaw);
    case "GT":
      return a != null && t != null && a > t;
    case "GE":
      return a != null && t != null && a >= t;
    case "LT":
      return a != null && t != null && a < t;
    case "LE":
      return a != null && t != null && a <= t;
    default:
      return false;
  }
}

function normalizeUpperString(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" ? null : s.toUpperCase();
}

function toUpperStringSet(v: unknown): Set<string> {
  const out = new Set<string>();
  if (Array.isArray(v)) {
    for (const item of v) {
      const s = normalizeUpperString(item);
      if (s != null) out.add(s);
    }
  } else if (typeof v === "string") {
    for (const part of v.split(",")) {
      const s = normalizeUpperString(part);
      if (s != null) out.add(s);
    }
  } else {
    const s = normalizeUpperString(v);
    if (s != null) out.add(s);
  }
  return out;
}

// CUSTOM 字符串枚举子维度比较（Demo 定稿 4.2 真值表：去空白转大写 + 互逆）。
function evalCustomStringCondition(
  cond: DynamicFormLinkageNode["triggerCondition"],
  actualRaw: unknown,
  targetRaw: unknown,
): boolean {
  const a = normalizeUpperString(actualRaw);
  switch (cond) {
    case "EMPTY":
      return a == null;
    case "NOT_EMPTY":
      return a != null;
    case "EQ": {
      const t = normalizeUpperString(targetRaw);
      if (a == null && t == null) return true;
      if (a == null || t == null) return false;
      return a === t;
    }
    case "NE":
      return !evalCustomStringCondition("EQ", actualRaw, targetRaw);
    case "IN": {
      if (a == null) return false;
      const set = toUpperStringSet(targetRaw);
      return set.size > 0 && set.has(a);
    }
    case "NOT_IN":
      return !evalCustomStringCondition("IN", actualRaw, targetRaw);
    case "REGEX": {
      if (a == null || typeof targetRaw !== "string" || !targetRaw) return false;
      try {
        return new RegExp(targetRaw).test(String(actualRaw ?? ""));
      } catch {
        return false;
      }
    }
    default:
      return false;
  }
}

// 解析 CUSTOM 字段维度的 valueType（优先用元数据 descriptors，缺省按内置 customType 推断）。
function resolveCustomDimensionValueType(
  field: DynamicFormField | undefined,
  subKey: string,
  descriptors?: FieldTypeDescriptor[],
): FieldValueType | null {
  if (!field || field.type !== "CUSTOM") return null;
  if (descriptors?.length) {
    const desc = findFieldDescriptor(descriptors, "CUSTOM", field.customType);
    const dim = desc?.comparableDimensions?.find((d) => d.subKey === subKey);
    if (dim) return dim.valueType;
  }
  if (field.customType === "ORG_SELECTOR" && subKey === "") return "ORG_ID_LIST";
  if (field.customType === "USER_SELECTOR" && subKey === "") return "USER_ID_LIST";
  if (field.customType === "ORG_USER_SELECTOR") {
    if (subKey === "orgIds") return "ORG_ID_LIST";
    if (subKey === "userIds") return "USER_ID_LIST";
  }
  if (field.customType === "DEMO_COMPANY_CARD") {
    if (subKey === "creditScore") return "NUMBER";
    if (subKey === "riskLevel" || subKey === "status") return "STRING";
  }
  if (field.customType === "DEMO_PURCHASE_ITEMS") {
    if (subKey === "totalAmount" || subKey === "itemCount" || subKey === "maxUnitPrice") {
      return "NUMBER";
    }
  }
  return null;
}

// 提取条件字段值（兼容空采购表数值子维度提空为 undefined，对齐 Demo 定稿 4.1）。
function extractFieldValue(
  rawRootVal: unknown,
  subKey: string,
  triggerField?: DynamicFormField,
): unknown {
  if (!subKey) return rawRootVal;
  if (!rawRootVal || typeof rawRootVal !== "object" || Array.isArray(rawRootVal)) {
    return undefined;
  }
  const obj = rawRootVal as Record<string, unknown>;
  if (
    triggerField?.type === "CUSTOM" &&
    triggerField.customType === "DEMO_PURCHASE_ITEMS" &&
    (!Array.isArray(obj.items) || obj.items.length === 0)
  ) {
    return undefined;
  }
  return obj[subKey];
}

function sameOrderedArray(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const ai = a[i];
    const bi = b[i];
    if (Array.isArray(ai) && Array.isArray(bi)) {
      if (!sameOrderedArray(ai, bi)) return false;
    } else if (ai !== bi) {
      return false;
    }
  }
  return true;
}

function samePathSet(a: unknown[], b: unknown[]): boolean {
  const toKey = (x: unknown) => JSON.stringify(x);
  const setA = new Set(a.map(toKey));
  const setB = new Set(b.map(toKey));
  if (setA.size !== setB.size) return false;
  for (const k of setA) if (!setB.has(k)) return false;
  return true;
}

function evalBasicEq(
  fieldVal: unknown,
  target: unknown,
  fieldType?: DynamicFormField["type"],
): boolean {
  if (fieldType === "CASCADER") {
    if (Array.isArray(fieldVal) && Array.isArray(target)) {
      return sameOrderedArray(fieldVal, target);
    }
    return Array.isArray(fieldVal) ? fieldVal.includes(target) : fieldVal === target;
  }
  if (fieldType === "MULTICASCADER") {
    if (Array.isArray(fieldVal) && Array.isArray(target)) {
      return samePathSet(fieldVal, target);
    }
    return fieldVal === target;
  }
  if (Array.isArray(fieldVal) && Array.isArray(target)) {
    return fieldType === "DATERANGE"
      ? sameOrderedArray(fieldVal, target)
      : samePathSet(fieldVal, target);
  }
  if (Array.isArray(fieldVal)) {
    return fieldVal.includes(target);
  }
  if (fieldType === "NUMBER" || fieldType === "SLIDER" || fieldType === "RATE") {
    const a = num(fieldVal);
    const t = num(target);
    if (a != null && t != null) return a === t;
  }
  return fieldVal === target;
}

function evalBasicIn(
  fieldVal: unknown,
  target: unknown,
  fieldType?: DynamicFormField["type"],
): boolean {
  if (!Array.isArray(target)) return false;
  if (fieldType === "CASCADER") {
    if (!Array.isArray(fieldVal)) return false;
    return target.some((t) => Array.isArray(t) && sameOrderedArray(fieldVal, t));
  }
  if (fieldType === "MULTICASCADER") {
    if (!Array.isArray(fieldVal)) return false;
    return fieldVal.some(
      (p) => Array.isArray(p) && target.some((t) => Array.isArray(t) && sameOrderedArray(p, t)),
    );
  }
  return Array.isArray(fieldVal)
    ? fieldVal.some((x) => target.includes(x))
    : target.includes(fieldVal);
}

// 单条件求值。
function evalCondition(
  node: DynamicFormLinkageNode,
  values: Values,
  ctx?: LinkageEvalContext,
): boolean {
  const { rootFieldId, subKey } = splitFieldPath(node.triggerFieldId);
  const rawRootVal = rootFieldId ? values[rootFieldId] : undefined;
  const triggerField = rootFieldId ? ctx?.fields?.get(rootFieldId) : undefined;
  const fieldVal = extractFieldValue(rawRootVal, subKey, triggerField);

  const cond = node.triggerCondition;
  const target = node.triggerValue;

  const customVt = resolveCustomDimensionValueType(triggerField, subKey, ctx?.descriptors);
  if (
    customVt === "ORG_ID_LIST" ||
    customVt === "USER_ID_LIST" ||
    cond === "UNDER_ORG" ||
    cond === "NOT_UNDER_ORG" ||
    cond === "CONTAINS_ALL"
  ) {
    return evalIdListCondition(cond, fieldVal, target, ctx?.orgParentMap);
  }
  if (customVt === "NUMBER") {
    return evalCustomNumberCondition(cond, fieldVal, target);
  }
  if (customVt === "STRING") {
    return evalCustomStringCondition(cond, fieldVal, target);
  }

  switch (cond) {
    case "EMPTY":
      return isEmptyValue(fieldVal);
    case "NOT_EMPTY":
      return !isEmptyValue(fieldVal);
    case "EQ":
      return evalBasicEq(fieldVal, target, triggerField?.type);
    case "NE":
      return !evalBasicEq(fieldVal, target, triggerField?.type);
    case "GT":
      return num(fieldVal) != null && num(target) != null && num(fieldVal)! > num(target)!;
    case "LT":
      return num(fieldVal) != null && num(target) != null && num(fieldVal)! < num(target)!;
    case "GE":
      return num(fieldVal) != null && num(target) != null && num(fieldVal)! >= num(target)!;
    case "LE":
      return num(fieldVal) != null && num(target) != null && num(fieldVal)! <= num(target)!;
    case "IN":
      return evalBasicIn(fieldVal, target, triggerField?.type);
    case "NOT_IN":
      if (!Array.isArray(target)) return false;
      return !evalBasicIn(fieldVal, target, triggerField?.type);
    case "REGEX": {
      if (typeof fieldVal !== "string" || typeof target !== "string" || !target) return false;
      try {
        return new RegExp(target).test(fieldVal);
      } catch {
        return false;
      }
    }
    default:
      return false;
  }
}

function evalNode(
  node: DynamicFormLinkageNode,
  values: Values,
  ctx?: LinkageEvalContext,
): boolean {
  if (node.nodeType === "CONDITION") return evalCondition(node, values, ctx);
  const children = node.children ?? [];
  if (children.length === 0) return true;
  const results = children.map((c) => evalNode(c, values, ctx));
  return node.nodeType === "OR" ? results.some(Boolean) : results.every(Boolean);
}

export function evalRule(
  rule: DynamicFormLinkageRule,
  values: Values,
  ctx?: LinkageEvalContext,
): boolean {
  const root = rule.conditionTree?.[0];
  if (!root) return true;
  return evalNode(root, values, ctx);
}

export function rulesUseOrgTree(rules: DynamicFormLinkageRule[]): boolean {
  const walk = (nodes?: DynamicFormLinkageNode[]): boolean =>
    (nodes ?? []).some(
      (n) =>
        (n.nodeType === "CONDITION" &&
          (n.triggerCondition === "UNDER_ORG" || n.triggerCondition === "NOT_UNDER_ORG")) ||
        walk(n.children),
    );
  return rules.some((r) => r.enable && walk(r.conditionTree));
}

export interface EffectiveFieldState {
  visible: boolean;
  required: "0" | "1";
  disabled: boolean;
  options?: DynamicFormOption[];
  pattern?: string;
  span?: number;
}

export function computeFieldState(
  field: DynamicFormField,
  rules: DynamicFormLinkageRule[],
  values: Values,
  ctx?: LinkageEvalContext,
): EffectiveFieldState {
  const state: EffectiveFieldState = {
    visible: field.visible !== false,
    required: field.required === "1" ? "1" : "0",
    disabled: false,
    options: field.options,
    pattern: field.pattern,
    span: field.span,
  };
  const relevant = rules
    .filter((r) => r.enable && r.targetFieldId === field.fieldId)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  for (const rule of relevant) {
    const hit = evalRule(rule, values, ctx);
    switch (rule.actionType) {
      case "SHOW":
        if (hit) state.visible = true;
        break;
      case "HIDE":
        if (hit) state.visible = false;
        break;
      case "REQUIRED":
        if (hit) state.required = "1";
        break;
      case "DISABLED":
        if (hit) state.disabled = true;
        break;
      case "ENABLED":
        if (hit) state.disabled = false;
        break;
      case "OPTION":
        if (hit && Array.isArray(rule.actionValue)) {
          state.options = rule.actionValue as DynamicFormOption[];
        }
        break;
      case "SET_PATTERN":
        if (hit && typeof rule.actionValue === "string") state.pattern = rule.actionValue;
        break;
      case "SET_SPAN":
        if (hit && typeof rule.actionValue === "number") state.span = rule.actionValue;
        break;
      case "VALUE":
        break;
    }
  }
  if (field.props?.__processReadonly === true) state.disabled = true;
  if (field.props?.__processHidden === true) state.visible = false;
  return state;
}

export function findValueRule(rule: DynamicFormLinkageRule): boolean {
  return rule.enable && rule.actionType === "VALUE";
}

export function filterValueByOptions(
  v: unknown,
  valid: Set<string>,
  isCascaderPath = false,
): unknown {
  if (typeof v === "string") return valid.has(v) ? v : undefined;
  if (Array.isArray(v)) {
    if (v.length === 0) return undefined;
    // 二维路径数组（MULTICASCADER / CASCADER IN）：任一节点失效则整条路径剔除。
    if (v.some((item) => Array.isArray(item))) {
      const kept = v.filter(
        (path) =>
          Array.isArray(path) &&
          path.length > 0 &&
          path.every((seg) => typeof seg !== "string" || valid.has(seg)),
      );
      return kept.length ? kept : undefined;
    }
    // 单条级联路径（CASCADER）：任一段失效则整条路径置空，避免残留孤儿段。
    if (isCascaderPath) {
      return v.every((x) => typeof x !== "string" || valid.has(x)) ? v : undefined;
    }
    const kept = v.filter((x) => typeof x !== "string" || valid.has(x));
    return kept.length ? kept : undefined;
  }
  return v;
}

export function pruneConditionTree(
  nodes: DynamicFormLinkageNode[],
  triggerFieldId: string,
  valid: Set<string>,
): DynamicFormLinkageNode[] {
  const out: DynamicFormLinkageNode[] = [];
  for (const n of nodes) {
    if (n.nodeType === "CONDITION") {
      if (
        splitFieldPath(n.triggerFieldId).rootFieldId === triggerFieldId &&
        referencesGone(n.triggerValue, valid)
      ) {
        continue;
      }
      out.push(n);
      continue;
    }
    const prevChildren = n.children ?? [];
    const nextChildren = pruneConditionTree(prevChildren, triggerFieldId, valid);
    // 原有条件的组合节点全部被裁空时整组移除，避免空组被 evalNode 视为恒为 true。
    if (prevChildren.length > 0 && nextChildren.length === 0) continue;
    out.push({ ...n, children: n.children ? nextChildren : n.children });
  }
  return out;
}

function referencesGone(v: unknown, valid: Set<string>): boolean {
  if (typeof v === "string") return v !== "" && !valid.has(v);
  if (Array.isArray(v)) return v.some((x) => referencesGone(x, valid));
  return false;
}

export function reconcileOptionTree(
  fresh: DynamicFormOption[],
  oldTree: DynamicFormOption[] | undefined,
): DynamicFormOption[] {
  return fresh.map((f) => {
    const old = oldTree?.find((o) => o.value === f.value);
    return {
      label: f.label,
      value: f.value,
      visible: old?.visible ?? true,
      children: f.children ? reconcileOptionTree(f.children, old?.children) : undefined,
    };
  });
}

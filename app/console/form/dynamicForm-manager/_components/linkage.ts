import { isOrgDescendantOrSelf } from "@/lib/org-tree";
import type {
  DynamicFormField,
  DynamicFormLinkageNode,
  DynamicFormLinkageRule,
  DynamicFormOption,
} from "@/types";

// 联动规则求值引擎（纯函数，无 React 依赖，可独立校验）。
// 条件树任意嵌套：AND/OR 节点的 children 可含 CONDITION 或子 AND/OR（evalNode 递归）。
// 语义：条件满足才执行动作；不满足一律回字段原配置（含字段默认 visible）。SHOW/HIDE 不再反义。
// 支持 CUSTOM 字段子维度路径（fieldId.subKey）及 ORG_ID_LIST/USER_ID_LIST 严格集合比较真值表；
// 原有 19 种基础字段比较语义 100% 保持历史兼容。

// 字段当前值（外部已做 defaultValue 回退）。
type Values = Record<string, unknown>;

// 求值上下文（用于识别 CUSTOM 维度与本地 UNDER_ORG 组织树比较）。
export interface LinkageEvalContext {
  fields?: Map<string, DynamicFormField>;
  orgParentMap?: Map<number, number | null>;
}

// 拆分条件路径："fieldId" -> { rootFieldId: "fieldId", subKey: "" }；
//              "fieldId.orgIds" -> { rootFieldId: "fieldId", subKey: "orgIds" }。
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
    if ("orgIds" in obj || "userIds" in obj) {
      const o = Array.isArray(obj.orgIds) ? obj.orgIds : [];
      const u = Array.isArray(obj.userIds) ? obj.userIds : [];
      return o.length === 0 && u.length === 0;
    }
  }
  return false;
}

// 转为整数 ID 集合（单值/数组均兼容，忽略重复与非法项）。
function toIdSet(v: unknown): Set<number> {
  const out = new Set<number>();
  if (Array.isArray(v)) {
    for (const item of v) {
      const n = typeof item === "number" ? item : Number(item);
      if (item !== "" && item != null && Number.isInteger(n)) out.add(n);
    }
  } else if (typeof v === "number" && Number.isInteger(v)) {
    out.add(v);
  } else if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isInteger(n)) out.add(n);
  }
  return out;
}

// ORG_ID_LIST / USER_ID_LIST 严格集合比较（对接定稿方案 5.3 真值表，四组互逆 100% 严格一致）。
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

function isIdListDimension(field: DynamicFormField | undefined, subKey: string): boolean {
  if (!field || field.type !== "CUSTOM") return false;
  if (field.customType === "ORG_SELECTOR" && subKey === "") return true;
  if (field.customType === "USER_SELECTOR" && subKey === "") return true;
  if (field.customType === "ORG_USER_SELECTOR" && (subKey === "orgIds" || subKey === "userIds")) {
    return true;
  }
  return false;
}

// 单条件求值。
export function evalCondition(
  node: DynamicFormLinkageNode,
  values: Values,
  ctx?: LinkageEvalContext,
): boolean {
  const { rootFieldId, subKey } = splitFieldPath(node.triggerFieldId);
  const rawRootVal = rootFieldId ? values[rootFieldId] : undefined;
  const fieldVal =
    subKey && rawRootVal && typeof rawRootVal === "object" && !Array.isArray(rawRootVal)
      ? (rawRootVal as Record<string, unknown>)[subKey]
      : subKey
        ? undefined
        : rawRootVal;

  const cond = node.triggerCondition;
  const target = node.triggerValue;
  const triggerField = rootFieldId ? ctx?.fields?.get(rootFieldId) : undefined;

  if (
    isIdListDimension(triggerField, subKey) ||
    cond === "UNDER_ORG" ||
    cond === "NOT_UNDER_ORG" ||
    cond === "CONTAINS_ALL"
  ) {
    return evalIdListCondition(cond, fieldVal, target, ctx?.orgParentMap);
  }

  switch (cond) {
    case "EMPTY":
      return isEmptyValue(fieldVal);
    case "NOT_EMPTY":
      return !isEmptyValue(fieldVal);
    case "EQ":
      // 老基础数组字段值=包含该值；否则严格相等（保持 19 种基础字段历史兼容）。
      return Array.isArray(fieldVal) ? fieldVal.includes(target) : fieldVal === target;
    case "NE":
      return Array.isArray(fieldVal) ? !fieldVal.includes(target) : fieldVal !== target;
    case "GT":
      return num(fieldVal) != null && num(target) != null && num(fieldVal)! > num(target)!;
    case "LT":
      return num(fieldVal) != null && num(target) != null && num(fieldVal)! < num(target)!;
    case "GE":
      return num(fieldVal) != null && num(target) != null && num(fieldVal)! >= num(target)!;
    case "LE":
      return num(fieldVal) != null && num(target) != null && num(fieldVal)! <= num(target)!;
    case "IN": {
      if (!Array.isArray(target)) return false;
      return Array.isArray(fieldVal)
        ? fieldVal.some((x) => target.includes(x))
        : target.includes(fieldVal);
    }
    case "NOT_IN": {
      if (!Array.isArray(target)) return false;
      return Array.isArray(fieldVal)
        ? !fieldVal.some((x) => target.includes(x))
        : !target.includes(fieldVal);
    }
    case "REGEX": {
      if (typeof fieldVal !== "string" || typeof target !== "string") return false;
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

function num(v: unknown): number | null {
  const n = Number(v);
  return v == null || v === "" || Number.isNaN(n) ? null : n;
}

// 节点求值（递归）：CONDITION→evalCondition；AND→children 全真；OR→children 任一真。空 children=恒真。
export function evalNode(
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

// 规则求值：对 conditionTree 根节点递归求值。无根=恒真。
export function evalRule(
  rule: DynamicFormLinkageRule,
  values: Values,
  ctx?: LinkageEvalContext,
): boolean {
  const root = rule.conditionTree?.[0];
  if (!root) return true;
  return evalNode(root, values, ctx);
}

// 检测规则集是否使用了 UNDER_ORG / NOT_UNDER_ORG（决定渲染器是否需预热组织树缓存）。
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

// 字段有效状态：汇总所有作用于该字段的启用规则叠加（sortOrder 升序，后命中覆盖先命中）。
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
    visible: field.visible !== false, // 字段配置的默认显隐（默认 true）
    required: field.required === "1" ? "1" : "0",
    disabled: false,
    options: field.options,
    pattern: field.pattern,
    span: field.span,
  };
  // 流程字段级只读（permission=READONLY 注入的 __processReadonly）：强制禁用。
  if (field.props?.__processReadonly === true) state.disabled = true;
  // 流程字段级隐藏（permission=HIDDEN 注入的 __processHidden）：强制隐藏。
  if (field.props?.__processHidden === true) state.visible = false;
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
  // 只读/隐藏优先级高于一切（含联动 ENABLED/SHOW）：循环结束后复位。
  if (field.props?.__processReadonly === true) state.disabled = true;
  if (field.props?.__processHidden === true) state.visible = false;
  return state;
}

// 是否 VALUE 规则（供触发瞬间赋值筛选用）。
export function findValueRule(rule: DynamicFormLinkageRule): boolean {
  return rule.enable && rule.actionType === "VALUE";
}

// ---- 选项变更时的规则同步（宽松匹配，仅用于清理失效 value，不做精确类型判断）----

export function filterValueByOptions(v: unknown, valid: Set<string>): unknown {
  if (typeof v === "string") return valid.has(v) ? v : undefined;
  if (Array.isArray(v)) {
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
  return nodes
    .map((n) => {
      if (n.nodeType === "CONDITION") {
        if (splitFieldPath(n.triggerFieldId).rootFieldId !== triggerFieldId) return n;
        return referencesGone(n.triggerValue, valid) ? null : n;
      }
      return { ...n, children: n.children ? pruneConditionTree(n.children, triggerFieldId, valid) : n.children };
    })
    .filter((n): n is DynamicFormLinkageNode => n !== null);
}

function referencesGone(v: unknown, valid: Set<string>): boolean {
  if (typeof v === "string") return v !== "" && !valid.has(v);
  if (Array.isArray(v)) return v.some((x) => typeof x === "string" && !valid.has(x));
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

"use client";

import { useRef, useState } from "react";
import { ChevronDown, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getFieldDimensions,
  getFieldSupportedActions,
  useDynamicFormFieldTypes,
} from "@/hooks/useDynamicFormFieldTypes";
import type {
  ComparableDimension,
  DynamicFormField,
  DynamicFormLinkageActionType,
  DynamicFormLinkageCondition,
  DynamicFormLinkageNode,
  DynamicFormLinkageRule,
  DynamicFormOption,
  FieldTypeDescriptor,
} from "@/types";
import { FIELD_REGISTRY } from "./fields/registry";
import { useDismissOnOutside } from "./fields/useDismissOnOutside";
import { OrgPicker } from "./fields/custom/OrgPicker";
import { UserPicker } from "./fields/custom/UserPicker";
import { toNumberArray } from "./fields/custom/OrgSelectorControl";
import { joinFieldPath, splitFieldPath } from "./linkage";
import { OptionsEditor } from "./OptionsEditor";

// 规则编辑器（宽弹窗）：条件区（递归条件树 AND/OR 可嵌套子组）+ 动作区（目标 + 动作 + 参数）。
// 支持 CUSTOM 字段子维度两级选择（字段 -> 维度）与部门/人员选择器作为条件目标值。

const ACTION_LABEL: Record<DynamicFormLinkageActionType, string> = {
  SHOW: "显示",
  HIDE: "隐藏",
  REQUIRED: "设为必填",
  OPTION: "设置选项",
  VALUE: "设置值",
  DISABLED: "禁用",
  ENABLED: "启用",
  SET_PATTERN: "设置正则",
  SET_SPAN: "设置宽度",
};

export const COND_LABEL: Record<DynamicFormLinkageCondition, string> = {
  EQ: "等于",
  NE: "不等于",
  GT: "大于",
  LT: "小于",
  GE: "大于等于",
  LE: "小于等于",
  IN: "包含于",
  NOT_IN: "不包含于",
  UNDER_ORG: "属于部门（含下级）",
  NOT_UNDER_ORG: "不属于部门（含下级）",
  CONTAINS_ALL: "包含全部",
  EMPTY: "为空",
  NOT_EMPTY: "非空",
  REGEX: "正则匹配",
};

const NO_VALUE_CONDS: DynamicFormLinkageCondition[] = ["EMPTY", "NOT_EMPTY"];
const SINGLE_ID_CONDS: DynamicFormLinkageCondition[] = ["EQ", "NE"];
const WHOLE_DIM_SENTINEL = "__whole__";

function actionNeedsValue(at: DynamicFormLinkageActionType): boolean {
  return at === "OPTION" || at === "VALUE" || at === "SET_PATTERN" || at === "SET_SPAN";
}

function defaultDimensionOf(dims: ComparableDimension[]): ComparableDimension | undefined {
  // 多维度字段（如 ORG_USER_SELECTOR）默认选首个业务子维度（orgIds），比「整体值」更常用。
  return dims.find((d) => d.subKey !== "") ?? dims[0];
}

function collectConds(node: DynamicFormLinkageNode): DynamicFormLinkageNode[] {
  if (node.nodeType === "CONDITION") return [node];
  return (node.children ?? []).flatMap(collectConds);
}

// 规则摘要用实体名称映射（部门/人员 ID -> 展示名）。
export interface RuleSummaryEntityLabels {
  orgs?: Record<number, string>;
  users?: Record<number, string>;
}

function buildFieldLabelMap(field: DynamicFormField | undefined): Map<string, string> {
  const map = new Map<string, string>();
  const walk = (opts?: DynamicFormOption[]) => {
    for (const o of opts ?? []) {
      if (!map.has(o.value)) map.set(o.value, o.label);
      if (o.children) walk(o.children);
    }
  };
  walk(field?.options);
  return map;
}

function formatIdValue(
  v: unknown,
  entityMap: Record<number, string> | undefined,
  prefix: string,
): string {
  const ids = toNumberArray(v);
  if (ids.length === 0) return "";
  const names = ids.map((id) => entityMap?.[id] ?? `${prefix}#${id}`);
  return ids.length > 1 || Array.isArray(v) ? `[${names.join("、")}]` : names[0];
}

function valLabel(
  v: unknown,
  labels: Map<string, string>,
  valueType?: string,
  entityLabels?: RuleSummaryEntityLabels,
  dimOptions?: DynamicFormOption[],
): string {
  if (valueType === "ORG_ID_LIST") return formatIdValue(v, entityLabels?.orgs, "部门");
  if (valueType === "USER_ID_LIST") return formatIdValue(v, entityLabels?.users, "用户");
  if (dimOptions && dimOptions.length > 0) {
    const dimMap = new Map(dimOptions.map((o) => [o.value, o.label]));
    if (typeof v === "string") return dimMap.get(v) ?? v;
    if (Array.isArray(v)) {
      return `[${v.map((x) => (typeof x === "string" ? (dimMap.get(x) ?? x) : String(x))).join("、")}]`;
    }
  }
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const obj = v as Record<string, unknown>;
    if ("orgIds" in obj || "userIds" in obj) {
      const o = formatIdValue(obj.orgIds, entityLabels?.orgs, "部门");
      const u = formatIdValue(obj.userIds, entityLabels?.users, "用户");
      return [o, u].filter(Boolean).join(" · ") || "{}";
    }
    return JSON.stringify(v);
  }
  if (typeof v === "string") return labels.get(v) ?? v;
  if (Array.isArray(v)) return `[${v.map((x) => valLabel(x, labels)).join(",")}]`;
  return String(v ?? "");
}

function fieldPathTitleOf(
  fields: DynamicFormField[],
  fieldPath: string | undefined,
  descriptors: FieldTypeDescriptor[],
): {
  title: string;
  field?: DynamicFormField;
  valueType?: string;
  options?: DynamicFormOption[];
} {
  const { rootFieldId, subKey } = splitFieldPath(fieldPath);
  const f = fields.find((x) => x.fieldId === rootFieldId);
  const baseTitle = f?.title ?? rootFieldId ?? "";
  if (!f) return { title: baseTitle };
  const dims = getFieldDimensions(f, descriptors);
  const dim = dims.find((d) => d.subKey === subKey) ?? dims[0];
  const title = subKey && dim ? `${baseTitle} · ${dim.label}` : baseTitle;
  return { title, field: f, valueType: dim?.valueType, options: dim?.options };
}

function condText(
  c: DynamicFormLinkageNode,
  fields: DynamicFormField[],
  descriptors: FieldTypeDescriptor[],
  entityLabels?: RuleSummaryEntityLabels,
): string {
  const { title, field, valueType, options } = fieldPathTitleOf(fields, c.triggerFieldId, descriptors);
  const labels = buildFieldLabelMap(field);
  const cond = c.triggerCondition ?? "EQ";
  return `${title} ${COND_LABEL[cond] ?? cond}${
    NO_VALUE_CONDS.includes(cond)
      ? ""
      : ` ${valLabel(c.triggerValue, labels, valueType, entityLabels, options)}`
  }`;
}

function groupSummary(
  node: DynamicFormLinkageNode,
  fields: DynamicFormField[],
  descriptors: FieldTypeDescriptor[],
  entityLabels?: RuleSummaryEntityLabels,
): string {
  if (node.nodeType === "CONDITION") {
    return condText(node, fields, descriptors, entityLabels);
  }
  const children = node.children ?? [];
  if (children.length === 0) return "总是";
  const sep = node.nodeType === "OR" ? " 或 " : " 且 ";
  const inner = children
    .map((c) => groupSummary(c, fields, descriptors, entityLabels))
    .join(sep);
  return `(${inner})`;
}

function optionSummary(actionValue: unknown): string {
  if (!Array.isArray(actionValue)) return "";
  const shown: string[] = [];
  const walk = (opts: DynamicFormOption[]) => {
    for (const o of opts) {
      if (o.visible !== false) shown.push(o.label);
      if (o.children) walk(o.children);
    }
  };
  walk(actionValue as DynamicFormOption[]);
  return shown.length ? ` [${shown.join(",")}]` : "（全部隐藏）";
}

// 人类可读规则摘要（规则卡片用）。支持子维度名称与部门/人员实体名翻译。
export function ruleSummary(
  rule: DynamicFormLinkageRule,
  fields: DynamicFormField[],
  descriptors: FieldTypeDescriptor[] = [],
  entityLabels?: RuleSummaryEntityLabels,
): string {
  const targetField = fields.find((f) => f.fieldId === rule.targetFieldId);
  const target = targetField?.title ?? rule.targetFieldId ?? "";
  const root = rule.conditionTree?.[0];
  const text = !root
    ? "总是"
    : (() => {
        const raw = groupSummary(root, fields, descriptors, entityLabels);
        return raw.startsWith("(") && raw.endsWith(")") ? raw.slice(1, -1) : raw;
      })();
  let val = "";
  if (rule.actionType === "OPTION") {
    val = optionSummary(rule.actionValue);
  } else if (actionNeedsValue(rule.actionType)) {
    const targetLabels = buildFieldLabelMap(targetField);
    const targetVt =
      targetField?.type === "CUSTOM"
        ? targetField.customType === "ORG_SELECTOR"
          ? "ORG_ID_LIST"
          : targetField.customType === "USER_SELECTOR"
            ? "USER_ID_LIST"
            : undefined
        : undefined;
    val = ` ${valLabel(rule.actionValue, targetLabels, targetVt, entityLabels)}`;
  }
  return `若 ${text} → ${ACTION_LABEL[rule.actionType]} ${target}${val}`;
}

function newCondition(
  fields: DynamicFormField[],
  descriptors: FieldTypeDescriptor[],
): DynamicFormLinkageNode {
  const first = fields[0];
  if (!first) return { nodeType: "CONDITION", triggerCondition: "EQ", triggerValue: "" };
  const dims = getFieldDimensions(first, descriptors);
  const dim = defaultDimensionOf(dims);
  const op = dim?.operators[0] ?? "EQ";
  return {
    nodeType: "CONDITION",
    triggerFieldId: joinFieldPath(first.fieldId, dim?.subKey),
    triggerCondition: op,
    triggerValue: NO_VALUE_CONDS.includes(op) ? undefined : "",
  };
}

function newGroup(): DynamicFormLinkageNode {
  return { nodeType: "AND", children: [] };
}

interface LinkageFieldGroup {
  key: string;
  title: string;
  fields: DynamicFormField[];
}

function GroupedFieldSelect({
  groups,
  value,
  placeholder,
  triggerClassName,
  onChange,
}: {
  groups: LinkageFieldGroup[];
  value: string | undefined;
  placeholder: string;
  triggerClassName: string;
  onChange: (fieldId: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={triggerClassName}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {groups.map((g) => (
          <SelectGroup key={g.key}>
            <SelectLabel>{g.title}</SelectLabel>
            {g.fields.map((f) => (
              <SelectItem key={f.fieldId} value={f.fieldId}>
                {f.title}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}

function emptyRule(targetFieldId = ""): DynamicFormLinkageRule {
  return {
    name: "",
    targetFieldId,
    actionType: "SHOW",
    enable: true,
    conditionTree: [{ nodeType: "AND", children: [] }],
  };
}

export function LinkageRuleEditor({
  open,
  onClose,
  fields,
  fieldGroups,
  initial,
  defaultTriggerFieldId = null,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  fields: DynamicFormField[];
  fieldGroups: LinkageFieldGroup[];
  initial: { index: number; rule: DynamicFormLinkageRule } | null;
  defaultTriggerFieldId?: string | null;
  onSave: (index: number | null, rule: DynamicFormLinkageRule) => void;
}) {
  const { descriptors } = useDynamicFormFieldTypes(open);
  const [rule, setRule] = useState<DynamicFormLinkageRule>(() => initial?.rule ?? emptyRule());
  const openKey = open
    ? initial
      ? `edit:${initial.index}`
      : `new:${defaultTriggerFieldId ?? ""}`
    : null;
  const [prevOpenKey, setPrevOpenKey] = useState<string | null>(openKey);
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (open) {
      if (initial?.rule) {
        setRule(initial.rule);
      } else if (defaultTriggerFieldId) {
        const trigger = fields.find((f) => f.fieldId === defaultTriggerFieldId);
        if (trigger) {
          const dims = getFieldDimensions(trigger, descriptors);
          const dim = defaultDimensionOf(dims);
          const op = dim?.operators[0] ?? "EQ";
          setRule({
            ...emptyRule(),
            conditionTree: [
              {
                nodeType: "AND",
                children: [
                  {
                    nodeType: "CONDITION",
                    triggerFieldId: joinFieldPath(trigger.fieldId, dim?.subKey),
                    triggerCondition: op,
                    triggerValue: NO_VALUE_CONDS.includes(op) ? undefined : "",
                  },
                ],
              },
            ],
          });
        } else {
          setRule(emptyRule());
        }
      } else {
        setRule(emptyRule());
      }
    }
  }

  const fieldOf = (id?: string) => fields.find((f) => f.fieldId === id);

  const root = rule.conditionTree?.[0] ?? { nodeType: "AND" as const, children: [] };
  const targetField = fieldOf(rule.targetFieldId);
  const availActions = getFieldSupportedActions(targetField, descriptors);

  function save() {
    if (!rule.targetFieldId) return;
    // 自引用校验：按 rootFieldId 匹配（兼容 fieldId.subKey 路径）。
    const triggerRootIds = new Set(
      (rule.conditionTree ?? []).flatMap((n) =>
        collectConds(n)
          .map((c) => splitFieldPath(c.triggerFieldId).rootFieldId)
          .filter(Boolean),
      ),
    );
    if (triggerRootIds.has(rule.targetFieldId)) {
      toast.error("目标字段不能同时是触发字段（自引用）");
      return;
    }
    onSave(initial?.index ?? null, { ...rule, name: rule.name.trim() });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{initial ? "编辑规则" : "新建规则"}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs text-muted-foreground">规则名称（可空）</Label>
            <Input
              value={rule.name}
              onChange={(e) => setRule((r) => ({ ...r, name: e.target.value }))}
              placeholder="如：已婚显示配偶"
            />
          </div>

          <div className="rounded-md border p-3">
            <ConditionGroupNode
              node={root}
              fields={fields}
              fieldGroups={fieldGroups}
              descriptors={descriptors}
              depth={0}
              onChange={(newRoot) => setRule((r) => ({ ...r, conditionTree: [newRoot] }))}
            />
          </div>

          <div className="rounded-md border p-3">
            <div className="mb-2 text-sm font-medium">则执行</div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Select
                value={rule.actionType}
                onValueChange={(v) => {
                  const nextAction = v as DynamicFormLinkageActionType;
                  setRule((r) => ({
                    ...r,
                    actionType: nextAction,
                    actionValue: nextAction === "SET_SPAN" ? 24 : undefined,
                  }));
                }}
              >
                <SelectTrigger className="h-8 w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availActions.map((at) => (
                    <SelectItem key={at} value={at}>
                      {ACTION_LABEL[at]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <GroupedFieldSelect
                groups={fieldGroups}
                value={rule.targetFieldId}
                placeholder="目标字段"
                triggerClassName="h-8 w-44"
                onChange={(v) => {
                  const nextField = fieldOf(v);
                  const nextActions = getFieldSupportedActions(nextField, descriptors);
                  setRule((r) => ({
                    ...r,
                    targetFieldId: v,
                    actionType: nextActions.includes(r.actionType)
                      ? r.actionType
                      : (nextActions[0] ?? "SHOW"),
                    actionValue: undefined,
                  }));
                }}
              />
            </div>

            {rule.actionType === "SET_PATTERN" && (
              <div className="mt-3 flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">正则</Label>
                <Input
                  value={typeof rule.actionValue === "string" ? rule.actionValue : ""}
                  onChange={(e) => setRule((r) => ({ ...r, actionValue: e.target.value }))}
                  placeholder="^\\d+$"
                  className="font-mono"
                />
              </div>
            )}
            {rule.actionType === "SET_SPAN" && (
              <div className="mt-3 flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">
                  宽度（{typeof rule.actionValue === "number" ? rule.actionValue : 24}/24）
                </Label>
                <Slider
                  value={[typeof rule.actionValue === "number" ? rule.actionValue : 24]}
                  min={1}
                  max={24}
                  step={1}
                  onValueChange={([v]) => setRule((r) => ({ ...r, actionValue: v }))}
                />
              </div>
            )}
            {rule.actionType === "VALUE" && targetField && (
              <div className="mt-3 flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">值</Label>
                <ActionValueControl
                  field={targetField}
                  value={rule.actionValue}
                  onChange={(v) => setRule((r) => ({ ...r, actionValue: v }))}
                />
              </div>
            )}
            {rule.actionType === "OPTION" && (
              <div className="mt-3 flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">
                  命中时替换目标字段的选项（仅配置显隐，不可增删改）
                </Label>
                <OptionVisibilityEditor
                  field={targetField}
                  value={rule.actionValue}
                  onChange={(opts) => setRule((r) => ({ ...r, actionValue: opts }))}
                />
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button onClick={save} disabled={!rule.targetFieldId}>
            保存规则
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ConditionGroupNode({
  node,
  fields,
  fieldGroups,
  descriptors,
  depth,
  onChange,
  onRemove,
}: {
  node: DynamicFormLinkageNode;
  fields: DynamicFormField[];
  fieldGroups: LinkageFieldGroup[];
  descriptors: FieldTypeDescriptor[];
  depth: number;
  onChange: (n: DynamicFormLinkageNode) => void;
  onRemove?: () => void;
}) {
  const children = node.children ?? [];
  const groupType = (node.nodeType === "OR" ? "OR" : "AND") as "AND" | "OR";

  const patchChild = (i: number, child: DynamicFormLinkageNode) =>
    onChange({ ...node, children: children.map((c, idx) => (idx === i ? child : c)) });
  const removeChild = (i: number) =>
    onChange({ ...node, children: children.filter((_, idx) => idx !== i) });

  return (
    <div className={depth > 0 ? "ml-1 border-l-2 border-border pl-3" : undefined}>
      <div className="mb-2 flex items-center gap-2">
        <span className="text-sm font-medium">{depth === 0 ? "当满足" : "满足以下"}</span>
        <Select
          value={groupType}
          onValueChange={(v) => onChange({ ...node, nodeType: v as "AND" | "OR" })}
        >
          <SelectTrigger className="h-8 w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="AND">全部满足（AND）</SelectItem>
            <SelectItem value="OR">任一满足（OR）</SelectItem>
          </SelectContent>
        </Select>
        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={onRemove}
            aria-label="删除本组"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-2">
        {children.length === 0 && (
          <p className="text-xs text-muted-foreground">暂无条件（视为恒真）</p>
        )}
        {children.map((child, i) =>
          child.nodeType === "CONDITION" ? (
            <ConditionRow
              key={`${child.triggerFieldId ?? "cond"}-${i}`}
              node={child}
              fields={fields}
              fieldGroups={fieldGroups}
              descriptors={descriptors}
              onChange={(n) => patchChild(i, n)}
              onRemove={() => removeChild(i)}
            />
          ) : (
            <ConditionGroupNode
              key={`group-${i}`}
              node={child}
              fields={fields}
              fieldGroups={fieldGroups}
              descriptors={descriptors}
              depth={depth + 1}
              onChange={(n) => patchChild(i, n)}
              onRemove={() => removeChild(i)}
            />
          ),
        )}
        <div className="flex gap-2 self-start">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({ ...node, children: [...children, newCondition(fields, descriptors)] })
            }
          >
            <Plus className="h-3.5 w-3.5" /> 添加条件
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange({ ...node, children: [...children, newGroup()] })}
          >
            <Plus className="h-3.5 w-3.5" /> 添加子组
          </Button>
        </div>
      </div>
    </div>
  );
}

// 单个条件行：触发字段（两级：字段 + 可选子维度）+ 操作符 + 条件值输入 + 删除。
function ConditionRow({
  node,
  fields,
  fieldGroups,
  descriptors,
  onChange,
  onRemove,
}: {
  node: DynamicFormLinkageNode;
  fields: DynamicFormField[];
  fieldGroups: LinkageFieldGroup[];
  descriptors: FieldTypeDescriptor[];
  onChange: (n: DynamicFormLinkageNode) => void;
  onRemove: () => void;
}) {
  const { rootFieldId, subKey } = splitFieldPath(node.triggerFieldId);
  const tf = fields.find((f) => f.fieldId === rootFieldId);
  const dims = getFieldDimensions(tf, descriptors);
  const currentDim = dims.find((d) => d.subKey === subKey) ?? dims[0];
  const avail = currentDim?.operators ?? ["EQ", "NE", "EMPTY", "NOT_EMPTY"];
  const curCond = node.triggerCondition ?? avail[0] ?? "EQ";
  const noVal = NO_VALUE_CONDS.includes(curCond);

  function changeField(nextRootId: string) {
    const nextField = fields.find((f) => f.fieldId === nextRootId);
    const nextDims = getFieldDimensions(nextField, descriptors);
    const nextDim = defaultDimensionOf(nextDims);
    const nextAvail = nextDim?.operators ?? ["EQ", "NE", "EMPTY", "NOT_EMPTY"];
    const nextOp = nextAvail.includes(curCond) ? curCond : nextAvail[0];
    onChange({
      ...node,
      triggerFieldId: joinFieldPath(nextRootId, nextDim?.subKey),
      triggerCondition: nextOp,
      triggerValue: undefined,
    });
  }

  function changeSubKey(rawSub: string) {
    const nextSub = rawSub === WHOLE_DIM_SENTINEL ? "" : rawSub;
    const nextDim = dims.find((d) => d.subKey === nextSub) ?? dims[0];
    const nextAvail = nextDim?.operators ?? ["EMPTY", "NOT_EMPTY"];
    const nextOp = nextAvail.includes(curCond) ? curCond : nextAvail[0];
    onChange({
      ...node,
      triggerFieldId: joinFieldPath(rootFieldId, nextSub),
      triggerCondition: nextOp,
      triggerValue: undefined,
    });
  }

  function changeOperator(cd: DynamicFormLinkageCondition) {
    if (NO_VALUE_CONDS.includes(cd)) {
      onChange({ ...node, triggerCondition: cd, triggerValue: undefined });
      return;
    }
    const vt = currentDim?.valueType;
    if (vt === "ORG_ID_LIST" || vt === "USER_ID_LIST") {
      const ids = toNumberArray(node.triggerValue);
      const nextVal = SINGLE_ID_CONDS.includes(cd) ? ids[0] : ids;
      onChange({ ...node, triggerCondition: cd, triggerValue: nextVal });
      return;
    }
    if ((currentDim?.options?.length ?? 0) > 0 || (tf?.type === "CUSTOM" && vt === "STRING")) {
      const isMulti = cd === "IN" || cd === "NOT_IN";
      if (isMulti) {
        const nextVal = Array.isArray(node.triggerValue)
          ? node.triggerValue
          : typeof node.triggerValue === "string" && node.triggerValue
            ? [node.triggerValue]
            : [];
        onChange({ ...node, triggerCondition: cd, triggerValue: nextVal });
        return;
      }
      const nextVal = Array.isArray(node.triggerValue)
        ? (node.triggerValue[0] ?? "")
        : typeof node.triggerValue === "string"
          ? node.triggerValue
          : "";
      onChange({ ...node, triggerCondition: cd, triggerValue: nextVal });
      return;
    }
    onChange({ ...node, triggerCondition: cd });
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-md border bg-surface p-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <GroupedFieldSelect
          groups={fieldGroups}
          value={rootFieldId || undefined}
          placeholder="触发字段"
          triggerClassName="h-8 w-40"
          onChange={changeField}
        />
        {dims.length > 1 && (
          <Select
            value={currentDim?.subKey ? currentDim.subKey : WHOLE_DIM_SENTINEL}
            onValueChange={changeSubKey}
          >
            <SelectTrigger className="h-8 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {dims.map((d) => (
                <SelectItem key={d.subKey || WHOLE_DIM_SENTINEL} value={d.subKey || WHOLE_DIM_SENTINEL}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select
          value={curCond}
          onValueChange={(v) => changeOperator(v as DynamicFormLinkageCondition)}
        >
          <SelectTrigger className="h-8 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {avail.map((cd) => (
              <SelectItem key={cd} value={cd}>
                {COND_LABEL[cd] ?? cd}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="ml-auto h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={onRemove}
          aria-label="删除条件"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      {!noVal && (
        <ConditionValueInput
          field={tf}
          dimension={currentDim}
          condition={curCond}
          value={node.triggerValue}
          onChange={(v) => onChange({ ...node, triggerValue: v })}
        />
      )}
    </div>
  );
}

function OptionVisibilityEditor({
  field,
  value,
  onChange,
}: {
  field?: DynamicFormField;
  value: unknown;
  onChange: (opts: DynamicFormOption[]) => void;
}) {
  const [open, setOpen] = useState(false);
  if (!field) return <p className="text-xs text-muted-foreground">先选目标字段</p>;
  const isCascade = field.type === "CASCADER" || field.type === "MULTICASCADER";
  const current: DynamicFormOption[] = Array.isArray(value)
    ? (value as DynamicFormOption[])
    : (field.options ?? []);
  if (current.length === 0) return <p className="text-xs text-muted-foreground">目标字段无选项</p>;
  const hiddenCount = (list: DynamicFormOption[]): number =>
    list.reduce((acc, o) => acc + (o.visible === false ? 1 : 0) + (o.children ? hiddenCount(o.children) : 0), 0);
  const hidden = hiddenCount(current);
  return (
    <>
      <Button variant="outline" size="sm" className="w-full justify-between" onClick={() => setOpen(true)}>
        <span className="text-muted-foreground">
          {current.length} 个根选项{hidden > 0 ? `，命中后隐藏 ${hidden} 项` : "，全部可见"}
        </span>
        <Pencil className="h-3.5 w-3.5" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isCascade ? "级联选项显隐" : "选项显隐"}（仅显隐，不可增删改）</DialogTitle>
          </DialogHeader>
          <OptionsEditor options={current} onChange={onChange} cascade={isCascade} visibilityOnly />
        </DialogContent>
      </Dialog>
    </>
  );
}

// 条件值输入：按维度 valueType + 操作符路由。
function ConditionValueInput({
  field,
  dimension,
  condition,
  value,
  onChange,
}: {
  field?: DynamicFormField;
  dimension?: ComparableDimension;
  condition: DynamicFormLinkageCondition;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  if (!field) return <Input value="" disabled placeholder="先选触发字段" className="h-8 w-40" />;

  // 部门 ID 维度：EQ/NE 单选存 number，其余多选存 number[]（条件态放宽 CURRENT_USER_ORG 限制）。
  if (dimension?.valueType === "ORG_ID_LIST") {
    const single = SINGLE_ID_CONDS.includes(condition);
    const ids = toNumberArray(value);
    return (
      <OrgPicker
        value={single ? ids.slice(0, 1) : ids}
        onChange={(next) => onChange(single ? next[0] : next)}
        multiple={!single}
        checkStrictly
        rootOrgId={-1}
        excludeVirtualRoot
        showFullPath
        relaxScope
        placeholder={single ? "选择目标部门" : "选择目标部门（可多选）"}
      />
    );
  }

  // 人员 ID 维度：EQ/NE 单选存 number，其余多选存 number[]（条件态放宽范围限制）。
  if (dimension?.valueType === "USER_ID_LIST") {
    const single = SINGLE_ID_CONDS.includes(condition);
    const ids = toNumberArray(value);
    return (
      <UserPicker
        value={single ? ids.slice(0, 1) : ids}
        onChange={(next) => onChange(single ? next[0] : next)}
        multiple={!single}
        scopeType="ALL"
        showOrg
        relaxScope
        placeholder={single ? "选择目标人员" : "选择目标人员（可多选）"}
      />
    );
  }

  // 维度自带固定枚举 options（如风险等级/经营状态）：EQ/NE 单选下拉，IN/NOT_IN 标签多选。
  if (dimension?.options && dimension.options.length > 0) {
    if (condition === "IN" || condition === "NOT_IN") {
      return (
        <OptionMultiSelect
          options={dimension.options}
          value={Array.isArray(value) ? (value as string[]) : []}
          onChange={onChange}
        />
      );
    }
    return (
      <Select
        value={typeof value === "string" ? value : ""}
        onValueChange={onChange}
      >
        <SelectTrigger className="h-8 w-56">
          <SelectValue placeholder={`选择${dimension.label}`} />
        </SelectTrigger>
        <SelectContent position="popper">
          {dimension.options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  // CUSTOM 字段的 NUMBER / STRING 子维度（不复用整卡/整表组件本体）。
  if (field.type === "CUSTOM" && dimension?.valueType === "NUMBER") {
    return (
      <Input
        type="number"
        step="any"
        value={value == null ? "" : String(value)}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(raw === "" ? undefined : Number(raw));
        }}
        placeholder={`输入${dimension.label}`}
        className="h-8 w-44 tabular-nums"
      />
    );
  }

  if (field.type === "CUSTOM" && dimension?.valueType === "STRING") {
    if (condition === "IN" || condition === "NOT_IN") {
      return (
        <CommaListInput
          value={Array.isArray(value) ? (value as string[]) : []}
          onChange={onChange}
        />
      );
    }
    return (
      <Input
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`输入${dimension.label}`}
        className="h-8"
      />
    );
  }

  if (dimension?.valueType === "CUSTOM_ANY") {
    return (
      <Input
        value={typeof value === "string" ? value : value == null ? "" : JSON.stringify(value)}
        onChange={(e) => onChange(e.target.value)}
        placeholder="输入比较值"
        className="h-8 font-mono"
      />
    );
  }

  if (condition === "IN" || condition === "NOT_IN") {
    const opts = field.options ?? [];
    if (field.type === "CASCADER" || field.type === "MULTICASCADER") {
      return <ConditionFieldControl field={field} value={value} onChange={onChange} multiCascader />;
    }
    return (
      <OptionMultiSelect
        options={opts}
        value={Array.isArray(value) ? (value as string[]) : []}
        onChange={onChange}
      />
    );
  }

  if (condition === "REGEX") {
    return (
      <Input
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder="^\\d+$"
        className="h-8 w-40 font-mono"
      />
    );
  }

  return <ConditionFieldControl field={field} value={value} onChange={onChange} />;
}

function ConditionFieldControl({
  field,
  value,
  onChange,
  multiCascader = false,
}: {
  field: DynamicFormField;
  value: unknown;
  onChange: (v: unknown) => void;
  multiCascader?: boolean;
}) {
  const type = multiCascader && field.type === "CASCADER" ? "MULTICASCADER" : field.type;
  const Control = FIELD_REGISTRY[type].Control;
  const temp: DynamicFormField =
    field.type === "CUSTOM"
      ? { ...field, props: { ...field.props } }
      : {
          ...field,
          type,
          props: { ...field.props, showAllOptions: true },
        };
  return (
    <div className="min-w-0 flex-1 rounded-md border bg-muted/30 p-2">
      <Control field={temp} value={value} onChange={onChange} scene="condition" />
    </div>
  );
}

function ActionValueControl({
  field,
  value,
  onChange,
}: {
  field: DynamicFormField;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const Control = FIELD_REGISTRY[field.type].Control;
  const temp: DynamicFormField =
    field.type === "CUSTOM"
      ? { ...field, props: { ...field.props } }
      : {
          ...field,
          props: { ...field.props, showAllOptions: true },
        };
  return (
    <div className="rounded-md border bg-muted/30 p-2">
      <Control field={temp} value={value} onChange={onChange} scene="design-default" />
    </div>
  );
}

// 英文逗号分隔字符串数组输入：保留原始输入文本，避免输入逗号时被 filter(Boolean) 立刻吞掉。
function CommaListInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const normalized = value.join(",");
  const [text, setText] = useState(normalized);
  const [prevNormalized, setPrevNormalized] = useState(normalized);
  if (prevNormalized !== normalized) {
    setPrevNormalized(normalized);
    const parsedText = text
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .join(",");
    if (parsedText !== normalized) {
      setText(normalized);
    }
  }
  return (
    <Input
      value={text}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        onChange(
          raw
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
        );
      }}
      placeholder="多个值用英文逗号分隔"
      className="h-8 font-mono"
    />
  );
}

function OptionMultiSelect({
  options,
  value,
  onChange,
}: {
  options: DynamicFormOption[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = new Set(value);
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const toggle = (v: string, on: boolean) =>
    onChange(on ? [...value, v] : value.filter((x) => x !== v));

  useDismissOnOutside(open, rootRef, () => setOpen(false));

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-8 w-56 items-center gap-1 rounded-md border bg-background px-2 py-1 text-left text-sm"
      >
        <span className="flex flex-1 flex-wrap items-center gap-1">
          {value.length === 0 ? (
            <span className="text-muted-foreground">选值</span>
          ) : (
            value.map((v) => (
              <span key={v} className="inline-flex items-center gap-0.5 rounded bg-muted px-1 text-xs">
                {labelOf(v)}
                <span
                  role="button"
                  aria-label={`移除 ${labelOf(v)}`}
                  className="cursor-pointer text-muted-foreground hover:text-foreground"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(v, false);
                  }}
                >
                  <X className="h-3 w-3" />
                </span>
              </span>
            ))
          )}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 max-h-56 w-56 overflow-y-auto rounded-md border bg-popover p-1 shadow-md">
          {options.length === 0 ? (
            <p className="px-2 py-1.5 text-xs text-muted-foreground">暂无可用选项</p>
          ) : (
            options.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted/50">
                <Checkbox
                  checked={selected.has(o.value)}
                  onCheckedChange={(c) => toggle(o.value, c === true)}
                />
                {o.label}
              </label>
            ))
          )}
        </div>
      )}
    </div>
  );
}

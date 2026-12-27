"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Eye, Plus, SlidersHorizontal, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { notifyApiError } from "@/lib/api";
import {
  getFieldDimensions,
  useDynamicFormFieldTypes,
} from "@/hooks/useDynamicFormFieldTypes";
import type {
  ComparableDimension,
  DynamicFormField,
  DynamicFormLinkageCondition,
  DynamicFormOption,
  FieldTypeDescriptor,
  ProcessGatewayConditionNode,
  ProcessGatewayConditionOperator,
} from "@/types";
import { COND_LABEL } from "@/app/console/form/dynamicForm-manager/_components/LinkageRuleEditor";
import { FIELD_REGISTRY, createField } from "@/app/console/form/dynamicForm-manager/_components/fields/registry";
import { OrgPicker } from "@/app/console/form/dynamicForm-manager/_components/fields/custom/OrgPicker";
import { UserPicker } from "@/app/console/form/dynamicForm-manager/_components/fields/custom/UserPicker";
import { toNumberArray } from "@/app/console/form/dynamicForm-manager/_components/fields/custom/OrgSelectorControl";
import { joinFieldPath, splitFieldPath } from "@/app/console/form/dynamicForm-manager/_components/linkage";
import {
  CONDITION_SOURCES,
  flattenFieldGroups,
  type ConditionFieldGroup,
  type ConditionFieldOption,
} from "./conditionSources";
import { ConditionFieldSelect } from "./ConditionFieldSelect";

// 网关出边自定义条件编辑器（conditionType=CUSTOM，edge.data.ruleTree）。
// 支持 CUSTOM 复合字段两级选择（字段 -> 子维度，落库 fieldKey = fieldId 或 fieldId.subKey），
// 运算符与条件值控件以 GET /dynamicForm/fieldTypes 的 comparableDimensions 为单一真相源。

type Operator = ProcessGatewayConditionOperator;
const NO_VALUE_OPS: Operator[] = ["EMPTY", "NOT_EMPTY"];
const SINGLE_ID_OPS: Operator[] = ["EQ", "NE"];
const WHOLE_DIM_SENTINEL = "__whole__";

function defaultDimensionOf(dims: ComparableDimension[]): ComparableDimension | undefined {
  return dims.find((d) => d.subKey !== "") ?? dims[0];
}

function newCondition(
  fields: ConditionFieldOption[],
  descriptors: FieldTypeDescriptor[],
): ProcessGatewayConditionNode {
  const first = fields[0];
  if (!first) return { nodeType: "CONDITION", category: "FORM_FIELD", operator: "EQ", value: "" };
  const dims = getFieldDimensions(first.field, descriptors);
  const dim = defaultDimensionOf(dims);
  const op = (dim?.operators[0] ?? "EQ") as Operator;
  return {
    nodeType: "CONDITION",
    category: "FORM_FIELD",
    fieldKey: joinFieldPath(first.key, dim?.subKey),
    operator: op,
    value: NO_VALUE_OPS.includes(op) ? undefined : "",
  };
}

function newGroup(): ProcessGatewayConditionNode {
  return { nodeType: "AND", children: [] };
}

export function GatewayConditionEditor({
  formId,
  formVersion,
  value,
  readOnly,
  onChange,
}: {
  formId: string;
  formVersion: string;
  value: ProcessGatewayConditionNode[];
  readOnly: boolean;
  onChange: (next: ProcessGatewayConditionNode[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [fieldGroups, setFieldGroups] = useState<ConditionFieldGroup[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const { descriptors } = useDynamicFormFieldTypes(open);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    CONDITION_SOURCES.FORM_FIELD({ formId, formVersion })
      .then((list) => !cancelled && setFieldGroups(list))
      .catch((err) => {
        if (cancelled) return;
        setLoadError(true);
        notifyApiError(err, "加载条件字段失败");
      });
    return () => {
      cancelled = true;
    };
  }, [open, formId, formVersion]);

  function openDialog() {
    setFieldGroups(null);
    setLoadError(false);
    setOpen(true);
  }

  const flat = flattenFieldGroups(fieldGroups ?? []);
  const root = value[0] ?? { nodeType: "AND" as const, children: [] };
  const condCount = (root.children ?? []).length;

  return (
    <>
      <Button type="button" variant="outline" size="sm" className="h-8 w-full justify-between text-xs" onClick={openDialog}>
        <span className="inline-flex items-center gap-1.5">
          {readOnly ? (
            <Eye className="size-3.5 text-brand" />
          ) : (
            <SlidersHorizontal className="size-3.5 text-brand" />
          )}
          {readOnly ? "查看条件" : "配置条件"}
        </span>
        <span
          className={cn(
            "rounded px-1.5 py-0.5 font-mono text-[10px] font-medium",
            condCount > 0 ? "bg-brand/10 text-brand" : "bg-muted text-muted-foreground",
          )}
        >
          {condCount > 0 ? `${condCount} 项` : "未配置"}
        </span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>自定义条件</DialogTitle>
            <DialogDescription>
              满足条件时走此分支。条件字段来自流程绑定的全局表单；AND/OR 组可嵌套子组。
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1">
            {loadError ? (
              <p className="rounded-md border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                条件字段加载失败，请关闭后重试
              </p>
            ) : fieldGroups === null ? (
              <p className="px-1 py-6 text-center text-xs text-muted-foreground">加载条件字段…</p>
            ) : flat.length === 0 ? (
              <p className="rounded-md border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                主表单暂无可配置字段
              </p>
            ) : (
              <div className="rounded-md border p-3">
                <GroupNode
                  node={root}
                  groups={fieldGroups}
                  flat={flat}
                  descriptors={descriptors}
                  depth={0}
                  readOnly={readOnly}
                  onChange={(newRoot) => onChange([newRoot])}
                />
              </div>
            )}
          </div>

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </>
  );
}

function GroupNode({
  node,
  groups,
  flat,
  descriptors,
  depth,
  readOnly,
  onChange,
  onRemove,
}: {
  node: ProcessGatewayConditionNode;
  groups: ConditionFieldGroup[];
  flat: ConditionFieldOption[];
  descriptors: FieldTypeDescriptor[];
  depth: number;
  readOnly: boolean;
  onChange: (n: ProcessGatewayConditionNode) => void;
  onRemove?: () => void;
}) {
  const children = node.children ?? [];
  const groupType = (node.nodeType === "OR" ? "OR" : "AND") as "AND" | "OR";

  const patchChild = (i: number, child: ProcessGatewayConditionNode) =>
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
          disabled={readOnly}
        >
          <SelectTrigger className="h-8 w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="AND">全部满足（AND）</SelectItem>
            <SelectItem value="OR">任一满足（OR）</SelectItem>
          </SelectContent>
        </Select>
        {onRemove && !readOnly && (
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
              key={`cond-${i}`}
              node={child}
              groups={groups}
              flat={flat}
              descriptors={descriptors}
              readOnly={readOnly}
              onChange={(n) => patchChild(i, n)}
              onRemove={() => removeChild(i)}
            />
          ) : (
            <GroupNode
              key={`group-${i}`}
              node={child}
              groups={groups}
              flat={flat}
              descriptors={descriptors}
              depth={depth + 1}
              readOnly={readOnly}
              onChange={(n) => patchChild(i, n)}
              onRemove={() => removeChild(i)}
            />
          ),
        )}
        {!readOnly && (
          <div className="flex gap-2 self-start">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onChange({ ...node, children: [...children, newCondition(flat, descriptors)] })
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
        )}
      </div>
    </div>
  );
}

// 单个条件行：字段（两级：字段 + 可选子维度）+ 运算符 + 比较值输入 + 删除。category 恒 FORM_FIELD。
function ConditionRow({
  node,
  groups,
  flat,
  descriptors,
  readOnly,
  onChange,
  onRemove,
}: {
  node: ProcessGatewayConditionNode;
  groups: ConditionFieldGroup[];
  flat: ConditionFieldOption[];
  descriptors: FieldTypeDescriptor[];
  readOnly: boolean;
  onChange: (n: ProcessGatewayConditionNode) => void;
  onRemove: () => void;
}) {
  const { rootFieldId, subKey } = splitFieldPath(node.fieldKey);
  const current = flat.find((f) => f.key === rootFieldId);
  const dims = getFieldDimensions(current?.field, descriptors);
  const currentDim = dims.find((d) => d.subKey === subKey) ?? dims[0];
  const avail = (currentDim?.operators ?? ["EQ", "NE", "EMPTY", "NOT_EMPTY"]) as Operator[];
  const op = (node.operator ?? avail[0] ?? "EQ") as Operator;
  const noVal = NO_VALUE_OPS.includes(op);

  function changeField(nextRootKey: string) {
    const nextField = flat.find((f) => f.key === nextRootKey)?.field;
    const nextDims = getFieldDimensions(nextField, descriptors);
    const nextDim = defaultDimensionOf(nextDims);
    const nextAvail = (nextDim?.operators ?? ["EQ", "NE", "EMPTY", "NOT_EMPTY"]) as Operator[];
    const nextOp = nextAvail.includes(op) ? op : nextAvail[0];
    onChange({
      ...node,
      fieldKey: joinFieldPath(nextRootKey, nextDim?.subKey),
      operator: nextOp,
      value: undefined,
    });
  }

  function changeSubKey(rawSub: string) {
    const nextSub = rawSub === WHOLE_DIM_SENTINEL ? "" : rawSub;
    const nextDim = dims.find((d) => d.subKey === nextSub) ?? dims[0];
    const nextAvail = (nextDim?.operators ?? ["EMPTY", "NOT_EMPTY"]) as Operator[];
    const nextOp = nextAvail.includes(op) ? op : nextAvail[0];
    onChange({
      ...node,
      fieldKey: joinFieldPath(rootFieldId, nextSub),
      operator: nextOp,
      value: undefined,
    });
  }

  function changeOperator(cd: Operator) {
    if (NO_VALUE_OPS.includes(cd)) {
      onChange({ ...node, operator: cd, value: undefined });
      return;
    }
    const vt = currentDim?.valueType;
    if (vt === "ORG_ID_LIST" || vt === "USER_ID_LIST") {
      const ids = toNumberArray(node.value);
      const nextVal = SINGLE_ID_OPS.includes(cd) ? ids[0] : ids;
      onChange({ ...node, operator: cd, value: nextVal });
      return;
    }
    if (
      (currentDim?.options?.length ?? 0) > 0 ||
      (current?.field?.type === "CUSTOM" && vt === "STRING")
    ) {
      const isMulti = cd === "IN" || cd === "NOT_IN";
      if (isMulti) {
        const nextVal = Array.isArray(node.value)
          ? node.value
          : typeof node.value === "string" && node.value
            ? [node.value]
            : [];
        onChange({ ...node, operator: cd, value: nextVal });
        return;
      }
      const nextVal = Array.isArray(node.value)
        ? (node.value[0] ?? "")
        : typeof node.value === "string"
          ? node.value
          : "";
      onChange({ ...node, operator: cd, value: nextVal });
      return;
    }
    onChange({ ...node, operator: cd });
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-md border bg-surface p-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <ConditionFieldSelect
          groups={groups}
          value={rootFieldId || undefined}
          disabled={readOnly}
          onChange={changeField}
        />
        {dims.length > 1 && (
          <Select
            value={currentDim?.subKey ? currentDim.subKey : WHOLE_DIM_SENTINEL}
            onValueChange={changeSubKey}
            disabled={readOnly}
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
          value={op}
          onValueChange={(v) => changeOperator(v as Operator)}
          disabled={readOnly}
        >
          <SelectTrigger className="h-8 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {avail.map((cd) => (
              <SelectItem key={cd} value={cd}>
                {COND_LABEL[cd as DynamicFormLinkageCondition] ?? cd}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!readOnly && (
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
        )}
      </div>
      {!noVal && (
        <ConditionValueInput
          field={current?.field}
          dimension={currentDim}
          operator={op}
          value={node.value}
          readOnly={readOnly}
          onChange={(v) => onChange({ ...node, value: v })}
        />
      )}
    </div>
  );
}

function ConditionValueInput({
  field,
  dimension,
  operator,
  value,
  readOnly,
  onChange,
}: {
  field?: DynamicFormField;
  dimension?: ComparableDimension;
  operator: Operator;
  value: unknown;
  readOnly: boolean;
  onChange: (v: unknown) => void;
}) {
  if (!field) return <Input value="" disabled placeholder="先选字段" className="h-8 w-44" />;

  if (dimension?.valueType === "ORG_ID_LIST") {
    const single = SINGLE_ID_OPS.includes(operator);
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
        disabled={readOnly}
        placeholder={single ? "选择目标部门" : "选择目标部门（可多选）"}
      />
    );
  }

  if (dimension?.valueType === "USER_ID_LIST") {
    const single = SINGLE_ID_OPS.includes(operator);
    const ids = toNumberArray(value);
    return (
      <UserPicker
        value={single ? ids.slice(0, 1) : ids}
        onChange={(next) => onChange(single ? next[0] : next)}
        multiple={!single}
        scopeType="ALL"
        showOrg
        relaxScope
        disabled={readOnly}
        placeholder={single ? "选择目标人员" : "选择目标人员（可多选）"}
      />
    );
  }

  // 维度自带固定枚举 options（如风险等级/经营状态）：EQ/NE 单选下拉，IN/NOT_IN 标签多选。
  if (dimension?.options && dimension.options.length > 0) {
    if (operator === "IN" || operator === "NOT_IN") {
      return (
        <OptionMultiSelect
          options={dimension.options}
          value={Array.isArray(value) ? (value as string[]) : []}
          readOnly={readOnly}
          onChange={onChange}
        />
      );
    }
    return (
      <Select
        value={typeof value === "string" ? value : ""}
        onValueChange={onChange}
        disabled={readOnly}
      >
        <SelectTrigger className="h-8 w-full">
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
        disabled={readOnly}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(raw === "" ? undefined : Number(raw));
        }}
        placeholder={`输入${dimension.label}`}
        className="h-8 tabular-nums"
      />
    );
  }

  if (field.type === "CUSTOM" && dimension?.valueType === "STRING") {
    if (operator === "IN" || operator === "NOT_IN") {
      const arr = Array.isArray(value) ? (value as string[]) : [];
      return (
        <Input
          value={arr.join(",")}
          disabled={readOnly}
          onChange={(e) =>
            onChange(
              e.target.value
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean),
            )
          }
          placeholder="多个值用英文逗号分隔"
          className="h-8 font-mono"
        />
      );
    }
    return (
      <Input
        value={typeof value === "string" ? value : ""}
        disabled={readOnly}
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
        disabled={readOnly}
        onChange={(e) => onChange(e.target.value)}
        placeholder="输入比较值"
        className="h-8 font-mono"
      />
    );
  }

  if (operator === "IN" || operator === "NOT_IN") {
    if (field.type === "CASCADER" || field.type === "MULTICASCADER") {
      return <ConditionFieldControl field={field} value={value} readOnly={readOnly} onChange={onChange} multiCascader />;
    }
    if ((field.options?.length ?? 0) > 0) {
      return (
        <OptionMultiSelect
          options={field.options ?? []}
          value={Array.isArray(value) ? (value as string[]) : []}
          readOnly={readOnly}
          onChange={onChange}
        />
      );
    }
    const arr = Array.isArray(value) ? (value as string[]) : [];
    return (
      <Input
        value={arr.join(",")}
        disabled={readOnly}
        onChange={(e) => onChange(e.target.value.split(",").map((x) => x.trim()).filter(Boolean))}
        placeholder="多个值用英文逗号分隔"
        className="h-8 font-mono"
      />
    );
  }

  if (operator === "REGEX") {
    return (
      <Input
        value={typeof value === "string" ? value : ""}
        disabled={readOnly}
        onChange={(e) => onChange(e.target.value)}
        placeholder="^\\d+$"
        className="h-8 font-mono"
      />
    );
  }

  return <ConditionFieldControl field={field} value={value} readOnly={readOnly} onChange={onChange} />;
}

function ConditionFieldControl({
  field,
  value,
  readOnly,
  onChange,
  multiCascader = false,
}: {
  field: DynamicFormField;
  value: unknown;
  readOnly: boolean;
  onChange: (v: unknown) => void;
  multiCascader?: boolean;
}) {
  const type = multiCascader && field.type === "CASCADER" ? "MULTICASCADER" : field.type;
  const Control = FIELD_REGISTRY[type].Control;
  const temp: DynamicFormField =
    field.type === "CUSTOM"
      ? { ...field, props: { ...field.props } }
      : {
          ...createField(type, 0),
          ...field,
          type,
          fieldId: field.fieldId,
          props: { ...field.props, showAllOptions: true },
        };
  return (
    <div className="min-w-0 flex-1 rounded-md border bg-muted/30 p-2">
      <Control field={temp} value={value} onChange={onChange} disabled={readOnly} scene="condition" />
    </div>
  );
}

function OptionMultiSelect({
  options,
  value,
  readOnly,
  onChange,
}: {
  options: DynamicFormOption[];
  value: string[];
  readOnly: boolean;
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = new Set(value);
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const toggle = (v: string, on: boolean) =>
    onChange(on ? [...value, v] : value.filter((x) => x !== v));

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={readOnly}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 w-full items-center gap-1 overflow-hidden rounded-md border bg-background px-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex flex-1 flex-wrap items-center gap-1 truncate">
          {value.length === 0 ? (
            <span className="text-muted-foreground">选值</span>
          ) : (
            value.map((v) => (
              <span key={v} className="inline-flex items-center gap-0.5 rounded bg-muted px-1 text-xs">
                {labelOf(v)}
                {!readOnly && (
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
                )}
              </span>
            ))
          )}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </button>
      {open && !readOnly && (
        <div className="absolute left-0 top-full z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-md">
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

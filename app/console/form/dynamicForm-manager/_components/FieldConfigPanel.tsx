"use client";

import { useMemo, useState } from "react";
import { GitBranch, Pencil, Plus, Trash2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type {
  DynamicFormField,
  DynamicFormLinkageRule,
  DynamicFormOption,
  DynamicFormOptionMapping,
  DynamicFormOptionSource,
  DynamicFormTableColumn,
} from "@/types";
import { toast } from "sonner";
import { useDynamicFormFieldTypes } from "@/hooks/useDynamicFormFieldTypes";
import { cn, randomId } from "@/lib/utils";
import { FIELD_REGISTRY, getFieldTypeLabel } from "./fields/registry";
import { renderCustomFieldConfigPanel } from "./fields/custom/registry";
import { ruleReferencesField } from "./designer-state";
import { FieldTypeIcon, extractRuleTriggerFieldIds } from "./FieldTypeMeta";
import { ruleSummary } from "./LinkageRuleEditor";
import { useLinkageEntityLabels } from "./LinkagePanel";
import {
  CascaderInline,
  MultiCascaderInline,
  cascaderPathLabels,
} from "./fields/CascaderControl";
import { OptionsEditor } from "./OptionsEditor";

const SPAN_PRESETS = [4, 6, 8, 12, 16, 24] as const;

export interface RelatedLinkageHandlers {
  readOnly?: boolean;
  onOpenAll: () => void;
  onToggleRule: (index: number) => void;
  onEditRule: (index: number) => void;
  onCreateForField: (fieldId: string) => void;
}

// 表单设置检查器（方案 A1）：画布未选中字段时右栏显示此视图，消除冷空白。
export function FormMetaInspector({
  name,
  description,
  fieldCount,
  groupCount,
  ruleCount,
  readOnly = false,
  onChangeName,
  onChangeDescription,
  onOpenLinkage,
}: {
  name: string;
  description: string;
  fieldCount: number;
  groupCount: number;
  ruleCount: number;
  readOnly?: boolean;
  onChangeName: (v: string) => void;
  onChangeDescription: (v: string) => void;
  onOpenLinkage: () => void;
}) {
  return (
    <div className="space-y-4 p-3.5">
      <fieldset disabled={readOnly} className="min-w-0 space-y-4">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">表单名称</Label>
          <Input
            value={name}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="未命名表单"
            className="h-8 text-xs"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">表单说明</Label>
          <Textarea
            value={description}
            onChange={(e) => onChangeDescription(e.target.value)}
            placeholder={readOnly ? "暂无表单说明" : "描述该表单的用途与填写提示"}
            className="field-sizing-fixed h-20 resize-none text-xs"
          />
        </div>
      </fieldset>
      <div className="grid grid-cols-3 gap-2 rounded-lg border bg-background p-3 text-center">
        <div>
          <div className="text-base font-semibold tabular-nums text-foreground">{fieldCount}</div>
          <div className="text-[10px] text-muted-foreground">字段</div>
        </div>
        <div>
          <div className="text-base font-semibold tabular-nums text-foreground">{groupCount}</div>
          <div className="text-[10px] text-muted-foreground">分组</div>
        </div>
        <div>
          <div className="text-base font-semibold tabular-nums text-foreground">{ruleCount}</div>
          <div className="text-[10px] text-muted-foreground">联动</div>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full text-xs"
        onClick={onOpenLinkage}
      >
        <GitBranch className="size-3.5" />
        {readOnly ? "查看全部联动规则" : "管理全部联动规则"}
      </Button>
    </div>
  );
}

// 右侧配置面板（方案 A1 分节检查器）：按选中字段的 type 动态显示属性 + 选项 + 校验 + 可选关联联动。
// allFields = 全部字段（未分组 + 分组内），供远程选项 params 的「插入字段引用」下拉与关联联动摘要用。
// 保持 relatedLinkage 可选，确保字段模板与字段组合模板弹窗零破坏复用。
export function FieldConfigPanel({
  field,
  allFields = [],
  linkageRules = [],
  onChange,
  relatedLinkage,
  readOnly = false,
}: {
  field: DynamicFormField | null;
  allFields?: DynamicFormField[];
  linkageRules?: DynamicFormLinkageRule[];
  onChange: (patch: Partial<DynamicFormField>) => void;
  relatedLinkage?: RelatedLinkageHandlers;
  readOnly?: boolean;
}) {
  const { descriptors } = useDynamicFormFieldTypes();
  const hasRelatedLinkage = Boolean(relatedLinkage);
  const relatedRules = useMemo(
    () =>
      field && hasRelatedLinkage
        ? linkageRules
            .map((rule, index) => ({ rule, index }))
            .filter(({ rule }) => ruleReferencesField(rule, field.fieldId))
        : [],
    [field, hasRelatedLinkage, linkageRules],
  );
  const relatedRuleObjects = useMemo(() => relatedRules.map((x) => x.rule), [relatedRules]);
  const entityLabels = useLinkageEntityLabels(relatedRuleObjects, allFields, descriptors);
  if (!field) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-center text-sm text-muted-foreground">
        选中画布中的字段进行配置
      </div>
    );
  }
  const meta = FIELD_REGISTRY[field.type];
  const isCustom = field.type === "CUSTOM";
  const num = (v: string) => (v === "" ? undefined : Number(v));
  const isCascader = field.type === "CASCADER" || field.type === "MULTICASCADER";
  const isUpload = field.type === "UPLOAD";
  const isTable = field.type === "TABLE";
  const isDateRange = field.type === "DATERANGE";
  const showPlaceholder =
    meta?.hasPlaceholder ||
    (isCustom &&
      (field.customType === "ORG_SELECTOR" ||
        field.customType === "USER_SELECTOR" ||
        field.customType === "DEMO_COMPANY_CARD"));
  const checkStrictly = field.props?.checkStrictly === true;
  const span = field.span ?? 24;
  const hasValidation = Boolean(meta?.hasLength || meta?.hasMinMax || meta?.hasPattern);
  const hasDataSection = Boolean(
    isCustom || meta?.hasOptions || isCascader || isTable || isDateRange || isUpload,
  );

  return (
    <div className="h-full overflow-y-auto">
      <div className="divide-y divide-border/70">
        {/* 类型标识头 */}
        <div className="p-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand">
              <FieldTypeIcon type={field.type} customType={field.customType} className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-foreground">
                {getFieldTypeLabel(field, descriptors)}
              </div>
              <div className="truncate font-mono text-[11px] text-muted-foreground">
                {isCustom && field.customType ? `${field.type} · ${field.customType}` : field.type}
              </div>
            </div>
          </div>
        </div>

        <fieldset disabled={readOnly} className="min-w-0 divide-y divide-border/70">
        {/* 基础信息 */}
        <div className="space-y-3 p-3.5">
          <div className="text-[11px] font-medium text-muted-foreground">基础信息</div>
          <Field label="标题">
            <Input
              value={field.title}
              onChange={(e) => onChange({ title: e.target.value })}
              className="h-8 text-xs"
            />
          </Field>
          {showPlaceholder && (
            <Field label="占位提示">
              <Input
                value={field.placeholder ?? ""}
                onChange={(e) => onChange({ placeholder: e.target.value })}
                className="h-8 text-xs"
              />
            </Field>
          )}
          {!isCustom && (
            <Field label="默认值">
              <DefaultValueEditor field={field} onChange={(defaultValue) => onChange({ defaultValue })} />
            </Field>
          )}
        </div>

        {/* 布局与状态 */}
        <div className="space-y-3 p-3.5">
          <div className="text-[11px] font-medium text-muted-foreground">布局与状态</div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">栅格宽度</Label>
              <span className="font-mono text-xs tabular-nums text-foreground">{span}/24</span>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {SPAN_PRESETS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChange({ span: s })}
                  className={cn(
                    "rounded-md border py-1 font-mono text-[11px] transition-colors",
                    span === s
                      ? "border-brand bg-brand/10 font-semibold text-brand"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            <Slider
              value={[span]}
              min={1}
              max={24}
              step={1}
              onValueChange={([v]) => onChange({ span: v })}
            />
          </div>
          <div className="flex items-center justify-between pt-0.5">
            <Label className="text-xs text-foreground/85">必填字段</Label>
            <Switch
              checked={field.required === "1"}
              onCheckedChange={(c) => onChange({ required: c ? "1" : "0" })}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <Label className="text-xs text-foreground/85">默认显示</Label>
              {field.visible === false && (
                <span className="text-[10px] text-muted-foreground">隐藏（可被联动显示）</span>
              )}
            </div>
            <Switch
              checked={field.visible !== false}
              onCheckedChange={(c) => onChange({ visible: c })}
            />
          </div>
        </div>

        {/* 数据与选项 / 类型专属属性 */}
        {hasDataSection && (
          <div className="space-y-3 p-3.5">
            <div className="text-[11px] font-medium text-muted-foreground">数据与选项</div>
            {isCustom && renderCustomFieldConfigPanel({ field, onChange })}

            {meta?.hasOptions && (
              <Field label={isCascader ? "选项（可嵌套子级）" : "选项"}>
                <OptionsDialog
                  cascade={isCascader}
                  field={field}
                  allFields={allFields}
                  linkageRules={linkageRules}
                  onChange={onChange}
                />
              </Field>
            )}

            {isCascader && (
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col">
                  <Label className="text-xs text-foreground/85">任选层级</Label>
                  <span className="text-[10px] text-muted-foreground">
                    {checkStrictly ? "可选任意层级" : "仅可选叶子节点"}
                  </span>
                </div>
                <Switch
                  checked={checkStrictly}
                  onCheckedChange={(c) => onChange({ props: { ...field.props, checkStrictly: c } })}
                />
              </div>
            )}

            {isTable && (
              <Field label="表格列">
                <TableColumnsDialog
                  columns={field.columns ?? []}
                  onChange={(columns) => onChange({ columns })}
                />
              </Field>
            )}

            {isDateRange && (
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col">
                  <Label className="text-xs text-foreground/85">包含时间</Label>
                  <span className="text-[10px] text-muted-foreground">
                    {field.props?.withTime === true ? "精确到时分" : "仅日期"}
                  </span>
                </div>
                <Switch
                  checked={field.props?.withTime === true}
                  onCheckedChange={(c) => onChange({ props: { ...field.props, withTime: c } })}
                />
              </div>
            )}

            {isUpload && (
              <Field label="最大上传数量">
                <Input
                  type="number"
                  min={1}
                  value={field.max ?? 1}
                  onChange={(e) => onChange({ max: Math.max(1, Number(e.target.value) || 1) })}
                  className="h-8 text-xs"
                />
              </Field>
            )}
          </div>
        )}

        {/* 校验 */}
        {hasValidation && (
          <div className="space-y-3 p-3.5">
            <div className="text-[11px] font-medium text-muted-foreground">校验</div>
            {meta?.hasLength && (
              <div className="grid grid-cols-2 gap-2">
                <Field label="最小长度">
                  <Input
                    type="number"
                    value={field.minLength ?? ""}
                    onChange={(e) => onChange({ minLength: num(e.target.value) })}
                    className="h-8 text-xs"
                  />
                </Field>
                <Field label="最大长度">
                  <Input
                    type="number"
                    value={field.maxLength ?? ""}
                    onChange={(e) => onChange({ maxLength: num(e.target.value) })}
                    className="h-8 text-xs"
                  />
                </Field>
              </div>
            )}

            {meta?.hasMinMax && (
              <div className="grid grid-cols-2 gap-2">
                <Field label="最小值">
                  <Input
                    type="number"
                    value={field.min ?? ""}
                    onChange={(e) => onChange({ min: num(e.target.value) })}
                    className="h-8 text-xs"
                  />
                </Field>
                <Field label="最大值">
                  <Input
                    type="number"
                    value={field.max ?? ""}
                    onChange={(e) => onChange({ max: num(e.target.value) })}
                    className="h-8 text-xs"
                  />
                </Field>
              </div>
            )}

            {meta?.hasPattern && (
              <>
                <Field label="正则校验">
                  <Input
                    value={field.pattern ?? ""}
                    onChange={(e) => onChange({ pattern: e.target.value })}
                    placeholder="^\\d+$"
                    className="h-8 font-mono text-xs"
                  />
                </Field>
                <Field label="校验失败提示">
                  <Input
                    value={field.patternTips ?? ""}
                    onChange={(e) => onChange({ patternTips: e.target.value })}
                    className="h-8 text-xs"
                  />
                </Field>
              </>
            )}
          </div>
        )}

        </fieldset>

        {/* 上下文关联联动（方案 A1：不再与字段配置割裂成两个 Tab；置于 fieldset 外确保只读态可点击查看全部） */}
        {relatedLinkage && (
          <div className="space-y-2.5 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <GitBranch className="size-3.5 text-brand" />
                关联联动（{relatedRules.length}）
              </span>
              <button
                type="button"
                onClick={relatedLinkage.onOpenAll}
                className="text-[11px] font-medium text-brand hover:underline"
              >
                {relatedLinkage.readOnly ? "查看全部" : "管理全部"}
              </button>
            </div>

            {relatedRules.length === 0 ? (
              <p className="rounded-md border border-dashed px-2.5 py-2.5 text-[11px] text-muted-foreground">
                当前字段暂未参与任何联动规则。
              </p>
            ) : (
              <div className="space-y-1.5">
                {relatedRules.map(({ rule, index }) => {
                  const isTrigger = extractRuleTriggerFieldIds(rule).has(field.fieldId);
                  return (
                    <div
                      key={rule.id ?? index}
                      className={cn(
                        "rounded-md border bg-background px-2.5 py-2 text-[11px] transition-colors hover:border-brand/40",
                        !rule.enable && "opacity-60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "rounded px-1 py-0.5 text-[10px] font-medium",
                            isTrigger ? "bg-info/12 text-info" : "bg-brand/12 text-brand",
                          )}
                        >
                          {isTrigger ? "作为触发" : "作为目标"}
                        </span>
                        <Switch
                          checked={rule.enable}
                          disabled={relatedLinkage.readOnly}
                          onCheckedChange={() => relatedLinkage.onToggleRule(index)}
                          aria-label="启停联动规则"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={relatedLinkage.readOnly}
                        onClick={() => relatedLinkage.onEditRule(index)}
                        className="mt-1 block w-full text-left disabled:cursor-default"
                      >
                        <div className="truncate font-medium text-foreground">
                          {rule.name || "未命名规则"}
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-muted-foreground">
                          {ruleSummary(rule, allFields, descriptors, entityLabels)}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {!relatedLinkage.readOnly && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 w-full text-[11px]"
                onClick={() => relatedLinkage.onCreateForField(field.fieldId)}
              >
                <Plus className="size-3" />
                以此字段创建联动
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

// 默认值编辑器：复用该字段类型的真实控件（registry.Control）编辑 defaultValue。
// 选项类（SELECT/RADIO/CHECKBOX/MULTISELECT）需先配 options，否则提示先加选项。
function DefaultValueEditor({
  field,
  onChange,
}: {
  field: DynamicFormField;
  onChange: (defaultValue: unknown) => void;
}) {
  const meta = FIELD_REGISTRY[field.type];
  // 上传默认值无意义（设计器里传文件做默认不合理）。
  if (field.type === "UPLOAD") {
    return (
      <p className="rounded-md border border-dashed px-2 py-1.5 text-xs text-muted-foreground">
        上传字段不支持默认值
      </p>
    );
  }
  // 动态表格默认值无意义（设计器里预填表格行不合理）。
  if (field.type === "TABLE") {
    return (
      <p className="rounded-md border border-dashed px-2 py-1.5 text-xs text-muted-foreground">
        动态表格不支持默认值
      </p>
    );
  }
  // API 远程数据源（跟随数据源类型）：设计态拉不到远程选项 -> 恒显只读提示，不给设默认值。
  if (meta.hasOptions && field.optionSource?.type === "API") {
    return (
      <p className="rounded-md border border-dashed px-2 py-1.5 text-xs text-muted-foreground">
        远程选项运行时拉取，默认值在预览/填表时按远程选项选值
      </p>
    );
  }
  if (meta.hasOptions && (field.options ?? []).length === 0) {
    return (
      <p className="rounded-md border border-dashed px-2 py-1.5 text-xs text-muted-foreground">
        先在下方「选项」里添加选项，再设默认值
      </p>
    );
  }
  // 级联默认值：下拉在窄面板会被裁剪、层级多显示不全 -> 改「按钮 + 宽 Dialog 内联级联面板」。
  if (field.type === "CASCADER" || field.type === "MULTICASCADER") {
    return <CascaderDefaultEditor field={field} onChange={onChange} />;
  }
  const Control = meta.Control;
  return (
    <div className="rounded-md border bg-muted/30 p-2">
      <Control field={field} value={field.defaultValue} onChange={onChange} />
    </div>
  );
}

// 级联默认值编辑器：窄面板放不下多层级联下拉，用宽 Dialog 平铺面板编辑（横向可滚动）。
function CascaderDefaultEditor({
  field,
  onChange,
}: {
  field: DynamicFormField;
  onChange: (defaultValue: unknown) => void;
}) {
  const [open, setOpen] = useState(false);
  const options = field.options ?? [];
  const multi = field.type === "MULTICASCADER";
  const paths: string[][] = multi
    ? Array.isArray(field.defaultValue)
      ? (field.defaultValue as string[][])
      : []
    : Array.isArray(field.defaultValue) && field.defaultValue.length
      ? [field.defaultValue as string[]]
      : [];
  const summary = paths.length
    ? paths.map((p) => cascaderPathLabels(options, p)).join("、")
    : "";

  return (
    <>
      <Button variant="outline" size="sm" className="w-full justify-between" onClick={() => setOpen(true)}>
        <span className={cn("truncate", !summary && "text-muted-foreground")}>
          {summary || "选择默认值"}
        </span>
        <Pencil className="h-3.5 w-3.5 shrink-0" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>默认值（{field.title || "级联"}）</DialogTitle>
          </DialogHeader>
          {multi ? (
            <MultiCascaderInline field={field} value={field.defaultValue} onChange={onChange} />
          ) : (
            <CascaderInline field={field} value={field.defaultValue} onChange={onChange} />
          )}
          <DialogFooter>
            {paths.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange(multi ? [] : undefined)}
              >
                清除
              </Button>
            )}
            <Button size="sm" onClick={() => setOpen(false)}>
              完成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// 码表选项预设的固定 url（摘要文案与预设识别都靠它判断）。
const CODE_TABLE_OPTIONS_URL = "/code-table/options";

// 选项编辑弹窗：窄面板内联编辑拥挤，单开宽 Dialog 全宽配置。
// 顶部「数据来源」切换：STATIC=手动选项（OptionsEditor，cascade 支持嵌套子级）；API=远程拉取配置。
// STATIC 选项编辑即时应用；API 配置用 draft 暂存，点「确定」才应用。
// optionSource 实质变化（切换 / API 配置改）若涉及联动规则 -> 二级确认：确认=应用+清规则，取消=还原。
function OptionsDialog({
  cascade,
  field,
  allFields,
  linkageRules,
  onChange,
}: {
  cascade?: boolean;
  field: DynamicFormField;
  allFields: DynamicFormField[];
  linkageRules: DynamicFormLinkageRule[];
  onChange: (patch: Partial<DynamicFormField>) => void;
}) {
  const [open, setOpen] = useState(false);
  const options = field.options ?? [];
  const source = field.optionSource;
  const isApi = source?.type === "API";

  // API 配置暂存 draft：编辑期不即时应用，确定时统一应用（必要时确认清规则）。
  const [draft, setDraft] = useState<DynamicFormOptionSource | undefined>(source);
  // draft 重置签名：弹窗开关 或 field.optionSource 变化（切换即时应用后）时重置 draft。
  const draftSig = JSON.stringify(source) + (open ? "|1" : "|0");
  const [initSig, setInitSig] = useState(draftSig);
  if (draftSig !== initSig) {
    setInitSig(draftSig);
    setDraft(open ? source : undefined);
  }

  // 待确认的数据源变更（切换 / API 配置确定）：有涉及规则时弹二级确认。
  const [pending, setPending] = useState<{
    source: DynamicFormOptionSource | undefined;
    count: number;
    closeOnConfirm: boolean;
  } | null>(null);

  function countReferencing(): number {
    return linkageRules.filter((r) => ruleReferencesField(r, field.fieldId)).length;
  }

  // 统计叶子节点数（摘要用）。
  function countLeaf(list: DynamicFormOption[]): number {
    return list.reduce(
      (acc, o) => acc + (o.children?.length ? countLeaf(o.children) : 1),
      0,
    );
  }

  // 摘要按钮文案：API 显示远程来源，STATIC 显示选项个数。
  let summary: string;
  if (isApi) {
    const code = source?.params?.code;
    summary =
      source?.url === CODE_TABLE_OPTIONS_URL
        ? `码表：${typeof code === "string" && code ? code : "未配置"}`
        : `远程：${source?.url || "未配置"}`;
  } else {
    summary = cascade
      ? options.length
        ? `${options.length} 个根选项 / ${countLeaf(options)} 个叶子`
        : "配置级联选项"
      : options.length
        ? `${options.length} 个选项`
        : "配置选项";
  }

  // 切换数据来源（即时）：同类型不重复；有涉及规则先弹确认（确认后 updateField 清规则），无规则直接切。
  function switchSource(v: string) {
    if (!v) return; // 单选 ToggleGroup 点已选项回空串，忽略
    const nextType = v === "API";
    if (nextType === isApi) return; // 同类型不重复
    // 切到 API 默认填码表预设（GET + $.data），用户只需补 code；切到 STATIC 清空 optionSource。
    const newSource: DynamicFormOptionSource | undefined = nextType
      ? { type: "API", url: CODE_TABLE_OPTIONS_URL, method: "GET", params: { code: "" }, mapping: { listPath: "$.data" } }
      : undefined;
    const count = countReferencing();
    if (count > 0) {
      setPending({ source: newSource, count, closeOnConfirm: false });
    } else {
      onChange({ optionSource: newSource });
    }
  }

  // 局部更新 draft（保持 type:"API"，未配置的键给默认）。
  function setDraftSource(patch: Partial<Omit<DynamicFormOptionSource, "type">>) {
    setDraft((d) => ({
      type: "API",
      url: d?.url ?? "",
      method: d?.method ?? "POST",
      params: d?.params ?? {},
      mapping: d?.mapping ?? {},
      ...patch,
    }));
  }

  const draftUrlInvalid = Boolean(
    draft?.url && (!draft.url.startsWith("/") || draft.url.includes("://")),
  );

  // 确定（API 配置）：拦截非法地址；draft 实质变了 -> 有涉及规则弹确认，否则直接应用 + 关闭。
  function applyDraft() {
    if (draftUrlInvalid) {
      toast.error("远程地址需以 / 开头的站内相对路径，且不能包含 ://");
      return;
    }
    const changed = JSON.stringify(draft) !== JSON.stringify(source);
    if (!changed) {
      setOpen(false);
      return;
    }
    const count = countReferencing();
    if (count > 0) {
      setPending({ source: draft, count, closeOnConfirm: true });
    } else {
      onChange({ optionSource: draft });
      setOpen(false);
    }
  }

  // 确认待定变更：应用（updateField 清规则）+ 按需关闭。
  function confirmPending() {
    if (!pending) return;
    onChange({ optionSource: pending.source });
    if (pending.closeOnConfirm) setOpen(false);
    setPending(null);
  }

  return (
    <>
      <Button variant="outline" size="sm" className="w-full justify-between" onClick={() => setOpen(true)}>
        <span className="truncate text-muted-foreground">{summary}</span>
        <Pencil className="h-3.5 w-3.5 shrink-0" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{cascade ? "级联选项" : "选项"}</DialogTitle>
          </DialogHeader>

          {/* 数据来源切换：STATIC 手动 / API 远程 */}
          <div className="flex items-center gap-3">
            <Label className="text-xs text-muted-foreground">数据来源</Label>
            <ToggleGroup
              type="single"
              size="sm"
              variant="outline"
              value={isApi ? "API" : "STATIC"}
              onValueChange={switchSource}
            >
              <ToggleGroupItem value="STATIC">手动选项</ToggleGroupItem>
              <ToggleGroupItem value="API">远程</ToggleGroupItem>
            </ToggleGroup>
          </div>

          {isApi ? (
            <ApiSourceForm
              source={draft ?? { type: "API" }}
              onChange={setDraftSource}
              // 字段引用下拉排除自身（引用自己无意义）
              otherFields={allFields.filter((f) => f.fieldId !== field.fieldId)}
            />
          ) : (
            <OptionsEditor
              options={options}
              onChange={(opts) => onChange({ options: opts })}
              cascade={cascade}
            />
          )}

          {isApi && (
            <p className="text-xs text-muted-foreground">
              远程选项运行时拉取，以此为准；接口异常显「数据源异常」，空列表显「暂无可用选项」
            </p>
          )}

          <DialogFooter>
            {isApi ? (
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>取消</Button>
                <Button onClick={applyDraft} disabled={draftUrlInvalid}>确定</Button>
              </>
            ) : (
              <Button variant="outline" onClick={() => setOpen(false)}>关闭</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 二级确认：数据源变更将清空涉及该字段的联动规则 */}
      <AlertDialog open={pending !== null} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>数据源变更</AlertDialogTitle>
            <AlertDialogDescription>
              数据源变更将清空 {pending?.count ?? 0} 条相关联动规则，是否继续？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPending(null)}>取消</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPending}>确认</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// API 远程选项配置表单：预设 / url / method / params（支持 ${fieldId} 字段引用）/ mapping。
function ApiSourceForm({
  source,
  otherFields,
  onChange,
}: {
  source: DynamicFormOptionSource;
  otherFields: DynamicFormField[];
  onChange: (patch: Partial<Omit<DynamicFormOptionSource, "type">>) => void;
}) {
  const url = source.url ?? "";
  const method = source.method ?? "POST";
  const mapping = source.mapping ?? {};
  // 预设识别：url 命中码表固定地址即「码表选项」，否则「自定义」。
  const preset = url === CODE_TABLE_OPTIONS_URL ? "codeTable" : "custom";
  // url 校验：必须 / 开头的站内相对路径（不含 ://，禁外部绝对地址）；空值不提示（未配置态）。
  const urlInvalid = url !== "" && (!url.startsWith("/") || url.includes("://"));

  // 本地维护带稳定 id 的参数行：编辑 key 经过与其他行重名的中间态时不会覆写删除已有行。
  const [paramRows, setParamRows] = useState<{ id: string; key: string; value: string }[]>(() =>
    Object.entries(source.params ?? {}).map(([key, value]) => ({
      id: randomId(),
      key,
      value: value == null ? "" : String(value),
    })),
  );

  function commitRows(rows: { id: string; key: string; value: string }[]) {
    setParamRows(rows);
    const params: Record<string, unknown> = {};
    for (const r of rows) {
      if (r.key !== "") params[r.key] = r.value;
    }
    onChange({ params });
  }

  function applyPreset(p: string) {
    if (p === "codeTable") {
      // 码表选项：GET /code-table/options?code=，响应列表在 data 字段下（listPath=$.data），用户补 code。
      setParamRows([{ id: randomId(), key: "code", value: "" }]);
      onChange({
        url: CODE_TABLE_OPTIONS_URL,
        method: "GET",
        params: { code: "" },
        mapping: { listPath: "$.data" },
      });
    } else {
      setParamRows([]);
      onChange({ url: "", method: "POST", params: {}, mapping: {} });
    }
  }

  function updateParam(id: string, patch: Partial<{ key: string; value: string }>) {
    commitRows(paramRows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }
  function removeParam(id: string) {
    commitRows(paramRows.filter((r) => r.id !== id));
  }
  function addParam() {
    const used = new Set(paramRows.map((r) => r.key));
    let n = paramRows.length + 1;
    while (used.has(`param${n}`)) n += 1;
    commitRows([...paramRows, { id: randomId(), key: `param${n}`, value: "" }]);
  }

  // mapping 局部更新：空串转 undefined（留空走默认 label/value/children）。
  function setMapping(patch: Partial<DynamicFormOptionMapping>) {
    const next: DynamicFormOptionMapping = { ...mapping, ...patch };
    for (const k of ["listPath", "labelPath", "valuePath", "childrenPath"] as const) {
      if (next[k] === "") next[k] = undefined;
    }
    onChange({ mapping: next });
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border p-3">
      {/* 预设：码表选项 = 固定 /code-table/options，自定义 = 全手填 */}
      <div className="flex items-center gap-2">
        <Label className="w-14 shrink-0 text-xs text-muted-foreground">预设</Label>
        <Select value={preset} onValueChange={applyPreset}>
          <SelectTrigger className="h-8 flex-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="codeTable">码表选项</SelectItem>
            <SelectItem value="custom">自定义</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* url + method */}
      <div className="flex items-start gap-2">
        <Label className="w-14 shrink-0 pt-2 text-xs text-muted-foreground">地址</Label>
        <div className="flex flex-1 flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <Input
              value={url}
              onChange={(e) => onChange({ url: e.target.value })}
              placeholder="/code-table/options"
              aria-invalid={urlInvalid}
              className={cn("h-8 flex-1 font-mono", urlInvalid && "border-destructive")}
            />
            <Select value={method} onValueChange={(m) => onChange({ method: m as "GET" | "POST" })}>
              <SelectTrigger className="h-8 w-24 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="POST">POST</SelectItem>
                <SelectItem value="GET">GET</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {urlInvalid && (
            <p className="text-xs text-destructive">地址需以 / 开头的站内相对路径，且不能包含 ://</p>
          )}
        </div>
      </div>

      {/* params 键值对编辑器：value 支持 ${fieldId} 占位，可下拉插入其他字段引用 */}
      <div className="flex items-start gap-2">
        <Label className="w-14 shrink-0 pt-2 text-xs text-muted-foreground">参数</Label>
        <div className="flex flex-1 flex-col gap-1.5">
          {paramRows.map((r) => (
            <div key={r.id} className="flex items-center gap-1.5">
              <Input
                value={r.key}
                onChange={(e) => updateParam(r.id, { key: e.target.value })}
                placeholder="参数名"
                className="h-8 w-28 shrink-0 font-mono"
              />
              <Input
                value={r.value}
                onChange={(e) => updateParam(r.id, { value: e.target.value })}
                placeholder="值，支持 ${fieldId}"
                className="h-8 min-w-0 flex-1 font-mono"
              />
              <FieldRefSelect
                fields={otherFields}
                onPick={(fid) => updateParam(r.id, { value: `${r.value}\${${fid}}` })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => removeParam(r.id)}
                aria-label="删除参数"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addParam} className="self-start">
            <Plus className="h-3.5 w-3.5" />
            添加参数
          </Button>
          {paramRows.length === 0 && (
            <p className="text-xs text-muted-foreground">无请求参数。</p>
          )}
        </div>
      </div>

      {/* mapping：响应字段映射，留空走默认 label/value/children */}
      <div className="flex items-start gap-2">
        <Label className="w-14 shrink-0 pt-2 text-xs text-muted-foreground">映射</Label>
        <div className="grid flex-1 grid-cols-2 gap-1.5">
          <Input
            value={mapping.listPath ?? ""}
            onChange={(e) => setMapping({ listPath: e.target.value })}
            placeholder="$"
            className="h-8 font-mono"
          />
          <Input
            value={mapping.labelPath ?? ""}
            onChange={(e) => setMapping({ labelPath: e.target.value })}
            placeholder="label"
            className="h-8 font-mono"
          />
          <Input
            value={mapping.valuePath ?? ""}
            onChange={(e) => setMapping({ valuePath: e.target.value })}
            placeholder="value"
            className="h-8 font-mono"
          />
          <Input
            value={mapping.childrenPath ?? ""}
            onChange={(e) => setMapping({ childrenPath: e.target.value })}
            placeholder="children"
            className="h-8 font-mono"
          />
        </div>
      </div>
      <p className="pl-16 text-xs text-muted-foreground">
        依次为列表路径 / 标签 / 值 / 子级字段；$ 为根，$.data 取 data 字段，留空用默认。
      </p>
    </div>
  );
}

// 插入字段引用下拉：列出其他字段 title，选中回调 fieldId（由调用方拼 ${fieldId}）。
// 选完立即复位回占位，可反复插入；值本身不进 Select（value 恒为 ""）。
function FieldRefSelect({
  fields,
  onPick,
}: {
  fields: DynamicFormField[];
  onPick: (fieldId: string) => void;
}) {
  const [v, setV] = useState("");
  return (
    <Select
      value={v}
      onValueChange={(fid) => {
        if (fid === "__none__") return;
        onPick(fid);
        setV(""); // 复位，允许连续插入同一个字段
      }}
    >
      <SelectTrigger className="h-8 w-24 shrink-0" aria-label="插入字段引用">
        <SelectValue placeholder="插入引用" />
      </SelectTrigger>
      <SelectContent position="popper">
        {fields.length === 0 && (
          <SelectItem value="__none__" disabled>
            无其他字段
          </SelectItem>
        )}
        {fields.map((f) => (
          <SelectItem key={f.fieldId} value={f.fieldId}>
            {f.title || f.fieldId}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// 表格列编辑弹窗（TABLE 专属）：列 = {key, title} 列表。仿 OptionsDialog「按钮 + 宽 Dialog」壳。
// 列编辑走本地草稿、「完成」才提交——key 是存值键 & React key，重复/为空会撞单元格值，
// 校验（查重 + 非空）不通过时禁用「完成」并内联标红提示。
function TableColumnsDialog({
  columns,
  onChange,
}: {
  columns: DynamicFormTableColumn[];
  onChange: (columns: DynamicFormTableColumn[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DynamicFormTableColumn[]>([]);

  // 打开时快照当前列为草稿；取消（关闭）不提交。
  function openDialog() {
    setDraft(columns.map((c) => ({ ...c })));
    setOpen(true);
  }
  function update(i: number, patch: Partial<DynamicFormTableColumn>) {
    setDraft((d) => d.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  }
  function remove(i: number) {
    setDraft((d) => d.filter((_, idx) => idx !== i));
  }
  function add() {
    // key 用短 UUID 保证唯一（用户可改）；title 给可读默认值。
    setDraft((d) => [
      ...d,
      { key: `col_${randomId().slice(0, 6)}`, title: `列${d.length + 1}` },
    ]);
  }

  // key 查重：出现两次及以上的 key 集合。
  const dupKeys = new Set(
    draft.map((c) => c.key).filter((k, i, arr) => arr.indexOf(k) !== i),
  );
  const hasEmptyKey = draft.some((c) => c.key.trim() === "");
  const invalid = dupKeys.size > 0 || hasEmptyKey;

  const summary = columns.length ? `${columns.length} 列` : "配置表格列";

  return (
    <>
      <Button variant="outline" size="sm" className="w-full justify-between" onClick={openDialog}>
        <span className="text-muted-foreground">{summary}</span>
        <Pencil className="h-3.5 w-3.5" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>表格列</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            {draft.map((c, i) => {
              const dup = dupKeys.has(c.key);
              const empty = c.key.trim() === "";
              return (
                <div key={i} className="flex items-center gap-1.5">
                  <Input
                    value={c.key}
                    onChange={(e) => update(i, { key: e.target.value })}
                    placeholder="列标识 key"
                    aria-invalid={dup || empty}
                    className={cn("h-8 flex-1 font-mono", (dup || empty) && "border-destructive")}
                  />
                  <Input
                    value={c.title}
                    onChange={(e) => update(i, { title: e.target.value })}
                    placeholder="列名"
                    className="h-8 flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => remove(i)}
                    aria-label="删除列"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
            <Button type="button" variant="outline" size="sm" onClick={add} className="mt-0.5 self-start">
              <Plus className="h-3.5 w-3.5" />
              添加列
            </Button>
            {draft.length === 0 && (
              <p className="text-xs text-muted-foreground">还没有列，点上方按钮添加。</p>
            )}
            {dupKeys.size > 0 && (
              <p className="text-xs text-destructive">列标识 key 重复，请修改后再保存。</p>
            )}
            {hasEmptyKey && (
              <p className="text-xs text-destructive">列标识 key 不能为空。</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button
              size="sm"
              disabled={invalid}
              onClick={() => {
                onChange(draft);
                setOpen(false);
              }}
            >
              完成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

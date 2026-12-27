"use client";

import { format } from "date-fns";
import { CalendarIcon, ChevronDown, Star, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn, randomId } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { UploadControl } from "./UploadControl";
import { CascaderControl, MultiCascaderControl, visibleOptions } from "./CascaderControl";
import { MultiSelectControl } from "./MultiSelectControl";
import DateRangeControl from "./DateRangeControl";
import TableControl from "./TableControl";
import {
  getCustomFieldMeta,
  renderCustomFieldControl,
} from "./custom/registry";
import type { CustomFieldScene } from "./custom/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type {
  DynamicFormField,
  DynamicFormFieldType,
  DynamicFormOption,
  FieldTypeDescriptor,
} from "@/types";

// 字段控件：渲染一个可交互的真实表单控件（预览 + 默认值编辑 + 填报复用）。
// value/onChange 受控；disabled 用于只读展示；displayValue/formData/scene 供 CUSTOM 组件扩展使用。
export type FieldControlProps = {
  field: DynamicFormField;
  value: unknown;
  onChange: (v: unknown) => void;
  disabled?: boolean;
  displayValue?: unknown;
  formData?: Record<string, unknown>;
  scene?: CustomFieldScene;
};

// ---- 清空按钮（统一方案）----
// 原则：末尾位互斥——有值显 ×（点击清空），无值显 chevron，两者占同一位置（触发器右端）。
// × 常驻（预览在 Dialog 内，hover 不可靠）。
// Clearable 包外层：× 绝对定位 right-2（触发器最右端）。Radix Select 需同时隐藏其自带 chevron
// 并自绘「无值时的 chevron」（见 SelectControl）。原生 input（text/number/time）自带清除，不用此组件。
export function Clearable({
  show,
  onClear,
  children,
}: {
  show: boolean;
  onClear: () => void;
  children: ReactNode;
}) {
  return (
    <div className="relative w-full">
      {children}
      {show && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClear();
          }}
          aria-label="清空"
          className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

// ---- 通用小控件 ----

function toStr(v: unknown): string {
  return v == null ? "" : String(v);
}
function toNum(v: unknown): number | undefined {
  const n = Number(v);
  return v == null || v === "" || Number.isNaN(n) ? undefined : n;
}
function toArr(v: unknown): string[] {
  return Array.isArray(v) ? (v as string[]) : [];
}

function TextControl({ value, onChange, disabled, field }: FieldControlProps) {
  return (
    <Input
      data-df-control="input"
      value={toStr(value)}
      onChange={(e) => onChange(e.target.value)}
      placeholder={disabled ? "—" : field.placeholder}
      disabled={disabled}
      type={field.type === "NUMBER" ? "number" : "text"}
      maxLength={field.maxLength}
      className={cn(field.type === "NUMBER" && "font-mono tabular-nums")}
    />
  );
}

// 按本地时区解析 YYYY-MM-DD[ HH:mm[:ss]]，避免 new Date("YYYY-MM-DD") 按 UTC 解析在负时区偏 1 天。
export function parseLocalDate(str: string): Date | undefined {
  if (!str) return undefined;
  const [datePart, timePart] = str.split(/[ T]/);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!m) return undefined;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  if (!timePart) return new Date(y, mo, d);
  const tm = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timePart);
  if (!tm) return new Date(y, mo, d);
  return new Date(y, mo, d, Number(tm[1]), Number(tm[2]), tm[3] ? Number(tm[3]) : 0);
}

function TextareaControl({ value, onChange, disabled, field }: FieldControlProps) {
  return (
    <Textarea
      data-df-control="input"
      value={toStr(value)}
      onChange={(e) => onChange(e.target.value)}
      placeholder={disabled ? "—" : field.placeholder}
      disabled={disabled}
      maxLength={field.maxLength}
    />
  );
}

function SwitchControl({ value, onChange, disabled }: FieldControlProps) {
  return (
    <div className="flex h-9 items-center gap-2">
      <Switch
        checked={value === "1"}
        onCheckedChange={(c) => onChange(c ? "1" : "0")}
        disabled={disabled}
      />
      <span className="text-xs text-muted-foreground">
        {value === "1" ? "开启" : "关闭"}
      </span>
    </div>
  );
}

function SliderControl({ value, onChange, disabled, field }: FieldControlProps) {
  const v = toNum(value) ?? field.min ?? 0;
  return (
    <div className="flex h-9 items-center gap-3">
      <Slider
        value={[v]}
        min={field.min ?? 0}
        max={field.max ?? 100}
        step={1}
        onValueChange={([x]) => onChange(x)}
        disabled={disabled}
        className="flex-1"
      />
      <span className="w-10 text-right font-mono text-xs tabular-nums text-foreground">{v}</span>
    </div>
  );
}

function RateControl({ value, onChange, disabled, field }: FieldControlProps) {
  const v = toNum(value) ?? 0;
  const max = field.max ?? 5;
  return (
    <div className="flex h-9 items-center gap-1">
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          onClick={() => onChange(n)}
          className="text-muted-foreground transition-colors hover:text-brand disabled:pointer-events-none"
          aria-label={`${n} 星`}
        >
          <Star className={cn("size-4", n <= v && "fill-brand text-brand")} />
        </button>
      ))}
    </div>
  );
}

function ColorControl({ value, onChange, disabled }: FieldControlProps) {
  return (
    <div className="flex h-9 items-center gap-2">
      <input
        type="color"
        value={toStr(value) || "#000000"}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="h-9 w-12 cursor-pointer rounded-md border bg-background p-1 disabled:cursor-default"
      />
      <span className="font-mono text-xs tabular-nums text-foreground">{toStr(value) || "#000000"}</span>
    </div>
  );
}

// 渲染用选项：默认过滤 visible=false；field.props.showAllOptions（联动 VALUE 赋值）时列全部。
function renderOptions(field: DynamicFormField): DynamicFormOption[] {
  return field.props?.showAllOptions ? (field.options ?? []) : visibleOptions(field.options ?? []);
}

// 数据源状态占位（API 远程选项）：预览注入 props.__sourceError/__sourceLoading。
// 返回 null=正常渲染选项；否则返回「数据源异常/加载中」的占位节点。仅 props 显式为 true 才生效，
// 联动编辑器（showAllOptions）构造的临时字段不带这些 props -> 天然走正常分支、不受影响。
function sourceStatusNode(field: DynamicFormField): ReactNode | null {
  if (field.props?.__sourceError === true) {
    return <p className="text-xs text-muted-foreground">数据源异常</p>;
  }
  if (field.props?.__sourceLoading === true) {
    return <p className="text-xs text-muted-foreground">加载中…</p>;
  }
  return null;
}

function SelectControl({ value, onChange, disabled, field }: FieldControlProps) {
  const str = toStr(value);
  // 数据源异常：占位禁用（去兜底后远程失败即不可选）。
  if (field.props?.__sourceError === true) {
    return (
      <Button
        data-df-control="picker"
        variant="outline"
        disabled
        className="w-full justify-start font-normal text-muted-foreground"
      >
        数据源异常
      </Button>
    );
  }
  const loading = field.props?.__sourceLoading === true;
  const clearable = !disabled && !loading && str !== "";
  // 过滤空值选项，避免编辑选项临时清空 value 时触发 Radix SelectItem 报错。
  const opts = renderOptions(field).filter((o) => o.value !== "");
  return (
    <Clearable show={clearable} onClear={() => onChange(undefined)}>
      <Select value={str} onValueChange={onChange} disabled={disabled || loading}>
        {/* 末尾位互斥：可清空时由 Clearable 显 × 并隐藏 Radix 内置 chevron；否则直接展示内置 chevron。 */}
        <SelectTrigger
          data-df-control="picker"
          className={cn(
            "w-full [&>svg]:text-muted-foreground [&>svg]:opacity-85",
            (clearable || disabled) && "[&>svg]:hidden",
            clearable && "pr-7",
          )}
        >
          <SelectValue placeholder={disabled ? "—" : loading ? "加载中…" : (field.placeholder ?? "请选择")} />
        </SelectTrigger>
        {/* position=popper：锚定触发器正下方。默认 item-aligned 在仅禁用占位项（空选项）时对齐计算会跑飞到页面左上角。 */}
        <SelectContent position="popper">
          {opts.length === 0 ? (
            // 禁用 SelectItem 当占位（裸 <p> 会被 Radix 当 item 定位跑偏）。
            <SelectItem value="__empty__" disabled>
              暂无可用选项
            </SelectItem>
          ) : (
            opts.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
    </Clearable>
  );
}

function RadioControl({ value, onChange, disabled, field }: FieldControlProps) {
  const statusNode = sourceStatusNode(field);
  if (statusNode) return statusNode;
  const str = toStr(value);
  const allOpts = field.options ?? [];
  const opts = renderOptions(field);
  if (disabled) {
    const label = allOpts.find((o) => o.value === str)?.label ?? str;
    return (
      <div
        data-df-control="input"
        className="flex min-h-9 items-center gap-1.5 border-b border-transparent py-1.5 text-sm font-medium text-foreground"
      >
        {str ? (
          <>
            <span className="size-2 shrink-0 rounded-full bg-brand" aria-hidden />
            <span>{label}</span>
          </>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </div>
    );
  }
  if (opts.length === 0) {
    return <p className="text-xs text-muted-foreground">暂无可用选项</p>;
  }
  return (
    <RadioGroup
      value={str}
      onValueChange={onChange}
      className="flex flex-row flex-wrap items-center gap-2 pt-0.5"
    >
      {opts.map((o) => {
        const active = str === o.value;
        const id = `${field.fieldId}-${o.value}`;
        return (
          <Label
            key={o.value}
            htmlFor={id}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/30",
              active
                ? "border-brand/60 bg-brand/12 text-foreground ring-1 ring-brand/25"
                : "border-border bg-surface text-muted-foreground hover:border-foreground/25 hover:text-foreground",
            )}
          >
            <RadioGroupItem value={o.value} id={id} className="sr-only" />
            <span>{o.label}</span>
          </Label>
        );
      })}
    </RadioGroup>
  );
}

// 多选框（CHECKBOX）：value 是 string[]。平铺胶囊多选组，横向排列方便 span 布局。
function CheckboxControl({ value, onChange, disabled, field }: FieldControlProps) {
  const arr = toArr(value);
  const toggle = (v: string, on: boolean) =>
    onChange(on ? [...arr, v] : arr.filter((x) => x !== v));
  const statusNode = sourceStatusNode(field);
  if (statusNode) return statusNode;
  const allOpts = field.options ?? [];
  const opts = renderOptions(field);
  if (disabled) {
    return (
      <div
        data-df-control="input"
        className="flex min-h-9 flex-wrap items-center gap-1.5 border-b border-transparent py-1.5"
      >
        {arr.length > 0 ? (
          arr.map((v) => {
            const label = allOpts.find((o) => o.value === v)?.label ?? v;
            return (
              <span
                key={v}
                className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-foreground"
              >
                {label}
              </span>
            );
          })
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </div>
    );
  }
  if (opts.length === 0) {
    return <p className="text-xs text-muted-foreground">暂无可用选项</p>;
  }
  return (
    <div className="flex flex-row flex-wrap items-center gap-2 pt-0.5">
      {opts.map((o) => {
        const active = arr.includes(o.value);
        const id = `${field.fieldId}-${o.value}`;
        return (
          <Label
            key={o.value}
            htmlFor={id}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
              active
                ? "border-brand/55 bg-brand/10 text-foreground ring-1 ring-brand/20"
                : "border-border bg-surface text-muted-foreground hover:border-foreground/25 hover:text-foreground",
            )}
          >
            <Checkbox
              id={id}
              checked={active}
              onCheckedChange={(c) => toggle(o.value, c === true)}
              className="size-3.5"
            />
            <span>{o.label}</span>
          </Label>
        );
      })}
    </div>
  );
}

// 日期 / 日期时间：DatePicker。value 为字符串 YYYY-MM-DD（或带时间）。
function DateControl({ value, onChange, disabled, field }: FieldControlProps) {
  const withTime = field.type === "DATETIME";
  const str = toStr(value);
  const date = parseLocalDate(str);
  const [open, setOpen] = useState(false);
  return (
    <Clearable show={!disabled && str !== ""} onClear={() => onChange(undefined)}>
      <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          data-df-control="picker"
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start font-normal",
            !disabled && str !== "" && "pr-7",
            str ? "font-mono tabular-nums" : "text-muted-foreground",
          )}
        >
          <CalendarIcon className="mr-2 size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{str || (disabled ? "—" : field.placeholder || "选择日期")}</span>
          {!disabled && str === "" && (
            <ChevronDown className="df-chevron ml-auto size-4 shrink-0 text-muted-foreground" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(d) => {
            if (!d) return;
            const base = format(d, "yyyy-MM-dd");
            // 保留已输入的时间：Calendar onSelect 给的是当日 0 点 Date，
            // 直接 format(d,"HH:mm") 会把已选时间冲成 00:00。
            const keep = (withTime && str.includes(" ") ? str.split(" ")[1] : "") || "00:00";
            onChange(withTime ? `${base} ${keep}` : base);
            if (!withTime) setOpen(false);
          }}
        />
        {withTime && (
          <div className="border-t p-2">
            <Input
              type="time"
              value={str.includes(" ") ? str.split(" ")[1] : ""}
              onChange={(e) => {
                const base = str ? str.split(" ")[0] : format(new Date(), "yyyy-MM-dd");
                const time = e.target.value || "00:00";
                onChange(`${base} ${time}`);
              }}
              className="bg-background text-foreground dark:[color-scheme:dark]"
            />
          </div>
        )}
      </PopoverContent>
      </Popover>
    </Clearable>
  );
}

function TimeControl({ value, onChange, disabled }: FieldControlProps) {
  return (
    <Input
      data-df-control="input"
      type="time"
      value={toStr(value)}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      placeholder={disabled ? "—" : undefined}
      // 原生 time 选择器是浏览器控件，不吃 data-theme；补背景/文字色 + color-scheme 跟随明暗。
      className="bg-background font-mono tabular-nums text-foreground dark:[color-scheme:dark]"
    />
  );
}

function CustomControl(props: FieldControlProps) {
  return renderCustomFieldControl({
    field: props.field,
    value: props.value,
    onChange: props.onChange,
    displayValue: props.displayValue ?? props.field.displayValue,
    disabled: props.disabled,
    formData: props.formData,
    scene: props.scene,
  });
}

// ---- 注册表 ----

type FieldMeta = {
  type: DynamicFormFieldType;
  label: string;
  group: "基础" | "选择" | "日期时间" | "高级" | "自定义";
  // 新建字段时的默认属性。
  defaults: () => Partial<DynamicFormField>;
  Control: (p: FieldControlProps) => ReactNode;
  // 是否有 options / 长度校验 / 数值校验 / 正则（决定配置面板显示哪些项）。
  hasOptions?: boolean;
  hasLength?: boolean;
  hasMinMax?: boolean;
  hasPattern?: boolean;
  hasPlaceholder?: boolean;
};

export const FIELD_REGISTRY: Record<DynamicFormFieldType, FieldMeta> = {
  INPUT: {
    type: "INPUT",
    label: "单行文本",
    group: "基础",
    defaults: () => ({ placeholder: "请输入" }),
    Control: TextControl,
    hasLength: true,
    hasPattern: true,
    hasPlaceholder: true,
  },
  TEXTAREA: {
    type: "TEXTAREA",
    label: "多行文本",
    group: "基础",
    defaults: () => ({ placeholder: "请输入" }),
    Control: TextareaControl,
    hasLength: true,
    hasPattern: true,
    hasPlaceholder: true,
  },
  NUMBER: {
    type: "NUMBER",
    label: "数字",
    group: "基础",
    defaults: () => ({ placeholder: "请输入数字" }),
    Control: TextControl,
    hasMinMax: true,
    hasPlaceholder: true,
  },
  SWITCH: {
    type: "SWITCH",
    label: "开关",
    group: "基础",
    defaults: () => ({ defaultValue: "0" }),
    Control: SwitchControl,
  },
  SLIDER: {
    type: "SLIDER",
    label: "滑块",
    group: "高级",
    defaults: () => ({ min: 0, max: 100, defaultValue: 0 }),
    Control: SliderControl,
    hasMinMax: true,
  },
  RATE: {
    type: "RATE",
    label: "评分",
    group: "高级",
    defaults: () => ({ max: 5, defaultValue: 0 }),
    Control: RateControl,
    hasMinMax: true,
  },
  COLOR: {
    type: "COLOR",
    label: "颜色",
    group: "高级",
    defaults: () => ({ defaultValue: "#000000" }),
    Control: ColorControl,
  },
  SELECT: {
    type: "SELECT",
    label: "下拉单选",
    group: "选择",
    defaults: () => ({ placeholder: "请选择", options: [] }),
    Control: SelectControl,
    hasOptions: true,
    hasPlaceholder: true,
  },
  MULTISELECT: {
    type: "MULTISELECT",
    label: "下拉多选",
    group: "选择",
    defaults: () => ({ placeholder: "请选择", options: [], defaultValue: [] }),
    Control: MultiSelectControl, // 真正的下拉多选（收进下拉面板），区别于 CHECKBOX 的平铺 checkbox 组
    hasOptions: true,
    hasPlaceholder: true,
  },
  RADIO: {
    type: "RADIO",
    label: "单选框",
    group: "选择",
    defaults: () => ({ options: [] }),
    Control: RadioControl,
    hasOptions: true,
  },
  CHECKBOX: {
    type: "CHECKBOX",
    label: "多选框",
    group: "选择",
    defaults: () => ({ options: [], defaultValue: [] }),
    Control: CheckboxControl,
    hasOptions: true,
  },
  DATE: {
    type: "DATE",
    label: "日期",
    group: "日期时间",
    defaults: () => ({ placeholder: "选择日期" }),
    Control: DateControl,
    hasPlaceholder: true,
  },
  TIME: {
    type: "TIME",
    label: "时间",
    group: "日期时间",
    defaults: () => ({}),
    Control: TimeControl,
  },
  DATETIME: {
    type: "DATETIME",
    label: "日期时间",
    group: "日期时间",
    defaults: () => ({ placeholder: "选择日期时间" }),
    Control: DateControl,
    hasPlaceholder: true,
  },
  DATERANGE: {
    type: "DATERANGE",
    label: "日期范围",
    group: "日期时间",
    defaults: () => ({ props: { withTime: false } }),
    Control: DateRangeControl,
  },
  TABLE: {
    type: "TABLE",
    label: "动态表格",
    group: "高级",
    defaults: () => ({ columns: [] }),
    Control: TableControl,
  },
  UPLOAD: {
    type: "UPLOAD",
    label: "上传",
    group: "高级",
    defaults: () => ({ max: 1 }), // max = 最大上传数量
    Control: UploadControl,
  },
  CASCADER: {
    type: "CASCADER",
    label: "级联选择",
    group: "选择",
    defaults: () => ({ placeholder: "请选择", options: [] }),
    Control: CascaderControl,
    hasOptions: true,
    hasPlaceholder: true,
  },
  MULTICASCADER: {
    type: "MULTICASCADER",
    label: "级联多选",
    group: "选择",
    defaults: () => ({ placeholder: "请选择", options: [], defaultValue: [] }),
    Control: MultiCascaderControl,
    hasOptions: true,
    hasPlaceholder: true,
  },
  CUSTOM: {
    type: "CUSTOM",
    label: "自定义组件",
    group: "自定义",
    defaults: () => ({}),
    Control: CustomControl,
  },
};

export const FIELD_GROUPS: FieldMeta["group"][] = ["基础", "选择", "日期时间", "高级"];

// 按关键字过滤基础字段组与自定义组件列表（供设计器字段库与模板弹窗共用）。
export function filterFieldPalette(
  customDescriptors: FieldTypeDescriptor[],
  search: string,
): {
  basicGroups: { group: FieldMeta["group"]; items: FieldMeta[] }[];
  customItems: FieldTypeDescriptor[];
} {
  const kw = search.trim().toLowerCase();
  const basicGroups = FIELD_GROUPS.map((group) => {
    const items = Object.values(FIELD_REGISTRY).filter((m) => {
      if (m.group !== group) return false;
      if (!kw) return true;
      return (
        m.label.toLowerCase().includes(kw) ||
        m.type.toLowerCase().includes(kw) ||
        group.toLowerCase().includes(kw)
      );
    });
    return { group, items };
  }).filter((g) => g.items.length > 0);

  const customItems = kw
    ? customDescriptors.filter((d) => {
        const ct = (d.customType ?? "").toLowerCase();
        const label = (d.label ?? "").toLowerCase();
        return label.includes(kw) || ct.includes(kw) || "自定义".includes(kw);
      })
    : customDescriptors;

  return { basicGroups, customItems };
}

// 获取字段类型展示名称（CUSTOM 字段优先显示后端 descriptor.label 或本地注册表 label）。
export function getFieldTypeLabel(
  field: Pick<DynamicFormField, "type" | "customType">,
  descriptors?: FieldTypeDescriptor[],
): string {
  if (field.type === "CUSTOM") {
    const desc = descriptors?.find(
      (d) => d.type === "CUSTOM" && d.customType === field.customType,
    );
    return desc?.label || getCustomFieldMeta(field.customType)?.label || field.customType || "自定义组件";
  }
  return FIELD_REGISTRY[field.type]?.label ?? field.type;
}

// 新建字段：给 fieldId + 类型默认属性。
export function createField(type: DynamicFormFieldType, sort: number): DynamicFormField {
  const meta = FIELD_REGISTRY[type];
  return {
    fieldId: randomId(),
    title: meta.label,
    type,
    required: "0",
    span: 24,
    sort,
    ...meta.defaults(),
  };
}

"use client";

import {
  AlignLeft,
  Building2,
  Calendar,
  CalendarClock,
  CalendarRange,
  CheckSquare,
  ChevronDown,
  CircleDot,
  Clock,
  GitFork,
  Hash,
  ListChecks,
  Palette,
  Puzzle,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  Table2,
  ToggleLeft,
  Type,
  Upload,
  UserRoundCheck,
  Users,
} from "lucide-react";
import { closestCenter, pointerWithin, type CollisionDetection, type Modifier } from "@dnd-kit/core";
import { getEventCoordinates } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type {
  DynamicFormField,
  DynamicFormFieldType,
  DynamicFormLinkageNode,
  DynamicFormLinkageRule,
} from "@/types";
import { splitFieldPath } from "./linkage";

// 按字段类型与 customType 硬编码分发 Lucide 图标（避免 react-hooks/static-components）。
export function FieldTypeIcon({
  type,
  customType,
  className,
}: {
  type: DynamicFormFieldType;
  customType?: string;
  className?: string;
}) {
  const cls = cn("size-3.5 shrink-0", className);
  if (type === "CUSTOM") {
    switch (customType) {
      case "ORG_SELECTOR":
        return <Building2 className={cls} />;
      case "USER_SELECTOR":
        return <Users className={cls} />;
      case "ORG_USER_SELECTOR":
        return <UserRoundCheck className={cls} />;
      case "DEMO_COMPANY_CARD":
        return <ShieldCheck className={cls} />;
      case "DEMO_PURCHASE_ITEMS":
        return <ShoppingCart className={cls} />;
      default:
        return <Puzzle className={cls} />;
    }
  }
  switch (type) {
    case "INPUT":
      return <Type className={cls} />;
    case "TEXTAREA":
      return <AlignLeft className={cls} />;
    case "NUMBER":
      return <Hash className={cls} />;
    case "SWITCH":
      return <ToggleLeft className={cls} />;
    case "SLIDER":
      return <SlidersHorizontal className={cls} />;
    case "RATE":
      return <Star className={cls} />;
    case "COLOR":
      return <Palette className={cls} />;
    case "SELECT":
      return <ChevronDown className={cls} />;
    case "MULTISELECT":
      return <ListChecks className={cls} />;
    case "RADIO":
      return <CircleDot className={cls} />;
    case "CHECKBOX":
      return <CheckSquare className={cls} />;
    case "CASCADER":
    case "MULTICASCADER":
      return <GitFork className={cls} />;
    case "DATE":
      return <Calendar className={cls} />;
    case "TIME":
      return <Clock className={cls} />;
    case "DATETIME":
      return <CalendarClock className={cls} />;
    case "DATERANGE":
      return <CalendarRange className={cls} />;
    case "TABLE":
      return <Table2 className={cls} />;
    case "UPLOAD":
      return <Upload className={cls} />;
    default:
      return <Puzzle className={cls} />;
  }
}

// 统一碰撞检测：拖分组仅匹配分组；拖字段/组件先按指针锁定容器，再仅在该容器内字段间做 closestCenter
//（避免包裹全部字段的 container 中心压在列表正中抢占碰撞、或跨缝隙时闪回）。
export const designerCollisionDetection: CollisionDetection = (args) => {
  const activeId = String(args.active.id);
  if (activeId.startsWith("group:")) {
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((c) =>
        String(c.id).startsWith("group:"),
      ),
    });
  }

  const containerDroppables = args.droppableContainers.filter((c) =>
    String(c.id).startsWith("container:"),
  );
  const fieldDroppables = args.droppableContainers.filter((c) =>
    String(c.id).startsWith("field:"),
  );

  // 先用 pointerWithin 判断指针正落在哪个容器内
  const containerHits = pointerWithin({ ...args, droppableContainers: containerDroppables });
  if (containerHits.length > 0) {
    // 若容器存在嵌套或重叠，优先最靠后的（最内层）；这里 containers 均为兄弟容器
    const hitContainerId = String(containerHits[0].id);
    const cid = hitContainerId.slice("container:".length);
    const insideFields = fieldDroppables.filter(
      (c) => c.data.current?.containerId === cid,
    );
    if (insideFields.length > 0) {
      return closestCenter({ ...args, droppableContainers: insideFields });
    }
    return [containerHits[0]];
  }

  // 组件库拖入必须落在画布容器内；在左栏/顶栏/右栏松手直接取消，不误高亮、不误插。
  if (activeId.startsWith("palette:")) {
    return [];
  }

  // 指针不在任何容器矩形内：优先回退到全部字段，否则回退到容器
  if (fieldDroppables.length > 0) {
    return closestCenter({ ...args, droppableContainers: fieldDroppables });
  }
  return closestCenter({ ...args, droppableContainers: containerDroppables });
};

// 将拖拽幽灵胶囊精准吸附到鼠标指针旁（避免宽卡片拖拽时幽灵偏离光标）。
export const snapOverlayToCursor: Modifier = ({
  activatorEvent,
  draggingNodeRect,
  overlayNodeRect,
  transform,
}) => {
  if (!draggingNodeRect || !activatorEvent) return transform;
  const coords = getEventCoordinates(activatorEvent);
  if (!coords) return transform;
  const overlayHeight = overlayNodeRect?.height ?? 36;
  return {
    ...transform,
    x: transform.x + (coords.x - draggingNodeRect.left) - 24,
    y: transform.y + (coords.y - draggingNodeRect.top) - overlayHeight / 2,
  };
};

// 递归提取联动规则条件树中引用的所有触发字段根 fieldId（兼容 fieldId.subKey 路径）。
export function extractRuleTriggerFieldIds(rule: DynamicFormLinkageRule): Set<string> {
  const ids = new Set<string>();
  const walk = (nodes?: DynamicFormLinkageNode[]) => {
    for (const n of nodes ?? []) {
      if (n.nodeType === "CONDITION") {
        const { rootFieldId } = splitFieldPath(n.triggerFieldId);
        if (rootFieldId) ids.add(rootFieldId);
      } else if (n.children) {
        walk(n.children);
      }
    }
  };
  walk(rule.conditionTree);
  return ids;
}

// 设计器画布拟真微缩控件预览：与第 1 批渲染器一致，区分「微陷输入槽」与「轻浮选择器触发面」。
export function CanvasMiniControlPreview({
  field,
  compact = false,
}: {
  field: DynamicFormField;
  compact?: boolean;
}) {
  const h = compact ? "h-7 text-[11px]" : "h-8 text-xs";

  if (field.type === "CUSTOM" && field.customType === "DEMO_COMPANY_CARD") {
    return (
      <div className="flex items-center gap-2.5 rounded-md border border-dashed border-border/80 bg-background/60 px-2.5 py-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-brand/80" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium text-foreground/75">
            {field.placeholder || "输入企业名称或信用代码搜索核验"}
          </div>
          {!compact && (
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              核验后展示信用分、风险等级与工商摘要
            </div>
          )}
        </div>
      </div>
    );
  }

  if (field.type === "TABLE" || (field.type === "CUSTOM" && field.customType === "DEMO_PURCHASE_ITEMS")) {
    const colTitles =
      field.type === "TABLE"
        ? (field.columns ?? []).map((c) => c.title || c.key).filter(Boolean)
        : ["品名", "数量", "单价", "小计"];
    const cols = colTitles.length > 0 ? colTitles : ["项目", "规格", "金额"];
    return (
      <div className="overflow-hidden rounded-md border border-border/75 bg-background/50">
        <div
          className="grid border-b border-border/60 bg-muted/50 px-2 py-1 text-[10px] font-medium text-muted-foreground"
          style={{ gridTemplateColumns: `repeat(${Math.min(cols.length, 6)}, minmax(0, 1fr))` }}
        >
          {cols.slice(0, 6).map((c, idx) => (
            <span key={`${c}-${idx}`} className="truncate">
              {c}
            </span>
          ))}
        </div>
        <div className="px-2 py-1.5 text-[10px] text-muted-foreground/75">
          {colTitles.length > 0
            ? compact
              ? `${colTitles.length} 列动态明细`
              : "运行时可动态增删明细行"
            : "尚未配置表格列"}
        </div>
      </div>
    );
  }

  if (field.type === "UPLOAD") {
    const max = field.max ?? 1;
    return (
      <div className="flex items-center justify-center gap-2 rounded-md border border-dashed border-border/85 bg-background/40 px-3 py-2 text-xs text-muted-foreground">
        <Upload className="size-3.5 shrink-0" />
        <span className="truncate">拖拽或点击上传附件（最多 {max} 个）</span>
      </div>
    );
  }

  if (field.type === "TEXTAREA") {
    return (
      <div className="min-h-12 rounded-md border border-border/85 bg-background/85 px-2.5 py-1.5 text-xs text-muted-foreground/80 shadow-inner">
        {field.placeholder || "请输入"}
      </div>
    );
  }

  if (field.type === "RADIO" || field.type === "CHECKBOX") {
    const opts = (field.options ?? []).filter((o) => o.visible !== false);
    const showOpts = opts.length > 0 ? opts.slice(0, 4) : null;
    if (!showOpts) {
      return (
        <div className="flex h-8 items-center rounded-md border border-dashed border-border/80 bg-background/40 px-2.5 text-[11px] text-muted-foreground">
          {field.optionSource?.type === "API" ? "远程选项（运行时加载）" : "尚未配置选项"}
        </div>
      );
    }
    return (
      <div className="flex flex-wrap gap-1.5">
        {showOpts.map((opt, idx) => (
          <span
            key={`${opt.value}-${idx}`}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px]",
              idx === 0
                ? "border-brand/45 bg-brand/8 text-foreground"
                : "border-border/75 bg-background/60 text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "size-2.5 shrink-0 border",
                field.type === "RADIO" ? "rounded-full" : "rounded-[3px]",
                idx === 0 ? "border-brand bg-brand" : "border-muted-foreground/45",
              )}
            />
            <span className="max-w-28 truncate">{opt.label}</span>
          </span>
        ))}
        {opts.length > 4 && (
          <span className="inline-flex items-center px-1 text-[10px] text-muted-foreground">
            +{opts.length - 4}
          </span>
        )}
      </div>
    );
  }

  if (field.type === "SWITCH") {
    const on = field.defaultValue === "1";
    return (
      <div className="flex h-8 items-center gap-2 text-xs text-muted-foreground">
        <span
          className={cn(
            "inline-flex h-4 w-7 items-center rounded-full p-0.5",
            on ? "justify-end bg-brand" : "justify-start bg-muted",
          )}
        >
          <span className={cn("size-3 rounded-full", on ? "bg-primary-foreground" : "bg-foreground/40")} />
        </span>
        <span>{on ? "开启" : "关闭"}</span>
      </div>
    );
  }

  if (field.type === "SLIDER") {
    const min = field.min ?? 0;
    const max = field.max ?? 100;
    const val = typeof field.defaultValue === "number" ? field.defaultValue : min;
    const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
    return (
      <div className="flex h-8 items-center gap-2.5">
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(pct, 12)}%` }} />
        </div>
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{val}</span>
      </div>
    );
  }

  if (field.type === "RATE") {
    const max = Math.min(field.max ?? 5, 10);
    const val = typeof field.defaultValue === "number" ? field.defaultValue : 0;
    return (
      <div className="flex h-8 items-center gap-1 text-muted-foreground/50">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <Star key={n} className={cn("size-4", n <= val && "fill-brand/80 text-brand/80")} />
        ))}
      </div>
    );
  }

  if (field.type === "COLOR") {
    const color = typeof field.defaultValue === "string" && field.defaultValue ? field.defaultValue : "var(--brand)";
    return (
      <div className="flex h-8 items-center gap-2">
        <span
          className="h-6 w-10 rounded border border-border"
          style={{ backgroundColor: color }}
          aria-hidden
        />
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {typeof field.defaultValue === "string" && field.defaultValue ? field.defaultValue : "颜色选择"}
        </span>
      </div>
    );
  }

  if (field.type === "DATERANGE") {
    const withTime = field.props?.withTime === true;
    return (
      <div
        className={cn(
          "flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-muted-foreground shadow-2xs",
          h,
        )}
      >
        <CalendarRange className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] tabular-nums">
          {withTime ? "开始时间 至 结束时间" : "开始日期 至 结束日期"}
        </span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
      </div>
    );
  }

  if (field.type === "TIME") {
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-1.5 rounded-md border border-border/80 bg-background/85 px-2.5 font-mono tabular-nums text-muted-foreground/80 shadow-inner",
          h,
        )}
      >
        <span className="truncate">HH:mm</span>
        <Clock className="size-3.5 shrink-0 text-muted-foreground/70" />
      </div>
    );
  }

  const isPicker =
    field.type === "SELECT" ||
    field.type === "MULTISELECT" ||
    field.type === "CASCADER" ||
    field.type === "MULTICASCADER" ||
    field.type === "DATE" ||
    field.type === "DATETIME" ||
    (field.type === "CUSTOM" &&
      (field.customType === "ORG_SELECTOR" ||
        field.customType === "USER_SELECTOR" ||
        field.customType === "ORG_USER_SELECTOR"));

  if (isPicker) {
    const placeholder =
      field.placeholder ||
      (field.type === "DATE"
        ? "选择日期"
        : field.type === "DATETIME"
          ? "选择日期时间"
          : field.customType === "ORG_SELECTOR"
            ? "请选择部门"
            : field.customType === "USER_SELECTOR"
              ? "请选择人员"
              : field.customType === "ORG_USER_SELECTOR"
                ? "选择部门与人员"
                : "请选择");
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-1.5 rounded-md border border-border bg-surface px-2.5 text-muted-foreground shadow-2xs",
          h,
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {(field.type === "DATE" || field.type === "DATETIME") && (
            <Calendar className="size-3.5 shrink-0 text-muted-foreground" />
          )}
          {field.customType === "ORG_SELECTOR" && (
            <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
          )}
          {(field.customType === "USER_SELECTOR" || field.customType === "ORG_USER_SELECTOR") && (
            <Users className="size-3.5 shrink-0 text-muted-foreground" />
          )}
          <span
            className={cn(
              "truncate",
              field.type === "DATE" || field.type === "DATETIME" ? "font-mono tabular-nums" : "",
            )}
          >
            {placeholder}
          </span>
        </span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center rounded-md border border-border/80 bg-background/85 px-2.5 text-muted-foreground/80 shadow-inner",
        h,
      )}
    >
      <span className={cn("truncate", field.type === "NUMBER" ? "font-mono tabular-nums" : "")}>
        {field.placeholder || (field.type === "NUMBER" ? "请输入数字" : "请输入")}
      </span>
    </div>
  );
}

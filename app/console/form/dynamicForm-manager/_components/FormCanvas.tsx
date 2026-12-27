"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { EyeOff, FolderPlus, GitBranch, GripVertical, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { DynamicFormField, DynamicFormLinkageRule } from "@/types";
import { UNGROUPED_ID, groupKey, type DesignerApi } from "./designer-state";
import {
  CanvasMiniControlPreview,
  FieldTypeIcon,
  designerCollisionDetection,
  extractRuleTriggerFieldIds,
  snapOverlayToCursor,
} from "./FieldTypeMeta";
import { GroupSection } from "./GroupSection";

export interface FormCanvasMeta {
  name: string;
  description: string;
  onChangeDesc: (desc: string) => void;
}

export type DropHintMode = "add" | "move" | null;

// 画布（方案 A1 · 静纸画室）：
// - managedDnd=false（默认，供字段组合模板弹窗复用）：内部自带 DndContext + Portal DragOverlay。
// - managedDnd=true（供 FormDesigner 使用）：共享外层统一 DndContext，支持「组件库→画布」「分组↔分组」「字段跨组」三合一拖拽。
export function FormCanvas({
  designer,
  selectedId,
  onSelect,
  hideUngroupedTitle = false,
  readOnly = false,
  managedDnd = false,
  formMeta,
  linkedFieldIds,
  hoveredRule = null,
  overContainerId = null,
  overFieldId = null,
  dropHintMode = null,
  isGroupDragging = false,
  isPaletteDragging = false,
  isAnyDragging = false,
  isMobile = false,
  onAddFieldToContainer,
  onAddGroup,
}: {
  designer: DesignerApi;
  selectedId: string | null;
  onSelect: (fieldId: string | null) => void;
  hideUngroupedTitle?: boolean;
  readOnly?: boolean;
  managedDnd?: boolean;
  formMeta?: FormCanvasMeta;
  linkedFieldIds?: Set<string>;
  hoveredRule?: DynamicFormLinkageRule | null;
  overContainerId?: string | null;
  overFieldId?: string | null;
  dropHintMode?: DropHintMode;
  isGroupDragging?: boolean;
  isPaletteDragging?: boolean;
  isAnyDragging?: boolean;
  isMobile?: boolean;
  onAddFieldToContainer?: (containerId: string) => void;
  onAddGroup?: () => void;
}) {
  const { state, moveField, removeField, updateField } = designer;
  const [activeId, setActiveId] = useState<string | null>(null);
  const [localOverFieldId, setLocalOverFieldId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const hoveredTriggerIds = hoveredRule ? extractRuleTriggerFieldIds(hoveredRule) : null;

  function containerOf(fieldId: string): string | null {
    if (state.fields.some((f) => f.fieldId === fieldId)) return UNGROUPED_ID;
    for (const g of state.groups) {
      if (g.fields.some((f) => f.fieldId === fieldId)) return groupKey(g);
    }
    return null;
  }

  function fieldsOf(containerId: string): string[] {
    if (containerId === UNGROUPED_ID) return state.fields.map((f) => f.fieldId);
    return (
      state.groups.find((g) => groupKey(g) === containerId)?.fields.map((f) => f.fieldId) ?? []
    );
  }

  function onDragStart(e: DragStartEvent) {
    const raw = String(e.active.id);
    setActiveId(raw.startsWith("field:") ? raw.slice("field:".length) : raw);
  }

  function onDragOver(e: DragOverEvent) {
    if (!e.over) {
      setLocalOverFieldId(null);
      return;
    }
    const rawOver = String(e.over.id);
    setLocalOverFieldId(rawOver.startsWith("field:") ? rawOver.slice("field:".length) : null);
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    setLocalOverFieldId(null);
    if (readOnly) return;
    const { active, over } = e;
    if (!over) return;
    const rawActive = String(active.id);
    const rawOver = String(over.id);
    const activeFieldId = rawActive.startsWith("field:") ? rawActive.slice("field:".length) : rawActive;
    const overKey = rawOver.startsWith("field:")
      ? rawOver.slice("field:".length)
      : rawOver.startsWith("container:")
        ? rawOver.slice("container:".length)
        : rawOver;

    const overIsContainer =
      overKey === UNGROUPED_ID || state.groups.some((g) => groupKey(g) === overKey);
    const targetContainer = overIsContainer ? overKey : containerOf(overKey);
    if (!targetContainer) return;

    const list = fieldsOf(targetContainer);
    const toIndex = overIsContainer ? list.length : Math.max(0, list.indexOf(overKey));
    moveField(activeFieldId, targetContainer, toIndex);
  }

  function onDragCancel() {
    setActiveId(null);
    setLocalOverFieldId(null);
  }

  const activeField = activeId
    ? [...state.fields, ...state.groups.flatMap((g) => g.fields)].find((f) => f.fieldId === activeId)
    : null;

  const isTemplateMode = hideUngroupedTitle;
  const effectiveLinkedIds = linkedFieldIds ?? new Set<string>();
  const effectiveOverFieldId = managedDnd ? overFieldId : localOverFieldId;
  const effectiveDragging = managedDnd ? isAnyDragging : activeId !== null;
  const ungroupedDropMode: DropHintMode =
    managedDnd && !isGroupDragging && overContainerId === UNGROUPED_ID ? dropHintMode : null;

  const stageInner = (
    <div
      className={cn(
        "flex h-full flex-col overflow-y-auto",
        isTemplateMode
          ? "gap-2 bg-surface px-3 pb-3 pt-8"
          : isMobile
            ? "bg-muted/25 px-3 pb-24 pt-3"
            : "bg-muted/25 px-6 py-6",
      )}
      onClick={() => onSelect(null)}
    >
      <div
        className={cn(
          !isTemplateMode &&
            "mx-auto w-full max-w-[840px] rounded-xl border border-border/85 bg-surface shadow-xs",
          !isTemplateMode && (isMobile ? "px-4 py-4" : "px-7 py-6"),
        )}
      >
        {formMeta && !isTemplateMode && (
          <div className="mb-5 border-b border-border/70 pb-3.5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              <div className="truncate text-base font-semibold tracking-tight text-foreground">
                {formMeta.name || "未命名表单"}
              </div>
              {readOnly && isMobile && (
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                  只读
                </span>
              )}
            </div>
            <input
              value={formMeta.description}
              onChange={(e) => formMeta.onChangeDesc(e.target.value)}
              readOnly={readOnly}
              placeholder={readOnly ? "暂无表单说明" : "点击添加表单说明（可选）"}
              className="mt-1 w-full bg-transparent text-xs text-muted-foreground outline-none placeholder:text-muted-foreground/60 focus:text-foreground"
            />
          </div>
        )}

        {/* 未分组容器 */}
        <DroppableContainer
          containerId={UNGROUPED_ID}
          dropHintMode={ungroupedDropMode}
          targetName="未分组"
          className={cn(!isTemplateMode && "mb-6")}
        >
          {!isTemplateMode && (
            <div
              className="mb-4 flex items-center justify-between gap-2 pb-1"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-xs font-medium text-muted-foreground">
                未分组
                <span className="ml-1.5 font-mono text-[10px] tabular-nums">
                  {state.fields.length}
                </span>
              </span>
              {!readOnly && onAddFieldToContainer && (
                <button
                  type="button"
                  onClick={() => onAddFieldToContainer(UNGROUPED_ID)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-brand/10 hover:text-brand"
                >
                  <Plus className="size-3" />
                  添加字段
                </button>
              )}
            </div>
          )}

          <FieldListGrid
            containerId={UNGROUPED_ID}
            fields={state.fields}
            selectedId={selectedId}
            linkedFieldIds={effectiveLinkedIds}
            hoveredRule={hoveredRule}
            hoveredTriggerIds={hoveredTriggerIds}
            overFieldId={effectiveOverFieldId}
            isPaletteDragging={managedDnd && isPaletteDragging}
            isAnyDragging={effectiveDragging}
            readOnly={readOnly}
            isMobile={isMobile}
            emptyHint={
              readOnly
                ? "暂无未分组字段"
                : isTemplateMode
                  ? "从左侧点击添加字段"
                  : "拖拽组件到这里，或点右上「+ 添加字段」"
            }
            onSelect={onSelect}
            onSetSpan={(fid, s) => updateField(fid, { span: s })}
            onRemove={removeField}
          />
        </DroppableContainer>

        {/* 分组列表（支持分组拖拽排序 + 快捷 ↑/↓ + 向分组「+ 添加字段」） */}
        {!isTemplateMode && (
          <SortableContext
            items={state.groups.map((g) => `group:${groupKey(g)}`)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-6">
              {state.groups.map((g, gi) => {
                const key = groupKey(g);
                const gDropMode: DropHintMode =
                  managedDnd && !isGroupDragging && overContainerId === key ? dropHintMode : null;
                return (
                  <GroupSection
                    key={key}
                    group={g}
                    groupIndex={gi}
                    groupCount={state.groups.length}
                    designer={designer}
                    selectedId={selectedId}
                    linkedFieldIds={effectiveLinkedIds}
                    hoveredRule={hoveredRule}
                    hoveredTriggerIds={hoveredTriggerIds}
                    dropHintMode={gDropMode}
                    overFieldId={effectiveOverFieldId}
                    isPaletteDragging={managedDnd && isPaletteDragging}
                    isAnyDragging={effectiveDragging}
                    readOnly={readOnly}
                    isMobile={isMobile}
                    onSelect={onSelect}
                    onSetSpan={(fid, s) => updateField(fid, { span: s })}
                    onRemoveField={removeField}
                    onAddField={
                      onAddFieldToContainer ? () => onAddFieldToContainer(key) : undefined
                    }
                  />
                );
              })}
            </div>
          </SortableContext>
        )}

        {!isTemplateMode && !readOnly && onAddGroup && (
          <div className="mt-6 flex items-center justify-center border-t border-dashed border-border/75 pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-muted-foreground hover:text-brand"
              onClick={(e) => {
                e.stopPropagation();
                onAddGroup();
              }}
            >
              <FolderPlus className="size-3.5" />
              新建分组
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  if (managedDnd) {
    return stageInner;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={designerCollisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      {stageInner}
      {typeof document !== "undefined" &&
        createPortal(
          <DragOverlay
            zIndex={100}
            dropAnimation={null}
            modifiers={[snapOverlayToCursor]}
            style={{ width: "max-content", height: "auto" }}
          >
            {activeField ? (
              <div className="pointer-events-none inline-flex max-w-60 items-center gap-2 rounded-lg border border-brand bg-surface px-3 py-2 text-xs font-medium text-foreground shadow-xl">
                <FieldTypeIcon
                  type={activeField.type}
                  customType={activeField.customType}
                  className="text-brand"
                />
                <span className="truncate">{activeField.title}</span>
              </div>
            ) : null}
          </DragOverlay>,
          document.body,
        )}
    </DndContext>
  );
}

// 接收新组件或跨组字段拖拽的容器包装（真虚线轮廓 + 语义文案；同组排序不触发整箱高亮）。
export function DroppableContainer({
  containerId,
  dropHintMode = null,
  targetName,
  className,
  children,
}: {
  containerId: string;
  dropHintMode?: DropHintMode;
  targetName: string;
  className?: string;
  children: ReactNode;
}) {
  const { setNodeRef } = useDroppable({
    id: `container:${containerId}`,
    data: { kind: "container", containerId },
  });
  const active = dropHintMode === "add" || dropHintMode === "move";
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative rounded-lg transition-colors",
        active &&
          "bg-brand/4 outline-2 outline-dashed outline-brand/60 outline-offset-4",
        className,
      )}
    >
      {children}
      {active && (
        <div className="pointer-events-none absolute -bottom-2.5 right-2 z-10 rounded-full bg-brand px-2 py-0.5 text-[10px] font-medium text-primary-foreground shadow-sm">
          {dropHintMode === "add"
            ? `松手添加到「${targetName}」`
            : `松手移入「${targetName}」`}
        </div>
      )}
    </div>
  );
}

// 一个容器内的 24 栅格可排序字段列表（桌面 24 列，手机自动单列）。
export function FieldListGrid({
  containerId,
  fields,
  selectedId,
  linkedFieldIds,
  hoveredRule,
  hoveredTriggerIds,
  overFieldId = null,
  isPaletteDragging = false,
  isAnyDragging = false,
  readOnly = false,
  isMobile = false,
  emptyHint = "暂无字段",
  onSelect,
  onSetSpan,
  onRemove,
}: {
  containerId: string;
  fields: DynamicFormField[];
  selectedId: string | null;
  linkedFieldIds: Set<string>;
  hoveredRule?: DynamicFormLinkageRule | null;
  hoveredTriggerIds?: Set<string> | null;
  overFieldId?: string | null;
  isPaletteDragging?: boolean;
  isAnyDragging?: boolean;
  readOnly?: boolean;
  isMobile?: boolean;
  emptyHint?: string;
  onSelect: (id: string | null) => void;
  onSetSpan: (id: string, span: number) => void;
  onRemove: (id: string) => void;
}) {
  if (fields.length === 0) {
    return (
      <div className="flex h-16 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
        {emptyHint}
      </div>
    );
  }

  return (
    <SortableContext items={fields.map((f) => `field:${f.fieldId}`)} strategy={rectSortingStrategy}>
      <div className="df-canvas-grid">
        {fields.map((f) => {
          const role = hoveredRule
            ? hoveredTriggerIds?.has(f.fieldId)
              ? "when"
              : hoveredRule.targetFieldId === f.fieldId
                ? "then"
                : undefined
            : undefined;
          return (
            <SortableFieldCard
              key={f.fieldId}
              containerId={containerId}
              field={f}
              selected={f.fieldId === selectedId}
              linked={linkedFieldIds.has(f.fieldId)}
              ruleRole={role}
              isDropTarget={isPaletteDragging && overFieldId === f.fieldId}
              isAnyDragging={isAnyDragging}
              readOnly={readOnly}
              isMobile={isMobile}
              onSelect={onSelect}
              onSetSpan={(s) => onSetSpan(f.fieldId, s)}
              onRemove={onRemove}
            />
          );
        })}
      </div>
    </SortableContext>
  );
}

// 字段卡（方案 A1）：用 CSS.Translate 防跨列宽拉伸；6 点手柄与卡片主体均可拖拽。
function SortableFieldCard({
  containerId,
  field,
  selected,
  linked,
  ruleRole,
  isDropTarget = false,
  isAnyDragging = false,
  readOnly = false,
  isMobile = false,
  onSelect,
  onSetSpan,
  onRemove,
}: {
  containerId: string;
  field: DynamicFormField;
  selected: boolean;
  linked: boolean;
  ruleRole?: "when" | "then";
  isDropTarget?: boolean;
  isAnyDragging?: boolean;
  readOnly?: boolean;
  isMobile?: boolean;
  onSelect: (id: string | null) => void;
  onSetSpan: (span: number) => void;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `field:${field.fieldId}`,
    data: { kind: "field", containerId },
    disabled: readOnly,
  });
  const span = field.span ?? 24;

  return (
    <div
      ref={setNodeRef}
      data-designer-field={field.fieldId}
      style={
        {
          "--df-span": span,
          transform: CSS.Translate.toString(transform),
          transition,
        } as CSSProperties
      }
      {...(readOnly ? {} : attributes)}
      {...(readOnly ? {} : listeners)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(field.fieldId);
      }}
      className={cn(
        "df-canvas-field group relative min-w-0 cursor-pointer rounded-lg border px-3 py-2.5 transition-colors",
        isDragging
          ? "border-dashed border-brand/55 bg-brand/5 opacity-55"
          : isDropTarget
            ? "border-brand/70 bg-brand/6 ring-1 ring-brand/35"
            : selected
              ? "border-brand bg-brand/4 ring-2 ring-brand/18"
              : ruleRole === "when"
                ? "border-info bg-info/6 ring-2 ring-info/25"
                : ruleRole === "then"
                  ? "border-brand bg-brand/6 ring-2 ring-brand/25"
                  : "border-transparent hover:border-border hover:bg-background/55",
        field.visible === false && !isDragging && "opacity-75",
      )}
    >
      {selected && !readOnly && !isAnyDragging && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute -top-6 right-1 z-20 flex h-5 items-center gap-0.5 rounded-md border border-brand/40 bg-surface px-1 shadow-sm"
        >
          {!isMobile && (
            <>
              <span
                className="cursor-grab px-0.5 text-muted-foreground active:cursor-grabbing"
                title="按住拖拽排序/跨组移动"
              >
                <GripVertical className="size-3" />
              </span>
              {([6, 8, 12, 24] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onSetSpan(preset)}
                  className={cn(
                    "rounded px-1 py-0.5 font-mono text-[10px] leading-none transition-colors",
                    span === preset
                      ? "bg-brand text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {preset}
                </button>
              ))}
              <span className="mx-0.5 h-3 w-px bg-border" aria-hidden />
            </>
          )}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onRemove(field.fieldId)}
            aria-label="删除字段"
            className="rounded p-0.5 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      )}

      <div className="mb-1.5 flex items-center gap-1.5">
        <span className="truncate text-xs font-medium text-foreground">{field.title}</span>
        {field.required === "1" && <span className="text-destructive">*</span>}
        {ruleRole && (
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none",
              ruleRole === "when"
                ? "bg-info text-background"
                : "bg-brand text-primary-foreground",
            )}
          >
            {ruleRole === "when" ? "触发" : "目标"}
          </span>
        )}
        {field.visible === false && (
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-muted px-1 text-[10px] text-muted-foreground">
            <EyeOff className="size-2.5" />
            隐藏
          </span>
        )}
        {linked && (
          <span className="inline-flex shrink-0 items-center text-brand" title="已参与联动">
            <GitBranch className="size-3" />
          </span>
        )}
        {field.optionSource?.type === "API" && (
          <span className="ml-auto shrink-0 rounded border border-border/80 px-1 font-mono text-[10px] text-muted-foreground">
            API
          </span>
        )}
      </div>

      <CanvasMiniControlPreview field={field} compact={!isMobile && span <= 8} />
    </div>
  );
}

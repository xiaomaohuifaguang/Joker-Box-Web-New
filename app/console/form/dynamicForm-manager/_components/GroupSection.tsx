"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, ChevronDown, GripVertical, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DynamicFormField, DynamicFormLinkageRule } from "@/types";
import { DroppableContainer, FieldListGrid, type DropHintMode } from "./FormCanvas";
import { groupKey, type DesignerApi } from "./designer-state";

// 分组容器（方案 A1）：去双层边框，左侧拖拽柄 + 品牌竖条 + 发丝底线 + 原地改名 + 「+ 添加字段」+ ↑/↓ 移序 + 折叠/删除。
export function GroupSection({
  group,
  groupIndex,
  groupCount,
  designer,
  selectedId,
  linkedFieldIds,
  hoveredRule,
  hoveredTriggerIds,
  dropHintMode = null,
  overFieldId = null,
  isPaletteDragging = false,
  isAnyDragging = false,
  readOnly = false,
  isMobile = false,
  onSelect,
  onSetSpan,
  onRemoveField,
  onAddField,
}: {
  group: {
    name: string;
    collapsed?: string;
    fields: DynamicFormField[];
    description?: string;
    id?: string;
    clientId?: string;
    sort?: number;
  };
  groupIndex: number;
  groupCount: number;
  designer: DesignerApi;
  selectedId: string | null;
  linkedFieldIds: Set<string>;
  hoveredRule?: DynamicFormLinkageRule | null;
  hoveredTriggerIds?: Set<string> | null;
  dropHintMode?: DropHintMode;
  overFieldId?: string | null;
  isPaletteDragging?: boolean;
  isAnyDragging?: boolean;
  readOnly?: boolean;
  isMobile?: boolean;
  onSelect: (id: string | null) => void;
  onSetSpan: (id: string, span: number) => void;
  onRemoveField: (id: string) => void;
  onAddField?: () => void;
}) {
  const key = groupKey(group);
  const collapsed = group.collapsed === "1";

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `group:${key}`,
    data: { kind: "group", groupId: key },
    disabled: readOnly,
  });

  return (
    <section
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      onClick={(e) => e.stopPropagation()}
      className={cn(isDragging && "opacity-40")}
    >
      <DroppableContainer
        containerId={key}
        dropHintMode={dropHintMode}
        targetName={group.name || "未命名分组"}
      >
        <div className="mb-4 flex items-center gap-1.5 border-b border-border/75 pb-2">
          {!readOnly && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label="拖拽排序分组"
              title="拖拽排序分组"
              className="cursor-grab rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing"
            >
              <GripVertical className="size-3.5" />
            </button>
          )}
          <span className="h-3.5 w-1 shrink-0 rounded-full bg-brand" aria-hidden />
          <input
            value={group.name}
            onChange={(e) => designer.updateGroup(key, { name: e.target.value })}
            readOnly={readOnly}
            aria-label="分组名称"
            className="min-w-0 flex-1 bg-transparent text-sm font-semibold tracking-tight text-foreground outline-none focus:text-brand"
            placeholder="分组名称"
          />
          {!readOnly && onAddField && (
            <button
              type="button"
              onClick={onAddField}
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-brand/10 hover:text-brand"
            >
              <Plus className="size-3" />
              {!isMobile && "添加字段"}
            </button>
          )}
          {!readOnly && groupCount > 1 && (
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                disabled={groupIndex === 0}
                onClick={() => designer.moveGroup(key, groupIndex - 1)}
                aria-label="分组上移"
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <ArrowUp className="size-3" />
              </button>
              <button
                type="button"
                disabled={groupIndex === groupCount - 1}
                onClick={() => designer.moveGroup(key, groupIndex + 1)}
                aria-label="分组下移"
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <ArrowDown className="size-3" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => designer.updateGroup(key, { collapsed: collapsed ? "0" : "1" })}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={collapsed ? "展开分组" : "折叠分组"}
          >
            <ChevronDown className={cn("size-3.5 transition-transform", collapsed && "-rotate-90")} />
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={() => designer.removeGroup(key)}
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
              aria-label="删除分组（字段回到未分组）"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>

        {!collapsed && (
          <FieldListGrid
            containerId={key}
            fields={group.fields}
            selectedId={selectedId}
            linkedFieldIds={linkedFieldIds}
            hoveredRule={hoveredRule}
            hoveredTriggerIds={hoveredTriggerIds}
            overFieldId={overFieldId}
            isPaletteDragging={isPaletteDragging}
            isAnyDragging={isAnyDragging}
            readOnly={readOnly}
            isMobile={isMobile}
            emptyHint={readOnly ? "分组暂无字段" : "拖拽组件到这里，或点右上「+ 添加字段」"}
            onSelect={onSelect}
            onSetSpan={onSetSpan}
            onRemove={onRemoveField}
          />
        )}
      </DroppableContainer>
    </section>
  );
}

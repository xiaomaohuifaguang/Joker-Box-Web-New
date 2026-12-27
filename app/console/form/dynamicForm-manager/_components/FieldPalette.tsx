"use client";

import { useMemo, useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  EyeOff,
  FolderPlus,
  GitBranch,
  Layers,
  LayoutTemplate,
  ListTree,
  Plus,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  DynamicFormField,
  DynamicFormFieldGroup,
  DynamicFormFieldGroupTemplate,
  DynamicFormFieldType,
  FieldTypeDescriptor,
} from "@/types";
import { useDynamicFormFieldTypes } from "@/hooks/useDynamicFormFieldTypes";
import { filterFieldPalette } from "./fields/registry";
import { fieldFromTemplate, groupFromTemplate } from "@/app/console/form/fieldTemplate";
import { UNGROUPED_ID, groupKey } from "./designer-state";
import { FieldTypeIcon } from "./FieldTypeMeta";
import { TemplatePickerDialog } from "./TemplatePickerDialog";
import { GroupTemplatePickerDialog } from "./GroupTemplatePickerDialog";

export interface FieldPaletteGroupOption {
  key: string;
  name: string;
}

export interface FieldPaletteOutlineProps {
  fields: DynamicFormField[];
  groups: DynamicFormFieldGroup[];
  selectedId: string | null;
  linkedFieldIds: Set<string>;
  onSelectField: (fieldId: string) => void;
  onToggleGroupCollapse: (key: string) => void;
  onMoveGroup: (key: string, toIndex: number) => void;
  onAddGroup: () => void;
}

type PendingAdd =
  | { kind: "basic"; type: DynamicFormFieldType; label: string }
  | { kind: "custom"; customType: string; label: string; descriptor: FieldTypeDescriptor };

// 左栏面板（方案 A1）：「组件库 / 结构大纲」双模式；点击组件弹目标分组选择对话框（绝不误点直加），
// 启用 enableDrag 时可按住组件直接跨栏拖入画布指定位置。
export function FieldPalette({
  groups,
  onAdd,
  onAddTemplate,
  onAddGroupTemplate,
  enableDrag = false,
  outline,
  onCloseDrawer,
}: {
  groups: FieldPaletteGroupOption[];
  onAdd: (
    type: DynamicFormFieldType,
    containerId: string,
    newGroupName?: string,
    custom?: { customType: string; descriptor?: FieldTypeDescriptor },
  ) => void;
  onAddTemplate: (field: DynamicFormField, containerId: string, newGroupName?: string) => void;
  onAddGroupTemplate: (
    tpl: DynamicFormFieldGroupTemplate,
    containerId: string,
    newGroupName?: string,
  ) => void;
  enableDrag?: boolean;
  outline?: FieldPaletteOutlineProps;
  onCloseDrawer?: () => void;
}) {
  const { customDescriptors } = useDynamicFormFieldTypes();
  const [mode, setMode] = useState<"palette" | "outline">("palette");
  const [pending, setPending] = useState<PendingAdd | null>(null);
  const [pendingTemplate, setPendingTemplate] = useState<{
    title: string;
    field: DynamicFormField;
  } | null>(null);
  const [pendingGroupTemplate, setPendingGroupTemplate] =
    useState<DynamicFormFieldGroupTemplate | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [groupPickerOpen, setGroupPickerOpen] = useState(false);
  const [search, setSearch] = useState("");

  const effectiveMode = outline ? mode : "palette";

  const { basicGroups: filteredBasicGroups, customItems: filteredCustom } = useMemo(
    () => filterFieldPalette(customDescriptors, search),
    [customDescriptors, search],
  );

  const hasAny = filteredBasicGroups.length > 0 || filteredCustom.length > 0;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 flex-col gap-2 border-b p-2.5">
        {onCloseDrawer && (
          <div className="flex items-center justify-between px-0.5 pb-0.5">
            <span className="text-xs font-semibold text-foreground">
              {effectiveMode === "palette" ? "组件库" : "结构大纲"}
            </span>
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="关闭左侧面板"
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {outline && (
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted/60 p-0.5">
            <button
              type="button"
              onClick={() => setMode("palette")}
              className={cn(
                "flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors",
                effectiveMode === "palette"
                  ? "bg-surface text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Plus className="size-3.5" />
              组件库
            </button>
            <button
              type="button"
              onClick={() => setMode("outline")}
              className={cn(
                "flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors",
                effectiveMode === "outline"
                  ? "bg-surface text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <ListTree className="size-3.5" />
              结构大纲
            </button>
          </div>
        )}

        {effectiveMode === "palette" && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="flex h-7 items-center justify-center gap-1 rounded-md border bg-background text-[11px] font-medium text-foreground/85 transition-colors hover:border-brand/50 hover:text-brand"
              >
                <LayoutTemplate className="size-3 shrink-0" />
                字段模板
              </button>
              <button
                type="button"
                onClick={() => setGroupPickerOpen(true)}
                className="flex h-7 items-center justify-center gap-1 rounded-md border bg-background text-[11px] font-medium text-foreground/85 transition-colors hover:border-brand/50 hover:text-brand"
              >
                <Layers className="size-3 shrink-0" />
                组合模板
              </button>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={enableDrag ? "搜索（可点击或拖入）" : "搜索字段 / 自定义组件"}
                className="h-8 w-full rounded-md border bg-background pl-8 pr-7 text-xs outline-none transition-colors focus:border-brand"
              />
              {search && (
                <button
                  type="button"
                  aria-label="清空搜索"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {effectiveMode === "palette" ? (
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
          {enableDrag && (
            <p className="rounded-md bg-muted/45 px-2.5 py-1.5 text-[11px] text-muted-foreground">
              点击选目标分组；按住可拖入画布指定位置。
            </p>
          )}
          {!hasAny ? (
            <p className="py-6 text-center text-xs text-muted-foreground">无匹配字段</p>
          ) : (
            <>
              {filteredBasicGroups.map(({ group, items }) => (
                <div key={group}>
                  <div className="mb-1.5 px-0.5 text-[11px] font-medium text-muted-foreground">
                    {group}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {items.map((m) => (
                      <PaletteItemButton
                        key={m.type}
                        dragId={`palette:basic:${m.type}`}
                        enableDrag={enableDrag}
                        type={m.type}
                        label={m.label}
                        onClick={() => setPending({ kind: "basic", type: m.type, label: m.label })}
                      />
                    ))}
                  </div>
                </div>
              ))}
              {filteredCustom.length > 0 && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between px-0.5 text-[11px] font-medium text-muted-foreground">
                    <span>自定义</span>
                    <span className="size-1.5 rounded-full bg-brand" aria-hidden />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {filteredCustom.map((d) => {
                      const ct = d.customType!;
                      return (
                        <PaletteItemButton
                          key={ct}
                          dragId={`palette:custom:${ct}`}
                          enableDrag={enableDrag}
                          type="CUSTOM"
                          customType={ct}
                          label={d.label || ct}
                          onClick={() =>
                            setPending({
                              kind: "custom",
                              customType: ct,
                              label: d.label || ct,
                              descriptor: d,
                            })
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        outline && <OutlineTreeView outline={outline} />
      )}

      <TemplatePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPick={(tpl) => {
          const field = fieldFromTemplate(tpl, 0);
          if (!field) {
            toast.error("模板内容无法解析");
            return;
          }
          setPendingTemplate({ title: tpl.title || "字段模板", field });
        }}
      />
      <GroupTemplatePickerDialog
        open={groupPickerOpen}
        onOpenChange={setGroupPickerOpen}
        onPick={(tpl) => {
          if (!groupFromTemplate(tpl, 0)) {
            toast.error("组合模板内容无法解析");
            return;
          }
          setPendingGroupTemplate(tpl);
        }}
      />
      {pending != null && (
        <AddFieldDialog
          label={pending.label}
          type={pending.kind === "basic" ? pending.type : "CUSTOM"}
          customType={pending.kind === "custom" ? pending.customType : undefined}
          groups={groups}
          onClose={() => setPending(null)}
          onConfirm={(containerId, newGroupName) => {
            if (pending.kind === "custom") {
              onAdd("CUSTOM", containerId, newGroupName, {
                customType: pending.customType,
                descriptor: pending.descriptor,
              });
            } else {
              onAdd(pending.type, containerId, newGroupName);
            }
            setPending(null);
            onCloseDrawer?.();
          }}
        />
      )}
      {pendingTemplate != null && (
        <AddFieldDialog
          label={pendingTemplate.title}
          type={pendingTemplate.field.type}
          customType={pendingTemplate.field.customType}
          groups={groups}
          onClose={() => setPendingTemplate(null)}
          onConfirm={(containerId, newGroupName) => {
            onAddTemplate(pendingTemplate.field, containerId, newGroupName);
            setPendingTemplate(null);
            onCloseDrawer?.();
          }}
        />
      )}
      {pendingGroupTemplate != null && (
        <AddFieldDialog
          label={pendingGroupTemplate.title || "字段组合模板"}
          groups={groups}
          onClose={() => setPendingGroupTemplate(null)}
          onConfirm={(containerId, newGroupName) => {
            onAddGroupTemplate(pendingGroupTemplate, containerId, newGroupName);
            setPendingGroupTemplate(null);
            onCloseDrawer?.();
          }}
        />
      )}
    </div>
  );
}

function PaletteItemButton({
  dragId,
  enableDrag,
  type,
  customType,
  label,
  onClick,
}: {
  dragId: string;
  enableDrag: boolean;
  type: DynamicFormFieldType;
  customType?: string;
  label: string;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId,
    disabled: !enableDrag,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      {...(enableDrag ? attributes : {})}
      {...(enableDrag ? listeners : {})}
      onClick={onClick}
      className={cn(
        "group flex items-center gap-1.5 rounded-md border border-border/80 bg-background px-2 py-1.5 text-left text-xs text-foreground/90 transition-colors hover:border-brand/60 hover:bg-brand/5",
        enableDrag && "cursor-grab active:cursor-grabbing",
        isDragging && "opacity-40",
      )}
    >
      <FieldTypeIcon
        type={type}
        customType={customType}
        className="text-muted-foreground transition-colors group-hover:text-brand"
      />
      <span className="truncate">{label}</span>
    </button>
  );
}

function OutlineTreeView({ outline }: { outline: FieldPaletteOutlineProps }) {
  return (
    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-2.5">
      {outline.fields.length > 0 && (
        <div>
          <div className="mb-1 flex items-center justify-between px-1.5 text-[11px] font-medium text-muted-foreground">
            <span>未分组</span>
            <span className="font-mono text-[10px] tabular-nums">{outline.fields.length}</span>
          </div>
          <div className="space-y-0.5">
            {outline.fields.map((f) => (
              <OutlineItemRow
                key={f.fieldId}
                field={f}
                selected={outline.selectedId === f.fieldId}
                linked={outline.linkedFieldIds.has(f.fieldId)}
                onClick={() => outline.onSelectField(f.fieldId)}
              />
            ))}
          </div>
        </div>
      )}

      {outline.groups.map((g, gi) => {
        const key = groupKey(g);
        const collapsed = g.collapsed === "1";
        return (
          <div key={key}>
            <div className="mb-1 flex items-center gap-1 rounded px-1 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted/60">
              <button
                type="button"
                onClick={() => outline.onToggleGroupCollapse(key)}
                className="flex min-w-0 flex-1 items-center gap-1 text-left"
              >
                <ChevronDown
                  className={cn("size-3 shrink-0 transition-transform", collapsed && "-rotate-90")}
                />
                <span className="truncate">{g.name || "未命名分组"}</span>
              </button>
              <span className="font-mono text-[10px] tabular-nums">{g.fields.length}</span>
              <div className="flex items-center">
                <button
                  type="button"
                  disabled={gi === 0}
                  onClick={() => outline.onMoveGroup(key, gi - 1)}
                  aria-label="上移分组"
                  className="rounded p-0.5 hover:text-foreground disabled:opacity-30"
                >
                  <ArrowUp className="size-2.5" />
                </button>
                <button
                  type="button"
                  disabled={gi === outline.groups.length - 1}
                  onClick={() => outline.onMoveGroup(key, gi + 1)}
                  aria-label="下移分组"
                  className="rounded p-0.5 hover:text-foreground disabled:opacity-30"
                >
                  <ArrowDown className="size-2.5" />
                </button>
              </div>
            </div>
            {!collapsed && (
              <div className="space-y-0.5 pl-2">
                {g.fields.map((f) => (
                  <OutlineItemRow
                    key={f.fieldId}
                    field={f}
                    selected={outline.selectedId === f.fieldId}
                    linked={outline.linkedFieldIds.has(f.fieldId)}
                    onClick={() => outline.onSelectField(f.fieldId)}
                  />
                ))}
                {g.fields.length === 0 && (
                  <p className="px-2 py-1 text-[10px] text-muted-foreground/70">暂无字段</p>
                )}
              </div>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={outline.onAddGroup}
        className="flex w-full items-center justify-center gap-1 rounded-md border border-dashed py-1.5 text-xs text-muted-foreground transition-colors hover:border-brand/50 hover:text-brand"
      >
        <FolderPlus className="size-3.5" />
        新建分组
      </button>
    </div>
  );
}

function OutlineItemRow({
  field,
  selected,
  linked,
  onClick,
}: {
  field: DynamicFormField;
  selected: boolean;
  linked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
        selected ? "bg-brand/10 font-medium text-brand" : "text-foreground/85 hover:bg-muted",
      )}
    >
      <FieldTypeIcon
        type={field.type}
        customType={field.customType}
        className={selected ? "text-brand" : "text-muted-foreground"}
      />
      <span className="min-w-0 flex-1 truncate">{field.title}</span>
      {field.required === "1" && (
        <span className="size-1.5 shrink-0 rounded-full bg-destructive" aria-label="必填" />
      )}
      {field.visible === false && <EyeOff className="size-3 shrink-0 text-muted-foreground" />}
      {linked && <GitBranch className="size-3 shrink-0 text-brand" />}
    </button>
  );
}

// 「添加字段到目标分组」对话框（方案 A1 列表单选样式，无嵌套 portal 下拉，兼容 Dialog 内滚轮）。
function AddFieldDialog({
  label,
  type,
  customType,
  groups,
  onClose,
  onConfirm,
}: {
  label: string;
  type?: DynamicFormFieldType;
  customType?: string;
  groups: FieldPaletteGroupOption[];
  onClose: () => void;
  onConfirm: (containerId: string, newGroupName?: string) => void;
}) {
  const [selected, setSelected] = useState<string>(UNGROUPED_ID);
  const [newName, setNewName] = useState("");

  const isCreating = selected === "__new__";
  const canSubmit = !isCreating || newName.trim().length > 0;

  function submit() {
    if (!canSubmit) return;
    if (isCreating) onConfirm("", newName.trim());
    else onConfirm(selected);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-surface sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            {type && (
              <span className="flex size-7 items-center justify-center rounded-md bg-brand/10 text-brand">
                <FieldTypeIcon type={type} customType={customType} className="size-4" />
              </span>
            )}
            <span className="truncate">添加「{label}」到</span>
          </DialogTitle>
        </DialogHeader>

        <div className="max-h-72 space-y-1.5 overflow-y-auto py-1">
          <button
            type="button"
            onClick={() => setSelected(UNGROUPED_ID)}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
              selected === UNGROUPED_ID
                ? "border-brand bg-brand/8 font-medium text-foreground"
                : "border-border/80 bg-background text-muted-foreground hover:border-foreground/25 hover:text-foreground",
            )}
          >
            <span className="flex-1">未分组</span>
            {selected === UNGROUPED_ID && <Check className="size-3.5 text-brand" />}
          </button>

          {groups.map((g) => {
            const active = selected === g.key;
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => setSelected(g.key)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                  active
                    ? "border-brand bg-brand/8 font-medium text-foreground"
                    : "border-border/80 bg-background text-muted-foreground hover:border-foreground/25 hover:text-foreground",
                )}
              >
                <span className="h-3 w-0.5 shrink-0 rounded-full bg-brand" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{g.name || "未命名分组"}</span>
                {active && <Check className="size-3.5 text-brand" />}
              </button>
            );
          })}

          <div
            className={cn(
              "rounded-lg border px-3 py-2 transition-colors",
              isCreating ? "border-brand bg-brand/6" : "border-dashed border-border",
            )}
          >
            <button
              type="button"
              onClick={() => setSelected("__new__")}
              className="flex w-full items-center gap-2 text-left text-xs font-medium text-brand"
            >
              <FolderPlus className="size-3.5 shrink-0" />
              <span className="flex-1">新建分组并添加</span>
              {isCreating && <Check className="size-3.5" />}
            </button>
            {isCreating && (
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submit();
                  }
                }}
                placeholder="输入新分组名称"
                className="mt-2 h-8 text-xs"
                autoFocus
              />
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>
            取消
          </Button>
          <Button size="sm" disabled={!canSubmit} onClick={submit}>
            添加
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

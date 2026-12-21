"use client";

import { useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, LayoutTemplate, Layers, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  DynamicFormField,
  DynamicFormFieldGroupTemplate,
  DynamicFormFieldType,
  FieldTypeDescriptor,
} from "@/types";
import { useDynamicFormFieldTypes } from "@/hooks/useDynamicFormFieldTypes";
import { filterFieldPalette } from "./fields/registry";
import { useDismissOnOutside } from "./fields/useDismissOnOutside";
import { fieldFromTemplate, groupFromTemplate } from "@/app/console/form/fieldTemplate";
import { UNGROUPED_ID } from "./designer-state";
import { TemplatePickerDialog } from "./TemplatePickerDialog";
import { GroupTemplatePickerDialog } from "./GroupTemplatePickerDialog";

export interface FieldPaletteGroupOption {
  key: string;
  name: string;
}

type PendingAdd =
  | { kind: "basic"; type: DynamicFormFieldType; label: string }
  | { kind: "custom"; customType: string; label: string; descriptor: FieldTypeDescriptor };

// 左栏字段库：顶部「从模板插入」/「从组合模板插入」+ 分组列出所有基础字段与后端注册自定义组件，点击弹出「添加到分组」对话框。
export function FieldPalette({
  groups,
  onAdd,
  onAddTemplate,
  onAddGroupTemplate,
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
}) {
  const { customDescriptors } = useDynamicFormFieldTypes();
  const [pending, setPending] = useState<PendingAdd | null>(null);
  // 模板插入：选中的模板已转换为字段（fieldId 已重生成、id/value 已剥），待选目标分组。
  const [pendingTemplate, setPendingTemplate] = useState<{
    title: string;
    field: DynamicFormField;
  } | null>(null);
  // 组合模板插入：选中的组合模板（groupFromTemplate 在 FormDesigner 插入时转换），待选目标分组。
  const [pendingGroupTemplate, setPendingGroupTemplate] =
    useState<DynamicFormFieldGroupTemplate | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [groupPickerOpen, setGroupPickerOpen] = useState(false);
  const [search, setSearch] = useState("");

  const { basicGroups: filteredBasicGroups, customItems: filteredCustom } = useMemo(
    () => filterFieldPalette(customDescriptors, search),
    [customDescriptors, search],
  );

  const hasAny = filteredBasicGroups.length > 0 || filteredCustom.length > 0;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 flex-col gap-1.5 border-b p-3">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setPickerOpen(true)}
        >
          <LayoutTemplate className="h-4 w-4" />
          从模板插入
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setGroupPickerOpen(true)}
        >
          <Layers className="h-4 w-4" />
          从组合模板插入
        </Button>
        <div className="relative mt-0.5">
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索字段 / 自定义组件"
            className="h-8 pl-7 pr-7 text-xs"
          />
          {search && (
            <button
              type="button"
              aria-label="清空搜索"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
        {!hasAny ? (
          <p className="py-6 text-center text-xs text-muted-foreground">无匹配字段</p>
        ) : (
          <>
            {filteredBasicGroups.map(({ group, items }) => (
              <div key={group}>
                <div className="mb-1.5 px-1 text-xs font-medium text-muted-foreground">{group}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {items.map((m) => (
                    <button
                      key={m.type}
                      type="button"
                      onClick={() => setPending({ kind: "basic", type: m.type, label: m.label })}
                      className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1.5 text-left text-sm transition-colors hover:border-brand hover:bg-accent"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate">{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {filteredCustom.length > 0 && (
              <div>
                <div className="mb-1.5 px-1 text-xs font-medium text-muted-foreground">自定义</div>
                <div className="flex flex-col gap-1.5">
                  {filteredCustom.map((d) => {
                    const ct = d.customType!;
                    return (
                      <button
                        key={ct}
                        type="button"
                        onClick={() =>
                          setPending({ kind: "custom", customType: ct, label: d.label || ct, descriptor: d })
                        }
                        className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1.5 text-left text-sm transition-colors hover:border-brand hover:bg-accent"
                      >
                        <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate">{d.label || ct}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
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
          // 校验可解析（fieldsTemplate 合法）才进分组选择；真正转换在 FormDesigner 插入时做。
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
          }}
        />
      )}
      {pendingTemplate != null && (
        <AddFieldDialog
          label={pendingTemplate.title}
          groups={groups}
          onClose={() => setPendingTemplate(null)}
          onConfirm={(containerId, newGroupName) => {
            onAddTemplate(pendingTemplate.field, containerId, newGroupName);
            setPendingTemplate(null);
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
          }}
        />
      )}
    </div>
  );
}

type GroupTarget =
  | { kind: "ungrouped" }
  | { kind: "group"; key: string; name: string }
  | { kind: "new"; name: string };

// 「添加字段到分组」对话框：内联下拉选已有分组（按 key 标识，避免重名碰撞）/ 未分组 / 新建分组（不 portal，防 Dialog 滚轮被挡）。
function AddFieldDialog({
  label,
  groups,
  onClose,
  onConfirm,
}: {
  label: string;
  groups: FieldPaletteGroupOption[];
  onClose: () => void;
  onConfirm: (containerId: string, newGroupName?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<GroupTarget>({ kind: "ungrouped" });
  const [query, setQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useDismissOnOutside(open, dropdownRef, () => setOpen(false));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? groups.filter((g) => g.name.toLowerCase().includes(q)) : groups;
  }, [groups, query]);

  const trimmed = query.trim();
  const canCreate = trimmed !== "" && !groups.some((g) => g.name === trimmed);
  const display =
    target.kind === "ungrouped"
      ? "未分组"
      : target.kind === "new"
        ? `新建分组：${target.name}`
        : target.name || "未命名分组";

  function confirm() {
    if (target.kind === "ungrouped") {
      onConfirm(UNGROUPED_ID);
    } else if (target.kind === "new") {
      onConfirm("", target.name);
    } else {
      onConfirm(target.key);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>添加「{label}」</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Label>目标分组</Label>
          <div ref={dropdownRef} className="relative">
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="w-full justify-between font-normal"
            >
              <span className="truncate">{display}</span>
              <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
            </Button>
            {open && (
              <div className="absolute left-0 top-full z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
                <div className="border-b p-1.5">
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="搜索或输入新分组名..."
                    className="h-8 text-xs"
                    autoFocus
                  />
                </div>
                <div className="max-h-56 overflow-y-auto p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTarget({ kind: "ungrouped" });
                      setQuery("");
                      setOpen(false);
                    }}
                    className="flex w-full items-center rounded px-2 py-1.5 text-left text-sm hover:bg-muted"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4 shrink-0",
                        target.kind === "ungrouped" ? "opacity-100" : "opacity-0",
                      )}
                    />
                    未分组
                  </button>
                  {filtered.map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => {
                        setTarget({ kind: "group", key: g.key, name: g.name });
                        setQuery("");
                        setOpen(false);
                      }}
                      className="flex w-full items-center rounded px-2 py-1.5 text-left text-sm hover:bg-muted"
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4 shrink-0",
                          target.kind === "group" && target.key === g.key
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                      <span className="truncate">{g.name || "未命名分组"}</span>
                    </button>
                  ))}
                  {filtered.length === 0 && !canCreate && (
                    <p className="px-2 py-2 text-center text-xs text-muted-foreground">无匹配分组</p>
                  )}
                  {canCreate && (
                    <button
                      type="button"
                      onClick={() => {
                        setTarget({ kind: "new", name: trimmed });
                        setQuery("");
                        setOpen(false);
                      }}
                      className="flex w-full items-center rounded px-2 py-1.5 text-left text-sm text-brand hover:bg-muted"
                    >
                      <Plus className="mr-2 h-4 w-4 shrink-0" />
                      <span className="truncate">新建分组「{trimmed}」</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button onClick={confirm}>添加</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

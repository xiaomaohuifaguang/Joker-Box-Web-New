"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, LayoutGrid, LayoutTemplate, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import {
  addDynamicFormFieldGroupTemplate,
  getDynamicFormFieldGroupTemplateInfo,
  updateDynamicFormFieldGroupTemplate,
} from "@/lib/api/dynamicFormFieldGroupTemplate";
import { notifyApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  DynamicFormFieldGroupTemplate,
  DynamicFormFieldType,
  FieldTypeDescriptor,
} from "@/types";
import { useDynamicFormFieldTypes } from "@/hooks/useDynamicFormFieldTypes";
import {
  useDesignerState,
  emptyState,
  UNGROUPED_ID,
  type DesignerState,
} from "@/app/console/form/dynamicForm-manager/_components/designer-state";
import {
  createField,
  filterFieldPalette,
} from "@/app/console/form/dynamicForm-manager/_components/fields/registry";
import { createCustomField } from "@/app/console/form/dynamicForm-manager/_components/fields/custom/registry";
import { FormCanvas } from "@/app/console/form/dynamicForm-manager/_components/FormCanvas";
import { FieldConfigPanel } from "@/app/console/form/dynamicForm-manager/_components/FieldConfigPanel";
import { LinkagePanel } from "@/app/console/form/dynamicForm-manager/_components/LinkagePanel";
import { TemplatePickerDialog } from "@/app/console/form/dynamicForm-manager/_components/TemplatePickerDialog";
import { FormPreviewDialog } from "@/app/console/form/dynamicForm-manager/_components/FormPreviewDialog";
import { fieldFromTemplate, fieldsFromTemplate, rulesFromTemplate } from "@/app/console/form/fieldTemplate";

const EMPTY: DynamicFormFieldGroupTemplate = {
  id: 0,
  title: "",
  description: "",
  fieldsTemplate: "",
  linkageRules: "",
};

// 字段组合模板新增/编辑弹窗：宽弹窗三栏——左字段列表 / 中画布 / 右配置+联动。
// fieldsTemplate = JSON.stringify(未分组 DynamicFormField[])，linkageRules = JSON.stringify(联动规则)。
// 单次引用后无关联：插入时重新生成 fieldId/sort，改模板不影响已插入表单。
export function DynamicFormFieldGroupTemplateFormDialog({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: DynamicFormFieldGroupTemplate | null;
  onSuccess: () => void;
}) {
  const { customDescriptors } = useDynamicFormFieldTypes(open);
  const [form, setForm] = useState<DynamicFormFieldGroupTemplate>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [infoError, setInfoError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [typeSearch, setTypeSearch] = useState("");

  const { basicGroups: filteredBasicGroups, customItems: filteredCustom } = useMemo(
    () => filterFieldPalette(customDescriptors, typeSearch),
    [customDescriptors, typeSearch],
  );

  const designer = useDesignerState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedField = designer.state.fields.find((f) => f.fieldId === selectedId) ?? null;
  // 详情字段在 designer.reset 后读取（effect 内）；编辑回填与 designer 初始化顺序用 openKey 区分。
  const editingId = editing?.id ?? null;
  const [prev, setPrev] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: null,
  });
  if (prev.open !== open || prev.id !== editingId) {
    setPrev({ open, id: editingId });
    if (open) {
      setDetailLoading(!!editing);
      setInfoError(false);
      setTypeSearch("");
      setForm(EMPTY);
      setSelectedId(null);
      // 每次打开先清旧画布状态，防止编辑态加载中/失败时残留上一条模板数据。
      designer.reset(emptyState());
      if (!editing) {
        const f = createField("INPUT", 0);
        designer.addField(f, UNGROUPED_ID);
        setSelectedId(f.fieldId);
      }
    }
  }

  useEffect(() => {
    if (!open || editingId == null) return;
    let cancelled = false;
    getDynamicFormFieldGroupTemplateInfo(editingId)
      .then((d) => {
        if (cancelled) return;
        setForm(d);
        const fields = fieldsFromTemplate(d.fieldsTemplate);
        // 字段保留原始 fieldId（fieldsFromTemplate 不再重生成），与规则引用天然一致；
        // 若字段解析失败重置为默认字段，同步清空失效联动规则防止悬空引用。
        const rules = fields ? rulesFromTemplate(d.linkageRules) : [];
        if (!fields) {
          toast.warning("字段模板内容无法解析，已重置为默认字段");
        }
        const nextState: DesignerState = {
          name: "",
          description: "",
          fields: fields ?? [createField("INPUT", 0)],
          groups: [],
          linkageRules: rules,
        };
        designer.reset(nextState);
        setSelectedId(nextState.fields[0]?.fieldId ?? null);
      })
      .catch((err) => {
        if (!cancelled) {
          notifyApiError(err, "加载详情失败");
          setInfoError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingId, reloadKey]);

  function addBlankField(type: DynamicFormFieldType) {
    const f = createField(type, designer.state.fields.length);
    designer.addField(f, UNGROUPED_ID);
    setSelectedId(f.fieldId);
  }

  function addBlankCustomField(customType: string, descriptor?: FieldTypeDescriptor) {
    const f = createCustomField(customType, designer.state.fields.length, descriptor);
    designer.addField(f, UNGROUPED_ID);
    setSelectedId(f.fieldId);
  }

  async function submit() {
    if (!form.title?.trim()) {
      toast.error("请填写模板标题");
      return;
    }
    if (designer.state.fields.length === 0) {
      toast.error("请至少添加一个字段");
      return;
    }
    setBusy(true);
    const common = {
      title: form.title.trim(),
      description: form.description?.trim() || undefined,
      fieldsTemplate: JSON.stringify(designer.state.fields),
      linkageRules: JSON.stringify(designer.state.linkageRules),
    };
    try {
      if (editing) {
        await updateDynamicFormFieldGroupTemplate({ id: editing.id, ...common });
        toast.success("已保存");
      } else {
        await addDynamicFormFieldGroupTemplate(common);
        toast.success("已新增");
      }
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      notifyApiError(err, "操作失败");
    } finally {
      setBusy(false);
    }
  }

  const allFields = designer.state.fields;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ObsidianDialogContent
        icon={LayoutGrid}
        title={editing ? "编辑字段组合模板" : "新增字段组合模板"}
        description="组合一组字段及其联动规则，保存为可复用的模板，插入设计器后为一组字段"
        className="sm:max-w-6xl"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={detailLoading || infoError || designer.state.fields.length === 0}
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="size-3.5" />
              预览
            </Button>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button size="sm" onClick={submit} disabled={busy || detailLoading || infoError}>
              {busy ? "保存中…" : "保存"}
            </Button>
          </>
        }
      >

        {detailLoading ? (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : infoError ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-muted-foreground">加载字段组合模板详情失败</p>
            <Button
              variant="outline"
              onClick={() => {
                setInfoError(false);
                setDetailLoading(true);
                setReloadKey((k) => k + 1);
              }}
            >
              重试
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* 模板元信息 */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">模板标题 *</Label>
                <Input
                  value={form.title ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="如：地址信息组"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">描述</Label>
                <Input
                  value={form.description ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="模板用途说明"
                />
              </div>
            </div>

            {/* 三栏：字段类型列表 / 画布 / 配置+联动 */}
            <div className="grid gap-3 md:grid-cols-[10rem_minmax(0,1fr)_17rem]">
              {/* 左：字段类型列表（支持搜索 + 从模板插入） */}
              <div className="flex max-h-[52vh] flex-col overflow-hidden rounded-lg border">
                <div className="flex shrink-0 flex-col gap-1.5 border-b p-2">
                  <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
                    <LayoutTemplate className="h-3.5 w-3.5" />
                    从模板插入
                  </Button>
                  <div className="relative">
                    <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={typeSearch}
                      onChange={(e) => setTypeSearch(e.target.value)}
                      placeholder="搜索字段"
                      className="h-7 pl-7 pr-7 text-xs"
                    />
                    {typeSearch && (
                      <button
                        type="button"
                        aria-label="清空搜索"
                        onClick={() => setTypeSearch("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
                  {filteredBasicGroups.length === 0 && filteredCustom.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">无匹配字段</p>
                  ) : (
                    <>
                      {filteredBasicGroups.map(({ group, items }) => (
                        <div key={group}>
                          <div className="mb-1 px-1 text-xs font-medium text-muted-foreground">
                            {group}
                          </div>
                          <div className="flex flex-col gap-1">
                            {items.map((m) => (
                              <button
                                key={m.type}
                                type="button"
                                onClick={() => addBlankField(m.type)}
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
                          <div className="mb-1 px-1 text-xs font-medium text-muted-foreground">
                            自定义
                          </div>
                          <div className="flex flex-col gap-1">
                            {filteredCustom.map((d) => {
                              const ct = d.customType!;
                              return (
                                <button
                                  key={ct}
                                  type="button"
                                  onClick={() => addBlankCustomField(ct, d)}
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
              </div>

              {/* 中：画布（复用设计器 FormCanvas；hideUngroupedTitle=整个集合就是一个、无分组） */}
              <div className="max-h-[52vh] min-h-0 overflow-hidden rounded-lg border">
                <FormCanvas
                  designer={designer}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  hideUngroupedTitle
                />
              </div>

              {/* 右：配置 / 联动 两 Tab */}
              <div className="max-h-[52vh] min-h-0 overflow-hidden rounded-lg border">
                <Tabs defaultValue="field" className="flex h-full flex-col">
                  <TabsList className="m-2 mb-0 grid w-auto grid-cols-2">
                    <TabsTrigger value="field">字段配置</TabsTrigger>
                    <TabsTrigger value="linkage">
                      联动规则（{designer.state.linkageRules.length}）
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="field" className="mt-2 min-h-0 flex-1 overflow-hidden">
                    <FieldConfigPanel
                      field={selectedField}
                      allFields={allFields}
                      linkageRules={designer.state.linkageRules}
                      onChange={(patch) => selectedId && designer.updateField(selectedId, patch)}
                    />
                  </TabsContent>
                  <TabsContent value="linkage" className="mt-2 min-h-0 flex-1 overflow-hidden">
                    <LinkagePanel designer={designer} />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </div>
        )}
      </ObsidianDialogContent>

      {/* 联动规则预览：真实控件渲染引擎（DynamicFormRenderer），改值即联动求值，可交互+提交校验。 */}
      <FormPreviewDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        state={{
          name: form.title || "字段组合预览",
          description: form.description ?? "",
          fields: designer.state.fields,
          groups: [],
          linkageRules: designer.state.linkageRules,
        }}
      />

      <TemplatePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPick={(tpl) => {
          const field = fieldFromTemplate(tpl, designer.state.fields.length);
          if (!field) {
            toast.error("字段模板内容无法解析");
            return;
          }
          designer.addField(field, UNGROUPED_ID);
          setSelectedId(field.fieldId);
        }}
      />
    </Dialog>
  );
}

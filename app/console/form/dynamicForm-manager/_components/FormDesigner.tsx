"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { toast } from "sonner";
import {
  ArrowLeft,
  Eye,
  GitBranch,
  GripVertical,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Save,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  addDynamicForm,
  getDynamicFormInfo,
  getPublishedForms,
  updateDynamicForm,
} from "@/lib/api/dynamicForm";
import { notifyApiError } from "@/lib/api";
import { useDynamicFormFieldTypes } from "@/hooks/useDynamicFormFieldTypes";
import { cn, randomId } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  DynamicFormField,
  DynamicFormFieldGroup,
  DynamicFormFieldGroupTemplate,
  DynamicFormFieldType,
  DynamicFormLinkageRule,
  DynamicFormPublishedVersion,
  FieldTypeDescriptor,
} from "@/types";
import {
  useDesignerState,
  toPayload,
  stateFromForm,
  UNGROUPED_ID,
  groupKey,
} from "./designer-state";
import { FIELD_REGISTRY, createField } from "./fields/registry";
import { createCustomField } from "./fields/custom/registry";
import { groupFromTemplate } from "@/app/console/form/fieldTemplate";
import {
  FieldTypeIcon,
  designerCollisionDetection,
  extractRuleTriggerFieldIds,
  snapOverlayToCursor,
} from "./FieldTypeMeta";
import { FieldPalette } from "./FieldPalette";
import { FormCanvas } from "./FormCanvas";
import { FieldConfigPanel, FormMetaInspector } from "./FieldConfigPanel";
import { LinkagePanel } from "./LinkagePanel";
import { LinkageRuleEditor } from "./LinkageRuleEditor";
import { GroupFieldPickerDialog } from "./GroupFieldPickerDialog";
import { FormPreviewDialog } from "./FormPreviewDialog";

type ViewportMode = "desktop" | "tablet" | "mobile";

function subscribeViewport(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}
function getViewportSnapshot(): ViewportMode {
  if (window.innerWidth < 768) return "mobile";
  if (window.innerWidth < 1200) return "tablet";
  return "desktop";
}
function getServerViewportSnapshot(): ViewportMode {
  return "desktop";
}

type ActiveDragMeta =
  | { kind: "palette"; type: DynamicFormFieldType; customType?: string; label: string }
  | { kind: "group"; group: DynamicFormFieldGroup }
  | { kind: "field"; field: DynamicFormField }
  | null;

// 表单设计器（方案 A1 · 静纸画室）：
// - 单行融合顶栏（返回 / 折叠 / 原地表单名 / 版本切换 / 联动抽屉 / 预览 / 保存）
// - 左栏「组件库 | 结构大纲」双模式（点击弹选分组框，拖拽直落画布；发布只读态彻底不渲染左栏）
// - 居中书卷画纸（未分组与各分组均带「+ 添加字段」、分组拖拽排序 + ↑/↓ 排序）
// - 右栏纯上下文检查器（未选中=表单设置；选中=分节属性 + 关联联动）
// - 顶栏「联动规则」宽幅抽屉（悬停规则同步高亮画布触发/目标字段）
// - 响应式：桌面三栏可收起，平板侧滑抽屉，手机单列 + 底部悬浮栏
export function FormDesigner({
  id,
  version,
  readOnly = false,
  onBack,
  onSaved,
}: {
  id: string | null;
  version?: string;
  readOnly?: boolean;
  onBack: () => void;
  onSaved: (newId: string) => void;
}) {
  const { customDescriptors } = useDynamicFormFieldTypes();
  const [loading, setLoading] = useState(!!id);
  const [switching, setSwitching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewVersion, setViewVersion] = useState<string | undefined>(version);
  const [published, setPublished] = useState<DynamicFormPublishedVersion | null>(null);

  // 响应式视口（useSyncExternalStore 避 hydration 闪烁与 effect 同步 setState）+ 按视口记忆面板折叠状态
  const viewport = useSyncExternalStore(
    subscribeViewport,
    getViewportSnapshot,
    getServerViewportSnapshot,
  );
  const [leftOpenByVp, setLeftOpenByVp] = useState<Record<ViewportMode, boolean>>({
    desktop: true,
    tablet: false,
    mobile: false,
  });
  const [rightOpenByVp, setRightOpenByVp] = useState<Record<ViewportMode, boolean>>({
    desktop: true,
    tablet: false,
    mobile: false,
  });
  const leftOpen = leftOpenByVp[viewport];
  const rightOpen = rightOpenByVp[viewport];
  const setLeftOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setLeftOpenByVp((m) => ({
        ...m,
        [viewport]: typeof next === "function" ? next(m[viewport]) : next,
      }));
    },
    [viewport],
  );
  const setRightOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setRightOpenByVp((m) => ({
        ...m,
        [viewport]: typeof next === "function" ? next(m[viewport]) : next,
      }));
    },
    [viewport],
  );

  // A1 联动抽屉 + 全局托管联动编辑器 + 悬停高亮规则
  const [linkageDrawerOpen, setLinkageDrawerOpen] = useState(false);
  const [hoveredRule, setHoveredRule] = useState<DynamicFormLinkageRule | null>(null);
  const [ruleEditorOpen, setRuleEditorOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<{
    index: number;
    rule: DynamicFormLinkageRule;
  } | null>(null);
  const [defaultTriggerFieldId, setDefaultTriggerFieldId] = useState<string | null>(null);

  // 分组「+ 添加字段」弹窗目标容器 ID
  const [pickerTargetId, setPickerTargetId] = useState<string | null>(null);

  // 统一拖拽状态
  const [activeDrag, setActiveDrag] = useState<ActiveDragMeta>(null);
  const [activeOriginContainerId, setActiveOriginContainerId] = useState<string | null>(null);
  const [overContainerId, setOverContainerId] = useState<string | null>(null);
  const [overFieldId, setOverFieldId] = useState<string | null>(null);

  const designer = useDesignerState();

  // 编辑态拉取历史发布版本列表供切换
  useEffect(() => {
    if (!id || readOnly) return;
    let cancelled = false;
    getPublishedForms(id)
      .then((list) => {
        if (cancelled) return;
        const mine = list.find((x) => x.formId === id) ?? list[0] ?? null;
        setPublished(mine);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, readOnly]);

  // 加载详情
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    getDynamicFormInfo(id, viewVersion)
      .then((form) => {
        if (!cancelled) designer.reset(stateFromForm(form));
      })
      .catch(() => !cancelled && toast.error("加载表单失败"))
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setSwitching(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, viewVersion]);

  const isMobile = viewport === "mobile";
  const isOverlay = viewport !== "desktop";
  const showLeft = !readOnly && leftOpen;

  const allFields = useMemo(
    () => [...designer.state.fields, ...designer.state.groups.flatMap((g) => g.fields)],
    [designer.state],
  );

  const selectedField = useMemo(() => {
    if (!selectedId) return null;
    return allFields.find((f) => f.fieldId === selectedId) ?? null;
  }, [allFields, selectedId]);

  const groupOptions = useMemo(
    () => designer.state.groups.map((g) => ({ key: groupKey(g), name: g.name })),
    [designer.state.groups],
  );

  const fieldGroupsForRule = useMemo(
    () => [
      ...(designer.state.fields.length > 0
        ? [{ key: UNGROUPED_ID, title: "未分组", fields: designer.state.fields }]
        : []),
      ...designer.state.groups.map((g) => ({
        key: groupKey(g),
        title: g.name || "分组",
        fields: g.fields,
      })),
    ],
    [designer.state.fields, designer.state.groups],
  );

  const linkedFieldIds = useMemo(() => {
    const ids = new Set<string>();
    for (const r of designer.state.linkageRules) {
      if (!r.enable) continue;
      if (r.targetFieldId) ids.add(r.targetFieldId);
      for (const tid of extractRuleTriggerFieldIds(r)) ids.add(tid);
    }
    return ids;
  }, [designer.state.linkageRules]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function locateField(fieldId: string): { containerId: string; index: number; field: DynamicFormField } | null {
    const ui = designer.state.fields.findIndex((f) => f.fieldId === fieldId);
    if (ui >= 0) return { containerId: UNGROUPED_ID, index: ui, field: designer.state.fields[ui] };
    for (const g of designer.state.groups) {
      const gi = g.fields.findIndex((f) => f.fieldId === fieldId);
      if (gi >= 0) return { containerId: groupKey(g), index: gi, field: g.fields[gi] };
    }
    return null;
  }

  function containerNameOf(cid: string): string {
    if (cid === UNGROUPED_ID) return "未分组";
    return designer.state.groups.find((g) => groupKey(g) === cid)?.name || "未命名分组";
  }

  function resolveContainerOfDroppable(droppableId: string): string | null {
    if (droppableId.startsWith("container:")) return droppableId.slice("container:".length);
    if (droppableId.startsWith("field:")) {
      return locateField(droppableId.slice("field:".length))?.containerId ?? null;
    }
    return null;
  }

  function handleDragStart(e: DragStartEvent) {
    const rawId = String(e.active.id);
    if (rawId.startsWith("palette:basic:")) {
      const type = rawId.slice("palette:basic:".length) as DynamicFormFieldType;
      const meta = FIELD_REGISTRY[type];
      if (meta) {
        setActiveDrag({ kind: "palette", type, label: meta.label });
        setActiveOriginContainerId(null);
      }
    } else if (rawId.startsWith("palette:custom:")) {
      const ct = rawId.slice("palette:custom:".length);
      const desc = customDescriptors.find((d) => d.customType === ct);
      setActiveDrag({
        kind: "palette",
        type: "CUSTOM",
        customType: ct,
        label: desc?.label || ct,
      });
      setActiveOriginContainerId(null);
    } else if (rawId.startsWith("group:")) {
      const gKey = rawId.slice("group:".length);
      const g = designer.state.groups.find((x) => groupKey(x) === gKey);
      if (g) {
        setActiveDrag({ kind: "group", group: g });
        setActiveOriginContainerId(null);
      }
    } else if (rawId.startsWith("field:")) {
      const fid = rawId.slice("field:".length);
      const loc = locateField(fid);
      if (loc) {
        setActiveDrag({ kind: "field", field: loc.field });
        setActiveOriginContainerId(loc.containerId);
      }
    }
  }

  function handleDragOver(e: DragOverEvent) {
    const rawId = String(e.active.id);
    if (rawId.startsWith("group:") || !e.over) {
      setOverContainerId(null);
      setOverFieldId(null);
      return;
    }
    const rawOver = String(e.over.id);
    setOverContainerId(resolveContainerOfDroppable(rawOver));
    setOverFieldId(rawOver.startsWith("field:") ? rawOver.slice("field:".length) : null);
  }

  function clearDragState() {
    setActiveDrag(null);
    setActiveOriginContainerId(null);
    setOverContainerId(null);
    setOverFieldId(null);
  }

  function expandGroupIfCollapsed(containerId: string) {
    if (!containerId || containerId === UNGROUPED_ID) return;
    const g = designer.state.groups.find((x) => groupKey(x) === containerId);
    if (g?.collapsed === "1") designer.updateGroup(containerId, { collapsed: "0" });
  }

  function handleDragEnd(e: DragEndEvent) {
    const rawActive = String(e.active.id);
    const rawOver = e.over ? String(e.over.id) : null;
    clearDragState();
    if (readOnly || !rawOver) return;

    // 1. 分组间排序
    if (rawActive.startsWith("group:") && rawOver.startsWith("group:")) {
      const fromKey = rawActive.slice("group:".length);
      const toKey = rawOver.slice("group:".length);
      const toIdx = designer.state.groups.findIndex((g) => groupKey(g) === toKey);
      if (toIdx >= 0) designer.moveGroup(fromKey, toIdx);
      return;
    }

    // 2. 组件库拖入画布（按释放中线判断插入目标字段上方还是下方）
    if (rawActive.startsWith("palette:")) {
      const targetContainer = resolveContainerOfDroppable(rawOver);
      if (!targetContainer) return;
      let targetIndex: number | undefined;
      if (rawOver.startsWith("field:")) {
        const loc = locateField(rawOver.slice("field:".length));
        if (loc) {
          const translated = e.active.rect.current.translated;
          const overRect = e.over?.rect;
          const isAfter =
            translated && overRect
              ? translated.top + translated.height / 2 > overRect.top + overRect.height / 2
              : false;
          targetIndex = isAfter ? loc.index + 1 : loc.index;
        }
      }
      const newField = rawActive.startsWith("palette:basic:")
        ? createField(rawActive.slice("palette:basic:".length) as DynamicFormFieldType, targetIndex ?? 0)
        : (() => {
            const ct = rawActive.slice("palette:custom:".length);
            const desc = customDescriptors.find((d) => d.customType === ct);
            return createCustomField(ct, targetIndex ?? 0, desc);
          })();
      designer.addFieldAt(newField, targetContainer, targetIndex);
      expandGroupIfCollapsed(targetContainer);
      setSelectedId(newField.fieldId);
      toast.success(`已拖入「${containerNameOf(targetContainer)}」`);
      if (isOverlay) setLeftOpen(false);
      return;
    }

    // 3. 字段组内或跨组排序
    if (rawActive.startsWith("field:")) {
      const fid = rawActive.slice("field:".length);
      const targetContainer = resolveContainerOfDroppable(rawOver);
      if (!targetContainer) return;
      const listLen =
        targetContainer === UNGROUPED_ID
          ? designer.state.fields.length
          : (designer.state.groups.find((g) => groupKey(g) === targetContainer)?.fields.length ?? 0);
      const toIdx = rawOver.startsWith("field:")
        ? (locateField(rawOver.slice("field:".length))?.index ?? listLen)
        : listLen;
      designer.moveField(fid, targetContainer, toIdx);
      expandGroupIfCollapsed(targetContainer);
    }
  }

  function insertField(
    buildField: (sort: number) => DynamicFormField,
    containerId: string,
    newGroupName?: string,
  ) {
    if (newGroupName) {
      const field = buildField(0);
      designer.reset({
        ...designer.state,
        groups: [
          ...designer.state.groups,
          {
            name: newGroupName,
            sort: designer.state.groups.length,
            collapsed: "0",
            fields: [field],
            clientId: randomId(),
          },
        ],
      });
      setSelectedId(field.fieldId);
      return;
    }
    if (containerId === UNGROUPED_ID || !containerId) {
      const field = buildField(designer.state.fields.length);
      designer.addField(field, UNGROUPED_ID);
      setSelectedId(field.fieldId);
      return;
    }
    const g = designer.state.groups.find((x) => groupKey(x) === containerId);
    if (g) {
      const field = buildField(g.fields.length);
      designer.addField(field, groupKey(g));
      expandGroupIfCollapsed(groupKey(g));
      setSelectedId(field.fieldId);
    }
  }

  function handleAddField(
    type: DynamicFormFieldType,
    containerId: string,
    newGroupName?: string,
    custom?: { customType: string; descriptor?: FieldTypeDescriptor },
  ) {
    insertField(
      (sort) =>
        type === "CUSTOM" && custom
          ? createCustomField(custom.customType, sort, custom.descriptor)
          : createField(type, sort),
      containerId,
      newGroupName,
    );
  }

  function handleAddTemplateField(
    field: DynamicFormField,
    containerId: string,
    newGroupName?: string,
  ) {
    insertField((sort) => ({ ...field, sort }), containerId, newGroupName);
  }

  function handleAddGroupTemplate(
    tpl: DynamicFormFieldGroupTemplate,
    containerId: string,
    newGroupName?: string,
  ) {
    const created = groupFromTemplate(tpl, 0);
    if (!created) {
      toast.error("组合模板内容无法解析");
      return;
    }
    const { fields, rules } = created;
    if (newGroupName) {
      designer.reset({
        ...designer.state,
        groups: [
          ...designer.state.groups,
          {
            name: newGroupName,
            sort: designer.state.groups.length,
            collapsed: "0",
            fields: fields.map((f, i) => ({ ...f, sort: i })),
            clientId: randomId(),
          },
        ],
        linkageRules: [...designer.state.linkageRules, ...rules],
      });
      setSelectedId(fields[0]?.fieldId ?? null);
      return;
    }
    let containerFields: DynamicFormField[];
    let containerIdResolved: string;
    if (containerId === UNGROUPED_ID || !containerId) {
      containerFields = designer.state.fields;
      containerIdResolved = UNGROUPED_ID;
    } else {
      const g = designer.state.groups.find((x) => groupKey(x) === containerId);
      if (!g) return;
      containerFields = g.fields;
      containerIdResolved = groupKey(g);
    }
    const sortBase = containerFields.length;
    const placed = fields.map((f, i) => ({ ...f, sort: sortBase + i }));
    designer.reset({
      ...designer.state,
      fields:
        containerIdResolved === UNGROUPED_ID
          ? [...designer.state.fields, ...placed]
          : designer.state.fields,
      groups:
        containerIdResolved === UNGROUPED_ID
          ? designer.state.groups
          : designer.state.groups.map((g) =>
              groupKey(g) === containerIdResolved
                ? { ...g, collapsed: "0", fields: [...g.fields, ...placed] }
                : g,
            ),
      linkageRules: [...designer.state.linkageRules, ...rules],
    });
    setSelectedId(placed[0]?.fieldId ?? null);
  }

  function selectAndScrollField(fieldId: string) {
    setSelectedId(fieldId);
    if (isMobile) {
      setLeftOpen(false);
      setLinkageDrawerOpen(false);
    }
    const loc = locateField(fieldId);
    if (loc) expandGroupIfCollapsed(loc.containerId);
    requestAnimationFrame(() => {
      const el = document.querySelector(`[data-designer-field="${fieldId}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function openNewRule(triggerFieldId?: string) {
    setEditingRule(null);
    setDefaultTriggerFieldId(triggerFieldId ?? null);
    setRuleEditorOpen(true);
  }

  function openEditRule(index: number) {
    const target = designer.state.linkageRules[index];
    if (!target) return;
    setDefaultTriggerFieldId(null);
    setEditingRule({ index, rule: target });
    setRuleEditorOpen(true);
  }

  function handleSaveRule(index: number | null, rule: DynamicFormLinkageRule) {
    if (index == null) {
      designer.addRule({ ...rule, sortOrder: designer.state.linkageRules.length });
    } else {
      designer.updateRule(index, rule);
    }
  }

  async function save() {
    const s = designer.state;
    if (!s.name.trim()) {
      toast.error("请输入表单名称");
      return;
    }
    setBusy(true);
    try {
      if (id) {
        await updateDynamicForm(toPayload(s, id));
        toast.success("已保存");
      } else {
        const newId = await addDynamicForm(toPayload(s));
        toast.success("已创建");
        onSaved(newId);
      }
    } catch (err) {
      notifyApiError(err, "保存失败");
    } finally {
      setBusy(false);
    }
  }

  const initialLoading =
    loading &&
    !designer.state.name &&
    designer.state.fields.length === 0 &&
    designer.state.groups.length === 0;
  if (initialLoading) {
    return (
      <div className="flex h-full flex-col gap-4">
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="min-h-0 flex-1 rounded-lg" />
      </div>
    );
  }

  const historyVersions = (published?.versions ?? []).filter(
    (v): v is typeof v & { version: string } => Boolean(v.version),
  );
  const showVersionSwitch = !readOnly && !!id && historyVersions.length > 0;
  const ruleCount = designer.state.linkageRules.length;

  const leftPanelEl = (
    <FieldPalette
      groups={groupOptions}
      onAdd={handleAddField}
      onAddTemplate={handleAddTemplateField}
      onAddGroupTemplate={handleAddGroupTemplate}
      enableDrag={!readOnly}
      onCloseDrawer={isOverlay ? () => setLeftOpen(false) : undefined}
      outline={{
        fields: designer.state.fields,
        groups: designer.state.groups,
        selectedId,
        linkedFieldIds,
        onSelectField: selectAndScrollField,
        onToggleGroupCollapse: (key) => {
          const g = designer.state.groups.find((x) => groupKey(x) === key);
          if (g) designer.updateGroup(key, { collapsed: g.collapsed === "1" ? "0" : "1" });
        },
        onMoveGroup: designer.moveGroup,
        onAddGroup: () => designer.addGroup(`分组 ${designer.state.groups.length + 1}`),
      }}
    />
  );

  const rightPanelEl = (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex h-11 shrink-0 items-center justify-between border-b px-3.5">
        <span className="text-xs font-semibold text-foreground">
          {selectedField ? "字段属性" : "表单设置"}
        </span>
        <div className="flex items-center gap-2">
          {selectedField && (
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="text-[11px] text-muted-foreground hover:text-foreground"
            >
              表单设置
            </button>
          )}
          {isOverlay && (
            <button
              type="button"
              onClick={() => setRightOpen(false)}
              aria-label="关闭属性面板"
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {!selectedField ? (
          <div className="h-full overflow-y-auto">
            <FormMetaInspector
              name={designer.state.name}
              description={designer.state.description}
              fieldCount={allFields.length}
              groupCount={designer.state.groups.length}
              ruleCount={ruleCount}
              readOnly={readOnly}
              onChangeName={(v) => designer.setMeta(v, designer.state.description)}
              onChangeDescription={(v) => designer.setMeta(designer.state.name, v)}
              onOpenLinkage={() => {
                if (isOverlay) setRightOpen(false);
                setLinkageDrawerOpen(true);
              }}
            />
          </div>
        ) : (
          <FieldConfigPanel
            field={selectedField}
            allFields={allFields}
            linkageRules={designer.state.linkageRules}
            readOnly={readOnly}
            onChange={(patch) => selectedId && designer.updateField(selectedId, patch)}
            relatedLinkage={{
              readOnly,
              onOpenAll: () => {
                if (isOverlay) setRightOpen(false);
                setLinkageDrawerOpen(true);
              },
              onToggleRule: (idx) => {
                const r = designer.state.linkageRules[idx];
                if (r) designer.updateRule(idx, { ...r, enable: !r.enable });
              },
              onEditRule: openEditRule,
              onCreateForField: (fid) => openNewRule(fid),
            }}
          />
        )}
      </div>
    </div>
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={designerCollisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={clearDragState}
    >
      <div className="relative flex h-full flex-col overflow-hidden rounded-lg border bg-background">
        {/* 单行融合顶栏 */}
        <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-surface px-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {!isMobile && <span>返回</span>}
          </button>

          {!readOnly && !isMobile && (
            <button
              type="button"
              onClick={() => {
                setLeftOpen((v) => !v);
                if (isOverlay && !leftOpen) {
                  setRightOpen(false);
                  setLinkageDrawerOpen(false);
                  setHoveredRule(null);
                }
              }}
              title={leftOpen ? "收起左侧面板" : "展开左侧面板"}
              aria-label={leftOpen ? "收起左侧面板" : "展开左侧面板"}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground"
            >
              {leftOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}
            </button>
          )}

          <span className="h-4 w-px shrink-0 bg-border" aria-hidden />
          <input
            value={designer.state.name}
            onChange={(e) => designer.setMeta(e.target.value, designer.state.description)}
            readOnly={readOnly}
            aria-label="表单名称"
            placeholder="未命名表单"
            className="min-w-0 max-w-64 flex-1 rounded-sm border-b border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-foreground outline-none transition-colors hover:border-border focus:border-brand"
          />

          {showVersionSwitch && !isMobile && (
            <Select
              value={viewVersion ?? "__draft__"}
              onValueChange={(v) => {
                setHoveredRule(null);
                setSwitching(true);
                setViewVersion(v === "__draft__" ? undefined : v);
              }}
              disabled={switching}
            >
              <SelectTrigger className="h-7 w-40 shrink-0 rounded-full border-border/80 bg-background text-xs" aria-label="版本切换">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="__draft__" className="text-xs">
                  当前草稿
                </SelectItem>
                {historyVersions.map((v) => (
                  <SelectItem key={v.version} value={v.version} className="text-xs">
                    {v.version}
                    {v.version === published?.latestVersion ? "（最新发布）" : ""}
                    {v.publishTime ? ` · ${v.publishTime}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {readOnly && !isMobile && (
            <span className="shrink-0 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              发布态只读{version ? ` · ${version}` : ""}
            </span>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {!isMobile && (
              <Button
                variant={linkageDrawerOpen ? "secondary" : "outline"}
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                  const next = !linkageDrawerOpen;
                  if (!next) {
                    setHoveredRule(null);
                  } else if (isOverlay) {
                    setLeftOpen(false);
                    setRightOpen(false);
                  }
                  setLinkageDrawerOpen(next);
                }}
              >
                <GitBranch className="size-3.5" />
                联动规则 ({ruleCount})
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className={cn("h-8 text-xs", isMobile && "px-2")}
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="size-3.5" />
              {!isMobile && "预览"}
            </Button>
            {!readOnly && (
              <Button
                size="sm"
                className={cn("h-8 text-xs", isMobile && "px-2.5")}
                onClick={save}
                disabled={busy || switching}
              >
                <Save className="size-3.5" />
                {!isMobile && (busy ? "保存中…" : "保存")}
              </Button>
            )}
            {!isMobile && (
              <button
                type="button"
                onClick={() => {
                  setRightOpen((v) => !v);
                  if (isOverlay && !rightOpen) {
                    setLeftOpen(false);
                    setLinkageDrawerOpen(false);
                    setHoveredRule(null);
                  }
                }}
                title={rightOpen ? "收起属性面板" : "展开属性面板"}
                aria-label={rightOpen ? "收起属性面板" : "展开属性面板"}
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground"
              >
                {rightOpen ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
              </button>
            )}
          </div>
        </header>

        {/* 三栏主体 */}
        <div
          className={cn(
            "relative flex min-h-0 flex-1 overflow-hidden transition-opacity",
            switching && "pointer-events-none opacity-50",
          )}
        >
          {/* 桌面内联左栏（发布只读态彻底不渲染） */}
          {!isOverlay && showLeft && (
            <aside className="w-[244px] shrink-0 overflow-hidden border-r bg-surface">
              {leftPanelEl}
            </aside>
          )}

          {/* 中栏画布 */}
          <main className="min-w-0 flex-1 overflow-hidden">
            <FormCanvas
              designer={designer}
              selectedId={selectedId}
              onSelect={setSelectedId}
              readOnly={readOnly}
              managedDnd
              formMeta={{
                name: designer.state.name,
                description: designer.state.description,
                onChangeDesc: (desc) => designer.setMeta(designer.state.name, desc),
              }}
              linkedFieldIds={linkedFieldIds}
              hoveredRule={hoveredRule}
              overContainerId={overContainerId}
              overFieldId={overFieldId}
              dropHintMode={
                !activeDrag || !overContainerId
                  ? null
                  : activeDrag.kind === "palette"
                    ? "add"
                    : activeDrag.kind === "field" && overContainerId !== activeOriginContainerId
                      ? "move"
                      : null
              }
              isGroupDragging={activeDrag?.kind === "group"}
              isPaletteDragging={activeDrag?.kind === "palette"}
              isAnyDragging={activeDrag !== null}
              isMobile={isMobile}
              onAddFieldToContainer={(cid) => setPickerTargetId(cid)}
              onAddGroup={() => designer.addGroup(`分组 ${designer.state.groups.length + 1}`)}
            />
          </main>

          {/* 桌面内联右栏 */}
          {!isOverlay && rightOpen && (
            <aside className="w-[316px] shrink-0 overflow-hidden border-l bg-surface">
              {rightPanelEl}
            </aside>
          )}

          {/* 平板/手机侧滑抽屉 + 遮罩 */}
          {isOverlay && (showLeft || rightOpen) && (
            <>
              <button
                type="button"
                aria-label="关闭抽屉"
                onClick={() => {
                  setLeftOpen(false);
                  setRightOpen(false);
                }}
                className="absolute inset-0 z-30 bg-foreground/20 backdrop-blur-[1px]"
              />
              {showLeft && (
                <aside className="absolute bottom-0 left-0 top-0 z-40 w-[264px] max-w-[82%] border-r bg-surface shadow-xl">
                  {leftPanelEl}
                </aside>
              )}
              {rightOpen && (
                <aside className="absolute bottom-0 right-0 top-0 z-40 w-[304px] max-w-[86%] border-l bg-surface shadow-xl">
                  {rightPanelEl}
                </aside>
              )}
            </>
          )}

          {/* A1 顶栏联动规则宽幅抽屉 */}
          {linkageDrawerOpen && (
            <aside className="absolute bottom-0 right-0 top-0 z-40 flex w-[460px] max-w-[92%] flex-col border-l bg-surface shadow-2xl">
              <div className="flex h-11 shrink-0 items-center justify-between border-b px-4">
                <div className="flex items-center gap-2">
                  <GitBranch className="size-4 text-brand" />
                  <span className="text-xs font-semibold text-foreground">
                    联动规则（{ruleCount}）
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHoveredRule(null);
                    setLinkageDrawerOpen(false);
                  }}
                  aria-label="关闭联动抽屉"
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
              <p className="border-b bg-muted/35 px-4 py-1.5 text-[11px] text-muted-foreground">
                悬停任意规则卡片，画布上对应的触发与目标字段会同步高亮。
              </p>
              <div className="min-h-0 flex-1 overflow-hidden">
                <LinkagePanel
                  designer={designer}
                  readOnly={readOnly}
                  onHoverRule={setHoveredRule}
                  onJumpField={selectAndScrollField}
                  onExternalCreate={() => openNewRule()}
                  onExternalEdit={openEditRule}
                />
              </div>
            </aside>
          )}
        </div>

        {/* 手机端底部悬浮操作栏（只读态不显示组件库入口） */}
        {isMobile && (
          <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center gap-1.5 rounded-xl border border-border bg-surface/95 p-1.5 shadow-lg backdrop-blur">
            {!readOnly && (
              <button
                type="button"
                onClick={() => {
                  setRightOpen(false);
                  setLinkageDrawerOpen(false);
                  setHoveredRule(null);
                  setLeftOpen(true);
                }}
                className="flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-brand px-2 py-2 text-xs font-medium text-primary-foreground"
              >
                <Plus className="size-3.5 shrink-0" />
                组件库
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setLeftOpen(false);
                setLinkageDrawerOpen(false);
                setHoveredRule(null);
                setRightOpen(true);
              }}
              className="flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg border bg-background px-2 py-2 text-xs font-medium text-foreground"
            >
              <SlidersHorizontal className="size-3.5 shrink-0" />
              {readOnly ? "查看属性" : "属性"}
            </button>
            <button
              type="button"
              onClick={() => {
                setLeftOpen(false);
                setRightOpen(false);
                setLinkageDrawerOpen(true);
              }}
              className="flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg border bg-background px-2 py-2 text-xs font-medium text-foreground"
            >
              <GitBranch className="size-3.5 shrink-0" />
              联动 {ruleCount}
            </button>
          </div>
        )}

        {/* 预览弹窗 */}
        <FormPreviewDialog
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          state={designer.state}
        />

        {/* 分组「+ 添加字段」弹窗 */}
        <GroupFieldPickerDialog
          open={pickerTargetId !== null}
          targetName={pickerTargetId ? containerNameOf(pickerTargetId) : ""}
          onClose={() => setPickerTargetId(null)}
          onPickBasic={(type) => {
            if (!pickerTargetId) return;
            const field = createField(type, 0);
            insertField((sort) => ({ ...field, sort }), pickerTargetId);
            toast.success(`已添加到「${containerNameOf(pickerTargetId)}」`);
            setPickerTargetId(null);
          }}
          onPickCustom={(ct, desc) => {
            if (!pickerTargetId) return;
            const field = createCustomField(ct, 0, desc);
            insertField((sort) => ({ ...field, sort }), pickerTargetId);
            toast.success(`已添加到「${containerNameOf(pickerTargetId)}」`);
            setPickerTargetId(null);
          }}
        />

        {/* 统一托管的联动规则编辑器（A1 抽屉 + 右栏关联联动共用） */}
        <LinkageRuleEditor
          open={ruleEditorOpen}
          onClose={() => setRuleEditorOpen(false)}
          fields={allFields}
          fieldGroups={fieldGroupsForRule}
          initial={editingRule}
          defaultTriggerFieldId={defaultTriggerFieldId}
          onSave={handleSaveRule}
        />
      </div>

      {/* 拖拽幽灵：Portal 到 body 并吸附光标，避免任何包含块偏移 */}
      {typeof document !== "undefined" &&
        createPortal(
          <DragOverlay
            zIndex={100}
            dropAnimation={null}
            modifiers={[snapOverlayToCursor]}
            style={{ width: "max-content", height: "auto" }}
          >
            {activeDrag?.kind === "palette" && (
              <div className="pointer-events-none inline-flex items-center gap-2 rounded-lg border border-brand bg-surface px-3 py-2 text-xs font-medium text-foreground shadow-xl">
                <FieldTypeIcon
                  type={activeDrag.type}
                  customType={activeDrag.customType}
                  className="text-brand"
                />
                <span>{activeDrag.label}</span>
              </div>
            )}
            {activeDrag?.kind === "group" && (
              <div className="pointer-events-none inline-flex w-64 items-center gap-2 rounded-lg border border-brand bg-surface px-3 py-2 text-xs font-semibold text-foreground shadow-xl">
                <GripVertical className="size-3.5 text-brand" />
                <span className="min-w-0 flex-1 truncate">{activeDrag.group.name || "未命名分组"}</span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {activeDrag.group.fields.length} 项
                </span>
              </div>
            )}
            {activeDrag?.kind === "field" && (
              <div className="pointer-events-none inline-flex max-w-60 items-center gap-2 rounded-lg border border-brand bg-surface px-3 py-2 text-xs font-medium text-foreground shadow-xl">
                <FieldTypeIcon
                  type={activeDrag.field.type}
                  customType={activeDrag.field.customType}
                  className="text-brand"
                />
                <span className="truncate">{activeDrag.field.title}</span>
              </div>
            )}
          </DragOverlay>,
          document.body,
        )}
    </DndContext>
  );
}

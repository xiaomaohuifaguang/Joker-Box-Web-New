"use client";

import { useCallback, useState } from "react";
import { randomId } from "@/lib/utils";
import type {
  DynamicForm,
  DynamicFormField,
  DynamicFormFieldGroup,
  DynamicFormLinkageNode,
  DynamicFormLinkageRule,
  DynamicFormOption,
  DynamicFormSavePayload,
} from "@/types";
import {
  filterValueByOptions,
  pruneConditionTree,
  reconcileOptionTree,
  splitFieldPath,
} from "./linkage";

// 未分组容器 id（dnd-kit droppable）。
export const UNGROUPED_ID = "__ungrouped__";

// 设计器内部状态：名称/描述 + 未分组字段 + 分组列表。
export interface DesignerState {
  name: string;
  description: string;
  fields: DynamicFormField[]; // 未分组
  groups: DynamicFormFieldGroup[];
  linkageRules: DynamicFormLinkageRule[]; // 联动规则
}

export function emptyState(): DesignerState {
  return { name: "", description: "", fields: [], groups: [], linkageRules: [] };
}

// 从详情 DynamicForm 初始化编辑态（未分组字段 + 分组，分组补 clientId）。
export function stateFromForm(form: DynamicForm): DesignerState {
  return {
    name: form.name ?? "",
    description: form.description ?? "",
    fields: (form.fields ?? []).map((f) => ({ ...f })),
    groups: (form.groups ?? []).map((g) => ({
      ...g,
      clientId: g.id ?? randomId(),
      fields: (g.fields ?? []).map((f) => ({ ...f })),
    })),
    linkageRules: (form.linkageRules ?? []).map((r) => ({ ...r })),
  };
}

function reindexFields(fields: DynamicFormField[]): DynamicFormField[] {
  return fields.map((f, i) => (f.sort === i ? f : { ...f, sort: i }));
}

// 转保存 payload（去掉 clientId，重排字段与分组 sort 保证顺序一致）。
export function toPayload(s: DesignerState, id?: string): DynamicFormSavePayload {
  return {
    id,
    name: s.name.trim(),
    description: s.description.trim() || undefined,
    fields: s.fields.map((f, i) => stripClient({ ...f, sort: i })),
    groups: s.groups.map((g, gi) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      sort: gi,
      collapsed: g.collapsed ?? "0",
      fields: g.fields.map((f, fi) => stripClient({ ...f, sort: fi })),
    })),
    linkageRules: s.linkageRules,
  };
}

function stripClient(f: DynamicFormField): DynamicFormField {
  // 剥离运行时字段（displayValue/displaySummary）与 props 内运行时键（__sourceError/__sourceLoading/__process*），不进保存 payload。
  const { displayValue, displaySummary, ...base } = f;
  void displayValue;
  void displaySummary;
  if (!base.props) return base;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(base.props)) {
    if (!k.startsWith("__")) cleaned[k] = v;
  }
  return { ...base, props: cleaned };
}

// 字段位置索引：fieldId -> 所在容器（UNGROUPED_ID 或 group clientId/id）。
function locateField(
  s: DesignerState,
  fieldId: string,
): { containerId: string; index: number } | null {
  const i = s.fields.findIndex((f) => f.fieldId === fieldId);
  if (i >= 0) return { containerId: UNGROUPED_ID, index: i };
  for (const g of s.groups) {
    const key = groupKey(g);
    const j = g.fields.findIndex((f) => f.fieldId === fieldId);
    if (j >= 0) return { containerId: key, index: j };
  }
  return null;
}

export function groupKey(g: DynamicFormFieldGroup): string {
  return g.clientId ?? g.id ?? g.name;
}

// 规则是否引用了某 fieldId（作为目标或触发字段；触发字段兼容 fieldId.subKey 按 rootFieldId 匹配）。
export function ruleReferencesField(
  rule: DynamicFormLinkageRule,
  fieldId: string,
): boolean {
  if (rule.targetFieldId === fieldId) return true;
  const nodes = rule.conditionTree ?? [];
  const walk = (list: DynamicFormLinkageNode[]): boolean =>
    list.some(
      (n) =>
        (n.nodeType === "CONDITION" &&
          splitFieldPath(n.triggerFieldId).rootFieldId === fieldId) ||
        (n.children ? walk(n.children) : false),
    );
  return walk(nodes);
}

// 收集选项树所有 value（含级联子级）。
function collectOptionValues(list: DynamicFormOption[], into: Set<string>): Set<string> {
  for (const o of list) {
    into.add(o.value);
    if (o.children) collectOptionValues(o.children, into);
  }
  return into;
}

// 选项变更后同步所有引用该字段的规则（清理失效 value + OPTION 树对齐）。
// - 作为触发字段：条件值引用已删 value -> 剔除该条件；原非空条件树被裁空则整条移除（防退化为恒为 true）。
// - 作为目标字段：VALUE 的值失效 -> 清 undefined；OPTION 树以最新 options 为骨架对齐（label 同步/新增默认可见/删失效）。
function syncRulesOnOptionsChange(
  rules: DynamicFormLinkageRule[],
  fieldId: string,
  freshOptions: DynamicFormOption[],
  isCascaderPath: boolean,
): DynamicFormLinkageRule[] {
  const valid = collectOptionValues(freshOptions, new Set());
  const out: DynamicFormLinkageRule[] = [];
  for (const rule of rules) {
    const prevTree = rule.conditionTree ?? [];
    const nextTree = pruneConditionTree(prevTree, fieldId, valid);
    if (prevTree.length > 0 && nextTree.length === 0) continue;
    let next: DynamicFormLinkageRule = { ...rule, conditionTree: nextTree };
    // 目标为该字段：VALUE / OPTION 适配。
    if (next.targetFieldId === fieldId) {
      if (next.actionType === "VALUE" && next.actionValue !== undefined) {
        next = {
          ...next,
          actionValue: filterValueByOptions(next.actionValue, valid, isCascaderPath),
        };
      } else if (next.actionType === "OPTION" && Array.isArray(next.actionValue)) {
        next = {
          ...next,
          actionValue: reconcileOptionTree(freshOptions, next.actionValue as DynamicFormOption[]),
        };
      }
    }
    out.push(next);
  }
  return out;
}

// 设计器状态操作 hook：字段/分组的增删改 + 跨容器移动。
export function useDesignerState(initial?: DynamicForm) {
  const [state, setState] = useState<DesignerState>(() =>
    initial ? stateFromForm(initial) : emptyState(),
  );

  // 一次性初始化/重置整个状态（编辑回显用）。
  const reset = useCallback((next: DesignerState) => setState(next), []);

  const setMeta = useCallback((name: string, description: string) => {
    setState((s) => ({ ...s, name, description }));
  }, []);

  // 取某容器的字段数组（不可变副本）。
  const getContainer = useCallback(
    (s: DesignerState, containerId: string): DynamicFormField[] =>
      containerId === UNGROUPED_ID
        ? s.fields
        : (s.groups.find((g) => groupKey(g) === containerId)?.fields ?? []),
    [],
  );

  // 写回某容器的字段数组（同步重排 sort）。
  const writeContainer = useCallback(
    (
      s: DesignerState,
      containerId: string,
      fields: DynamicFormField[],
    ): DesignerState => {
      const sorted = reindexFields(fields);
      if (containerId === UNGROUPED_ID) return { ...s, fields: sorted };
      return {
        ...s,
        groups: s.groups.map((g) =>
          groupKey(g) === containerId ? { ...g, fields: sorted } : g,
        ),
      };
    },
    [],
  );

  // 新增字段到指定容器末尾。
  const addField = useCallback(
    (field: DynamicFormField, containerId: string) => {
      setState((s) => {
        const arr = [...getContainer(s, containerId), field];
        return writeContainer(s, containerId, arr);
      });
    },
    [getContainer, writeContainer],
  );

  // 新增字段到指定容器的指定索引位置（支持从组件库拖拽插入精确槽位）。
  const addFieldAt = useCallback(
    (field: DynamicFormField, containerId: string, index?: number) => {
      setState((s) => {
        const arr = [...getContainer(s, containerId)];
        const pos = index == null ? arr.length : Math.max(0, Math.min(arr.length, index));
        arr.splice(pos, 0, field);
        return writeContainer(s, containerId, arr);
      });
    },
    [getContainer, writeContainer],
  );

  // 更新字段属性（在 setState 函数式更新内原子计算 optionSource 变化，避免 ref 竞态）。
  const updateField = useCallback(
    (fieldId: string, patch: Partial<DynamicFormField>) => {
      setState((s) => {
        const loc = locateField(s, fieldId);
        if (!loc) return s;
        const prev = getContainer(s, loc.containerId)[loc.index];
        const osChanged =
          "optionSource" in patch &&
          JSON.stringify(patch.optionSource) !== JSON.stringify(prev?.optionSource);
        const shouldClear =
          osChanged && s.linkageRules.some((r) => ruleReferencesField(r, fieldId));
        const arr = getContainer(s, loc.containerId).map((f) =>
          f.fieldId === fieldId ? { ...f, ...patch } : f,
        );
        const next = writeContainer(s, loc.containerId, arr);
        if (shouldClear) {
          return {
            ...next,
            linkageRules: s.linkageRules.filter(
              (r) => !ruleReferencesField(r, fieldId),
            ),
          };
        }
        if (patch.options) {
          return {
            ...next,
            linkageRules: syncRulesOnOptionsChange(
              s.linkageRules,
              fieldId,
              patch.options,
              prev?.type === "CASCADER",
            ),
          };
        }
        return next;
      });
    },
    [getContainer, writeContainer],
  );

  // 删除字段。级联静默删除所有引用该字段的联动规则（目标或触发）。
  const removeField = useCallback(
    (fieldId: string) => {
      setState((s) => {
        const loc = locateField(s, fieldId);
        if (!loc) return s;
        const arr = getContainer(s, loc.containerId).filter(
          (f) => f.fieldId !== fieldId,
        );
        const next = writeContainer(s, loc.containerId, arr);
        return {
          ...next,
          linkageRules: s.linkageRules.filter(
            (r) => !ruleReferencesField(r, fieldId),
          ),
        };
      });
    },
    [getContainer, writeContainer],
  );

  // 移动字段：from 容器 -> to 容器 的 toIndex（跨组拖拽 + 组内排序）。
  const moveField = useCallback(
    (fieldId: string, toContainerId: string, toIndex: number) => {
      setState((s) => {
        const loc = locateField(s, fieldId);
        if (!loc) return s;
        const field = getContainer(s, loc.containerId)[loc.index];
        if (!field) return s;

        // 同容器：toIndex 是目标槽位索引（如 arrayMove），移除后直接插入 toIndex。
        if (loc.containerId === toContainerId) {
          const targetIdx = Math.max(0, Math.min(getContainer(s, loc.containerId).length - 1, toIndex));
          if (targetIdx === loc.index) return s;
          const arr = getContainer(s, loc.containerId).filter(
            (f) => f.fieldId !== fieldId,
          );
          arr.splice(targetIdx, 0, field);
          return writeContainer(s, loc.containerId, arr);
        }
        // 跨容器。
        const fromArr = getContainer(s, loc.containerId).filter(
          (f) => f.fieldId !== fieldId,
        );
        const toArr = [...getContainer(s, toContainerId)];
        toArr.splice(Math.max(0, Math.min(toArr.length, toIndex)), 0, field);
        const next = writeContainer(s, loc.containerId, fromArr);
        return writeContainer(next, toContainerId, toArr);
      });
    },
    [getContainer, writeContainer],
  );

  // 分组操作。
  const addGroup = useCallback((name: string) => {
    setState((s) => ({
      ...s,
      groups: [
        ...s.groups,
        {
          name,
          sort: s.groups.length,
          collapsed: "0",
          fields: [],
          clientId: randomId(),
        },
      ],
    }));
  }, []);

  const updateGroup = useCallback(
    (key: string, patch: Partial<DynamicFormFieldGroup>) => {
      setState((s) => ({
        ...s,
        groups: s.groups.map((g) =>
          groupKey(g) === key ? { ...g, ...patch } : g,
        ),
      }));
    },
    [],
  );

  const removeGroup = useCallback((key: string) => {
    setState((s) => {
      const g = s.groups.find((x) => groupKey(x) === key);
      if (!g) return s;
      // 组内字段回收到未分组并重排 sort，避免丢字段或顺序错乱。
      return {
        ...s,
        fields: reindexFields([...s.fields, ...g.fields]),
        groups: s.groups
          .filter((x) => groupKey(x) !== key)
          .map((x, i) => ({ ...x, sort: i })),
      };
    });
  }, []);

  const moveGroup = useCallback((key: string, toIndex: number) => {
    setState((s) => {
      const from = s.groups.findIndex((g) => groupKey(g) === key);
      if (from < 0) return s;
      const arr = [...s.groups];
      const [g] = arr.splice(from, 1);
      arr.splice(Math.max(0, Math.min(arr.length, toIndex)), 0, g);
      return { ...s, groups: arr.map((x, i) => ({ ...x, sort: i })) };
    });
  }, []);

  // ---- 联动规则 ----
  const addRule = useCallback((rule: DynamicFormLinkageRule) => {
    setState((s) => ({ ...s, linkageRules: [...s.linkageRules, rule] }));
  }, []);

  const updateRule = useCallback((index: number, rule: DynamicFormLinkageRule) => {
    setState((s) => ({
      ...s,
      linkageRules: s.linkageRules.map((r, i) => (i === index ? rule : r)),
    }));
  }, []);

  const removeRule = useCallback((index: number) => {
    setState((s) => ({
      ...s,
      linkageRules: s.linkageRules.filter((_, i) => i !== index),
    }));
  }, []);

  const moveRule = useCallback((from: number, to: number) => {
    setState((s) => {
      if (from < 0 || from >= s.linkageRules.length) return s;
      const arr = [...s.linkageRules];
      const [r] = arr.splice(from, 1);
      arr.splice(Math.max(0, Math.min(arr.length, to)), 0, r);
      return { ...s, linkageRules: arr.map((x, i) => ({ ...x, sortOrder: i })) };
    });
  }, []);

  return {
    state,
    reset,
    setMeta,
    addField,
    addFieldAt,
    updateField,
    removeField,
    moveField,
    addGroup,
    updateGroup,
    removeGroup,
    moveGroup,
    addRule,
    updateRule,
    removeRule,
    moveRule,
  };
}

export type DesignerApi = ReturnType<typeof useDesignerState>;

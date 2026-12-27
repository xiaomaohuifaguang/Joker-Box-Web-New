"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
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
import { cn } from "@/lib/utils";
import {
  getFieldDimensions,
  useDynamicFormFieldTypes,
} from "@/hooks/useDynamicFormFieldTypes";
import { useOrgTreeIndex } from "@/lib/org-tree";
import { selectorInitByIds } from "@/lib/api/user";
import type {
  DynamicFormField,
  DynamicFormLinkageNode,
  DynamicFormLinkageRule,
  FieldTypeDescriptor,
} from "@/types";
import {
  LinkageRuleEditor,
  ruleSummary,
  type RuleSummaryEntityLabels,
} from "./LinkageRuleEditor";
import { toNumberArray } from "./fields/custom/OrgSelectorControl";
import { splitFieldPath } from "./linkage";
import { extractRuleTriggerFieldIds } from "./FieldTypeMeta";
import type { DesignerApi } from "./designer-state";

// 收集规则中引用的部门/人员 ID，异步翻译名称供规则卡片摘要可读展示。
// 当 rules 为空时不会发起任何请求（适合右栏关联联动摘要按需复用）。
export function useLinkageEntityLabels(
  rules: DynamicFormLinkageRule[],
  allFields: DynamicFormField[],
  descriptors: FieldTypeDescriptor[],
): RuleSummaryEntityLabels {
  const { needOrgTree, userIdsKey } = useMemo(() => {
    let hasOrg = false;
    const uSet = new Set<number>();
    const fieldMap = new Map(allFields.map((f) => [f.fieldId, f]));

    const walk = (nodes?: DynamicFormLinkageNode[]) => {
      for (const n of nodes ?? []) {
        if (n.nodeType === "CONDITION") {
          const { rootFieldId, subKey } = splitFieldPath(n.triggerFieldId);
          const f = fieldMap.get(rootFieldId);
          const dim = getFieldDimensions(f, descriptors).find((d) => d.subKey === subKey);
          if (dim?.valueType === "ORG_ID_LIST" && toNumberArray(n.triggerValue).length > 0) {
            hasOrg = true;
          } else if (dim?.valueType === "USER_ID_LIST") {
            for (const id of toNumberArray(n.triggerValue)) uSet.add(id);
          }
        } else {
          walk(n.children);
        }
      }
    };
    for (const r of rules) {
      walk(r.conditionTree);
      if (r.actionType === "VALUE") {
        const tf = fieldMap.get(r.targetFieldId);
        if (tf?.type === "CUSTOM") {
          if (tf.customType === "ORG_SELECTOR" && toNumberArray(r.actionValue).length > 0) {
            hasOrg = true;
          } else if (tf.customType === "USER_SELECTOR") {
            for (const id of toNumberArray(r.actionValue)) uSet.add(id);
          } else if (
            tf.customType === "ORG_USER_SELECTOR" &&
            r.actionValue &&
            typeof r.actionValue === "object"
          ) {
            const obj = r.actionValue as Record<string, unknown>;
            if (toNumberArray(obj.orgIds).length > 0) hasOrg = true;
            for (const id of toNumberArray(obj.userIds)) uSet.add(id);
          }
        }
      }
    }
    return {
      needOrgTree: hasOrg,
      userIdsKey: Array.from(uSet).sort((a, b) => a - b).join(","),
    };
  }, [rules, allFields, descriptors]);

  const { index: orgIndex } = useOrgTreeIndex(needOrgTree);
  const [userNames, setUserNames] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!userIdsKey) return;
    const ids = userIdsKey.split(",").map(Number).filter((n) => !Number.isNaN(n));
    if (ids.length === 0) return;
    let cancelled = false;
    selectorInitByIds(ids)
      .then((list) => {
        if (cancelled) return;
        setUserNames((prev) => {
          const next = { ...prev };
          for (const u of list) next[u.id] = u.nickname || u.username || `用户#${u.id}`;
          return next;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userIdsKey]);

  return useMemo(() => {
    const orgs: Record<number, string> = {};
    for (const [id, path] of orgIndex.fullPathMap.entries()) orgs[id] = path;
    return { orgs, users: userNames };
  }, [orgIndex.fullPathMap, userNames]);
}

// 联动规则面板（方案 A1）：卡片式规则列表（悬停可联动高亮画布触发/目标字段）。
// 当传入 onExternalCreate/onExternalEdit 时由外层 FormDesigner 统一托管 LinkageRuleEditor；否则内置弹窗兼容组合模板弹窗。
export function LinkagePanel({
  designer,
  readOnly = false,
  onHoverRule,
  onJumpField,
  onExternalCreate,
  onExternalEdit,
}: {
  designer: DesignerApi;
  readOnly?: boolean;
  onHoverRule?: (rule: DynamicFormLinkageRule | null) => void;
  onJumpField?: (fieldId: string) => void;
  onExternalCreate?: () => void;
  onExternalEdit?: (index: number) => void;
}) {
  const { state, addRule, updateRule, removeRule, moveRule } = designer;
  const { descriptors } = useDynamicFormFieldTypes();
  const rules = state.linkageRules;
  const allFields = useMemo(
    () => [...state.fields, ...state.groups.flatMap((g) => g.fields)],
    [state.fields, state.groups],
  );
  const fieldGroups = useMemo(
    () => [
      ...(state.fields.length > 0
        ? [{ key: "__ungrouped__", title: "未分组", fields: state.fields }]
        : []),
      ...state.groups.map((g) => ({
        key: g.id ?? g.clientId ?? g.name,
        title: g.name || "分组",
        fields: g.fields,
      })),
    ],
    [state.fields, state.groups],
  );

  const entityLabels = useLinkageEntityLabels(rules, allFields, descriptors);

  const useExternalEditor = Boolean(onExternalCreate || onExternalEdit);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<{ index: number; rule: DynamicFormLinkageRule } | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  function openNew() {
    if (onExternalCreate) {
      onExternalCreate();
      return;
    }
    setEditing(null);
    setEditorOpen(true);
  }
  function openEdit(index: number) {
    if (onExternalEdit) {
      onExternalEdit(index);
      return;
    }
    setEditing({ index, rule: rules[index] });
    setEditorOpen(true);
  }
  function handleSave(index: number | null, rule: DynamicFormLinkageRule) {
    if (index == null) addRule({ ...rule, sortOrder: rules.length });
    else updateRule(index, rule);
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">共 {rules.length} 条规则</span>
        {!readOnly && (
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={openNew}>
            <Plus className="size-3" /> 新建规则
          </Button>
        )}
      </div>

      {rules.length === 0 && (
        <p className="rounded-lg border border-dashed px-3 py-8 text-center text-xs text-muted-foreground">
          {readOnly ? "暂无联动规则" : "还没有联动规则，点右上「新建规则」添加。"}
        </p>
      )}

      <div className="flex flex-col gap-2.5">
        {rules.map((r, i) => {
          const summary = ruleSummary(r, allFields, descriptors, entityLabels);
          const arrowIdx = summary.indexOf(" → ");
          const whenPart = arrowIdx >= 0 ? summary.slice(0, arrowIdx).replace(/^若\s*/, "") : summary;
          const thenPart = arrowIdx >= 0 ? summary.slice(arrowIdx + 3) : "";
          const firstTriggerId = Array.from(extractRuleTriggerFieldIds(r))[0];

          return (
            <div
              key={r.id ?? i}
              onMouseEnter={() => onHoverRule?.(r)}
              onMouseLeave={() => onHoverRule?.(null)}
              className={cn(
                "rounded-lg border bg-background p-3 transition-colors hover:border-brand/50",
                !r.enable && "opacity-60",
              )}
            >
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">
                  {r.name || "未命名规则"}
                </span>
                <Switch
                  checked={r.enable}
                  disabled={readOnly}
                  onCheckedChange={(c) => updateRule(i, { ...r, enable: c })}
                  aria-label="启用/停用"
                />
              </div>

              <div className="mt-2 space-y-1.5 text-xs">
                <button
                  type="button"
                  disabled={!onJumpField || !firstTriggerId}
                  onClick={() => firstTriggerId && onJumpField?.(firstTriggerId)}
                  className={cn(
                    "flex w-full items-start gap-2 rounded-md bg-muted/45 px-2.5 py-1.5 text-left transition-colors",
                    onJumpField && firstTriggerId ? "hover:bg-info/10" : "cursor-default",
                  )}
                >
                  <span className="mt-0.5 shrink-0 rounded bg-info/15 px-1.5 py-0.5 text-[10px] font-medium leading-none text-info">
                    当
                  </span>
                  <span className="min-w-0 flex-1 text-foreground/90">{whenPart}</span>
                </button>
                {thenPart && (
                  <button
                    type="button"
                    disabled={!onJumpField || !r.targetFieldId}
                    onClick={() => r.targetFieldId && onJumpField?.(r.targetFieldId)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-md bg-muted/45 px-2.5 py-1.5 text-left transition-colors",
                      onJumpField && r.targetFieldId ? "hover:bg-brand/10" : "cursor-default",
                    )}
                  >
                    <span className="mt-0.5 shrink-0 rounded bg-brand/15 px-1.5 py-0.5 text-[10px] font-medium leading-none text-brand">
                      则
                    </span>
                    <span className="min-w-0 flex-1 text-foreground/90">{thenPart}</span>
                  </button>
                )}
              </div>

              {!readOnly && (
                <div className="mt-2 flex items-center gap-1 border-t border-border/60 pt-2">
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => moveRule(i, i - 1)}
                    aria-label="上移"
                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowUp className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={i === rules.length - 1}
                    onClick={() => moveRule(i, i + 1)}
                    aria-label="下移"
                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowDown className="size-3.5" />
                  </button>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(i)}
                      aria-label="编辑"
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-brand"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(i)}
                      aria-label="删除"
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!useExternalEditor && (
        <LinkageRuleEditor
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          fields={allFields}
          fieldGroups={fieldGroups}
          initial={editing}
          onSave={handleSave}
        />
      )}

      <AlertDialog open={deleting != null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除规则</AlertDialogTitle>
            <AlertDialogDescription>
              确定删除规则「{deleting != null ? rules[deleting]?.name || "未命名规则" : ""}」吗？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleting != null) removeRule(deleting);
                setDeleting(null);
              }}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

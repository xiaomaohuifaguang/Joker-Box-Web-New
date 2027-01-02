"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  Filter,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/api";
import { previewCandidatePool } from "@/lib/api/process";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  CandidatePoolGroup,
  CandidatePoolPreviewVO,
  CandidatePoolRule,
  CandidatePoolRuleItem,
} from "@/types";
import {
  CandidateDeptsSelect,
  CandidateRolesSelect,
  CandidateUsersSelect,
  useCandidateDicts,
  type CandidateDicts,
} from "./CandidateSelects";
import { validationFieldHighlight } from "./ProcessValidationPanel";

// 选人策略组保护上限（与后端定稿契约一致）。
const CANDIDATE_POOL_LIMITS = {
  maxGroups: 20,
  maxRulesPerGroup: 10,
  maxExcludes: 20,
} as const;

type SelectableRuleType = "user" | "role" | "dept";

function isSelectableRuleType(type: unknown): type is SelectableRuleType {
  return type === "user" || type === "role" || type === "dept";
}

const RULE_TYPE_OPTIONS: ReadonlyArray<{
  value: SelectableRuleType;
  label: string;
  icon: typeof User;
}> = [
  { value: "user", label: "用户", icon: User },
  { value: "role", label: "角色", icon: Shield },
  { value: "dept", label: "部门", icon: Building2 },
];

// 归一化单条规则（确保正整数去重保序，且非 dept 严格省略 includeSubDept）。
function normalizeRuleItem(item: CandidatePoolRuleItem): CandidatePoolRuleItem {
  const seen = new Set<number>();
  const ids: number[] = [];
  for (const raw of Array.isArray(item?.ids) ? item.ids : []) {
    const id = Number(raw);
    if (Number.isInteger(id) && id > 0 && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  if (item?.type === "dept") {
    return { type: "dept", ids, includeSubDept: Boolean(item.includeSubDept) };
  }
  return { type: item?.type, ids };
}

// 归一化选人策略组：空池返回 undefined（node.data 省略），空 excludes 省略，非 dept 省略 includeSubDept。
export function normalizeCandidatePool(
  pool?: CandidatePoolRule,
): CandidatePoolRule | undefined {
  if (!pool || typeof pool !== "object") return undefined;
  const rawGroups = Array.isArray(pool.groups) ? pool.groups : [];
  const rawExcludes = Array.isArray(pool.excludes) ? pool.excludes : [];
  const groups: CandidatePoolGroup[] = rawGroups.map((g) => ({
    rules: (Array.isArray(g?.rules) ? g.rules : []).map(normalizeRuleItem),
  }));
  const excludes = rawExcludes.map(normalizeRuleItem);
  if (groups.length === 0 && excludes.length === 0) return undefined;
  return excludes.length > 0 ? { groups, excludes } : { groups };
}

// 深拷贝策略组（startEvent <-> applyNode 双向同步防引用共享）。
export function cloneCandidatePool(
  pool?: CandidatePoolRule,
): CandidatePoolRule | undefined {
  return pool ? structuredClone(pool) : undefined;
}

// 是否包含角色或部门规则（供顺序会签非阻断提示用）。
export function hasPoolRoleOrDept(pool?: CandidatePoolRule): boolean {
  return (pool?.groups ?? []).some((g) =>
    (g.rules ?? []).some((r) => r.type === "role" || r.type === "dept"),
  );
}

// 是否明确只有单一用户规则且多于 1 人且无排除（供单人审批静态提示用）。
export function isSingleDirectMultiUserPool(pool?: CandidatePoolRule): number {
  const groups = pool?.groups ?? [];
  if (groups.length !== 1 || (pool?.excludes?.length ?? 0) > 0) return 0;
  const rules = groups[0].rules ?? [];
  if (rules.length === 1 && rules[0].type === "user" && rules[0].ids.length > 1) {
    return rules[0].ids.length;
  }
  return 0;
}

interface CompletenessCheck {
  ok: boolean;
  message?: string;
  badGroups: Set<number>;
  badRuleKeys: Set<string>;
  badExcludes: Set<number>;
}

// 预览前完整性检查：不静默丢弃半成品条目，确保交集语义准确且 groupCounts 下标 1:1 对齐。
function validatePoolCompleteness(pool?: CandidatePoolRule): CompletenessCheck {
  const badGroups = new Set<number>();
  const badRuleKeys = new Set<string>();
  const badExcludes = new Set<number>();
  const groups = pool?.groups ?? [];
  const excludes = pool?.excludes ?? [];

  if (groups.length === 0) {
    return { ok: false, message: "请至少添加一个策略组", badGroups, badRuleKeys, badExcludes };
  }
  if (groups.length > CANDIDATE_POOL_LIMITS.maxGroups) {
    return {
      ok: false,
      message: `策略组数量不能超过 ${CANDIDATE_POOL_LIMITS.maxGroups} 个`,
      badGroups,
      badRuleKeys,
      badExcludes,
    };
  }

  let hasGroupType = false;
  let hasUnknownType = false;
  let hasEmptyIds = false;
  let hasEmptyGroup = false;
  let hasOverRules = false;

  const checkRule = (r: CandidatePoolRuleItem, markBad: () => void) => {
    if (r?.type === "group") {
      markBad();
      hasGroupType = true;
    } else if (!isSelectableRuleType(r?.type)) {
      markBad();
      hasUnknownType = true;
    } else if (!Array.isArray(r.ids) || r.ids.length === 0 || r.ids.some((id) => !Number.isInteger(id) || id <= 0)) {
      markBad();
      hasEmptyIds = true;
    }
  };

  groups.forEach((g, gi) => {
    const rules = Array.isArray(g?.rules) ? g.rules : [];
    if (rules.length === 0) {
      badGroups.add(gi);
      hasEmptyGroup = true;
    } else if (rules.length > CANDIDATE_POOL_LIMITS.maxRulesPerGroup) {
      badGroups.add(gi);
      hasOverRules = true;
    }
    rules.forEach((r, ri) => checkRule(r, () => badRuleKeys.add(`${gi}:${ri}`)));
  });

  if (excludes.length > CANDIDATE_POOL_LIMITS.maxExcludes) {
    return {
      ok: false,
      message: `排除条件不能超过 ${CANDIDATE_POOL_LIMITS.maxExcludes} 条`,
      badGroups,
      badRuleKeys,
      badExcludes,
    };
  }

  excludes.forEach((e, ei) => checkRule(e, () => badExcludes.add(ei)));

  if (hasGroupType) {
    return {
      ok: false,
      message: "暂未启用用户组功能，请移除或改用用户、角色或部门",
      badGroups,
      badRuleKeys,
      badExcludes,
    };
  }
  if (hasUnknownType) {
    return {
      ok: false,
      message: "存在不支持的规则维度，请移除后重新配置",
      badGroups,
      badRuleKeys,
      badExcludes,
    };
  }
  if (hasEmptyGroup) {
    return {
      ok: false,
      message: "存在尚未添加条件的空策略组，请补全或删除",
      badGroups,
      badRuleKeys,
      badExcludes,
    };
  }
  if (hasOverRules) {
    return {
      ok: false,
      message: `单组规则不能超过 ${CANDIDATE_POOL_LIMITS.maxRulesPerGroup} 条`,
      badGroups,
      badRuleKeys,
      badExcludes,
    };
  }
  if (hasEmptyIds) {
    return {
      ok: false,
      message: "存在未选择对象的空白条件，请补全或移除",
      badGroups,
      badRuleKeys,
      badExcludes,
    };
  }
  return { ok: true, badGroups, badRuleKeys, badExcludes };
}

function makeEmptyRule(type: SelectableRuleType): CandidatePoolRuleItem {
  return type === "dept" ? { type: "dept", ids: [], includeSubDept: false } : { type, ids: [] };
}

function formatRuleText(
  rule: CandidatePoolRuleItem,
  dicts: CandidateDicts,
  names: Record<string, string>,
): string {
  if (rule.type === "group") return "用户组(暂未启用)";
  if (!isSelectableRuleType(rule.type)) return `未知类型(${String(rule.type)})`;
  const ids = rule.ids ?? [];
  if (ids.length === 0) {
    return rule.type === "user" ? "未选用户" : rule.type === "role" ? "未选角色" : "未选部门";
  }
  const resolve = (id: number) => {
    if (rule.type === "user") return names[String(id)] ?? `#${id}`;
    if (rule.type === "role") return dicts.roleNameMap[id] ?? `角色#${id}`;
    return dicts.orgNameMap[id] ?? `部门#${id}`;
  };
  const head = ids.slice(0, 2).map(resolve).join("、");
  const more = ids.length > 2 ? ` 等${ids.length}项` : "";
  const sub = rule.type === "dept" && rule.includeSubDept ? "(含子部门)" : "";
  return `${head}${more}${sub}`;
}

// ---- 单条规则编辑行（组内规则与顶层 excludes 共用）----
function RuleItemRow({
  rule,
  dicts,
  names,
  orderedUsers,
  readOnly,
  invalid,
  onChange,
  onRemove,
  onMergeNames,
}: {
  rule: CandidatePoolRuleItem;
  dicts: CandidateDicts;
  names: Record<string, string>;
  orderedUsers?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  onChange: (next: CandidatePoolRuleItem) => void;
  onRemove: () => void;
  onMergeNames: (added: Record<string, string>) => void;
}) {
  const isUnsupported = !isSelectableRuleType(rule.type);

  return (
    <div
      className={cn(
        "rounded-lg border border-border/75 bg-background/80 p-2 transition-colors",
        invalid && "border-error/70 bg-error/5",
      )}
    >
      <div className="flex items-start gap-2">
        {isUnsupported ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-1.5 text-xs text-warning">
            <AlertTriangle className="size-3.5 shrink-0" />
            <span className="truncate">
              {rule.type === "group"
                ? `用户组（暂未启用，ID: ${(rule.ids ?? []).join(", ") || "空"}），请移除或改用其他维度`
                : `不支持的规则维度「${String(rule.type)}」，请移除后重新配置`}
            </span>
          </div>
        ) : (
          <>
            <Select
              value={rule.type}
              disabled={readOnly}
              onValueChange={(v) => {
                const nextType = v as SelectableRuleType;
                if (nextType === rule.type) return;
                onChange(makeEmptyRule(nextType));
              }}
            >
              <SelectTrigger className="h-8 w-[84px] shrink-0 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {RULE_TYPE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {rule.type === "user" && (
              <CandidateUsersSelect
                value={rule.ids}
                names={names}
                ordered={orderedUsers}
                disabled={readOnly}
                onChange={(ids, added) => {
                  onChange({ type: "user", ids });
                  onMergeNames(added);
                }}
              />
            )}
            {rule.type === "role" && (
              <CandidateRolesSelect
                value={rule.ids}
                roles={dicts.roles}
                roleNameMap={dicts.roleNameMap}
                loading={dicts.loading}
                disabled={readOnly}
                onChange={(ids) => onChange({ type: "role", ids })}
              />
            )}
            {rule.type === "dept" && (
              <CandidateDeptsSelect
                value={rule.ids}
                orgTree={dicts.orgTree}
                orgNameMap={dicts.orgNameMap}
                loading={dicts.loading}
                disabled={readOnly}
                onChange={(ids) =>
                  onChange({
                    type: "dept",
                    ids,
                    includeSubDept: Boolean(rule.includeSubDept),
                  })
                }
              />
            )}
          </>
        )}

        {!readOnly && (
          <button
            type="button"
            onClick={onRemove}
            aria-label="删除条件"
            title="删除条件"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-error/10 hover:text-error"
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>

      {rule.type === "dept" && (
        <label
          className={cn(
            "mt-2 inline-flex items-center gap-1.5 pl-0.5 text-[11px] text-muted-foreground select-none",
            readOnly ? "cursor-default opacity-75" : "cursor-pointer hover:text-foreground",
          )}
        >
          <Checkbox
            checked={Boolean(rule.includeSubDept)}
            disabled={readOnly}
            onCheckedChange={(c) =>
              onChange({
                type: "dept",
                ids: rule.ids,
                includeSubDept: c === true,
              })
            }
            className="size-3.5"
          />
          <span>包含下级子部门</span>
        </label>
      )}
    </div>
  );
}

// 快捷添加维度按钮组（组内交集条件 / 排除条件 / 空池启动共用）。
function QuickAddRuleButtons({
  prefix,
  disabled,
  disabledTitle,
  onAdd,
}: {
  prefix: string;
  disabled?: boolean;
  disabledTitle?: string;
  onAdd: (type: SelectableRuleType) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {RULE_TYPE_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={disabled}
            title={disabled ? disabledTitle : `${prefix}${opt.label}`}
            onClick={() => onAdd(opt.value)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border/80 bg-background px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand/50 hover:bg-brand/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="size-3" />
            <Icon className="size-3" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---- 统一选人策略组核心编辑器（宽弹窗内嵌 & 窄栏弹窗共用）----
export function CandidatePoolEditor({
  value,
  names,
  onMergeNames,
  onChange,
  readOnly = false,
  ordered = false,
  excludeSelfHint = false,
}: {
  value?: CandidatePoolRule;
  names: Record<string, string>;
  onMergeNames: (added: Record<string, string>) => void;
  onChange: (next: CandidatePoolRule | undefined) => void;
  readOnly?: boolean;
  /** 顺序会签（specified + sequential_countersign）下突出组间顺位并开启用户顺位调序 */
  ordered?: boolean;
  /** 转办/委派/抄送/加签预览区补提示：运行时将自动排除当前操作人自身 */
  excludeSelfHint?: boolean;
}) {
  const dicts = useCandidateDicts();
  const groups = useMemo(() => value?.groups ?? [], [value]);
  const excludes = useMemo(() => value?.excludes ?? [], [value]);
  const [excludesOpen, setExcludesOpen] = useState(() => (value?.excludes?.length ?? 0) > 0);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{
    key: string;
    data: CandidatePoolPreviewVO;
  } | null>(null);
  const [incomplete, setIncomplete] = useState<CompletenessCheck | null>(null);

  const currentKey = useMemo(() => JSON.stringify(value ?? null), [value]);
  const isStale = previewState != null && previewState.key !== currentKey;

  function commit(nextGroups: CandidatePoolGroup[], nextExcludes: CandidatePoolRuleItem[]) {
    setIncomplete(null);
    setPreviewError(null);
    onChange(normalizeCandidatePool({ groups: nextGroups, excludes: nextExcludes }));
  }

  function addGroup(initialType?: SelectableRuleType) {
    if (readOnly || groups.length >= CANDIDATE_POOL_LIMITS.maxGroups) return;
    const rules = initialType ? [makeEmptyRule(initialType)] : [];
    commit([...groups, { rules }], excludes);
  }

  function removeGroup(gi: number) {
    if (readOnly) return;
    commit(
      groups.filter((_, i) => i !== gi),
      excludes,
    );
  }

  function moveGroup(gi: number, delta: -1 | 1) {
    if (readOnly) return;
    const target = gi + delta;
    if (target < 0 || target >= groups.length) return;
    const next = [...groups];
    const [item] = next.splice(gi, 1);
    next.splice(target, 0, item);
    commit(next, excludes);
  }

  function addGroupRule(gi: number, type: SelectableRuleType) {
    if (readOnly) return;
    const g = groups[gi];
    if (!g || g.rules.length >= CANDIDATE_POOL_LIMITS.maxRulesPerGroup) return;
    const next = groups.map((item, idx) =>
      idx === gi ? { rules: [...item.rules, makeEmptyRule(type)] } : item,
    );
    commit(next, excludes);
  }

  function updateGroupRule(gi: number, ri: number, rule: CandidatePoolRuleItem) {
    if (readOnly) return;
    const next = groups.map((item, idx) =>
      idx === gi
        ? { rules: item.rules.map((r, rIdx) => (rIdx === ri ? rule : r)) }
        : item,
    );
    commit(next, excludes);
  }

  function removeGroupRule(gi: number, ri: number) {
    if (readOnly) return;
    const next = groups.map((item, idx) =>
      idx === gi ? { rules: item.rules.filter((_, rIdx) => rIdx !== ri) } : item,
    );
    commit(next, excludes);
  }

  function addExcludeRule(type: SelectableRuleType) {
    if (readOnly || excludes.length >= CANDIDATE_POOL_LIMITS.maxExcludes) return;
    setExcludesOpen(true);
    commit(groups, [...excludes, makeEmptyRule(type)]);
  }

  function updateExcludeRule(ei: number, rule: CandidatePoolRuleItem) {
    if (readOnly) return;
    commit(
      groups,
      excludes.map((item, idx) => (idx === ei ? rule : item)),
    );
  }

  function removeExcludeRule(ei: number) {
    if (readOnly) return;
    commit(
      groups,
      excludes.filter((_, idx) => idx !== ei),
    );
  }

  async function handlePreview() {
    const check = validatePoolCompleteness(value);
    if (!check.ok) {
      if (check.badExcludes.size > 0) setExcludesOpen(true);
      setIncomplete(check);
      setPreviewError(null);
      return;
    }
    const payload = normalizeCandidatePool(value);
    if (!payload) return;

    setIncomplete(null);
    setPreviewError(null);
    setPreviewing(true);
    const snapKey = currentKey;
    try {
      const data = await previewCandidatePool(payload);
      setPreviewState({ key: snapKey, data });
    } catch (err) {
      setPreviewError(err instanceof ApiError ? err.message : "预览请求失败，请稍后重试");
    } finally {
      setPreviewing(false);
    }
  }

  return (
    <div className="space-y-3.5">
      {ordered && (
        <div className="rounded-lg border border-brand/30 bg-brand/6 px-3 py-2 text-[11px] leading-relaxed text-foreground">
          <span className="font-medium text-brand">顺序会签顺位：</span>
          严格按「策略组 #1 → 策略组 #2 → …」依次审批；单组内有指定用户时尊重勾选顺位，同人保留首次出现顺位。
        </div>
      )}

      {/* 策略组列表（组间并集 OR，组内交集 AND） */}
      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/15 px-4 py-5 text-center">
          <p className="text-xs text-muted-foreground">
            {readOnly ? "暂未配置选人策略组" : "暂未配置选人条件，选择维度快速创建策略组 #1"}
          </p>
          {!readOnly && (
            <div className="mt-3 flex justify-center">
              <QuickAddRuleButtons prefix="按" onAdd={(t) => addGroup(t)} />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {groups.map((group, gi) => {
            // 配置变更后隐藏旧的逐组计数，避免删组/上下调序导致旧下标计数错位挂到错误策略组。
            const groupCount = !isStale ? previewState?.data.groupCounts[gi] : undefined;
            const groupBad = incomplete?.badGroups.has(gi) ?? false;
            const rulesFull = group.rules.length >= CANDIDATE_POOL_LIMITS.maxRulesPerGroup;
            return (
              <div key={gi} className="space-y-2.5">
                {gi > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="h-px flex-1 bg-border/75" />
                    <span className="rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground">
                      或 (OR)
                    </span>
                    <span className="h-px flex-1 bg-border/75" />
                  </div>
                )}

                <div
                  className={cn(
                    "rounded-xl border border-border/80 bg-muted/15 p-3 transition-colors",
                    groupBad && "border-error/70 bg-error/5",
                  )}
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-brand/12 px-2 py-0.5 text-[11px] font-semibold text-brand">
                        策略组 #{gi + 1}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {group.rules.length > 1 ? "组内取交集 (AND)" : "单条取并集"}
                      </span>
                      {groupCount != null && (
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums",
                            groupCount === 0
                              ? "border-warning/50 bg-warning/12 text-warning"
                              : "border-success/35 bg-success/10 text-success",
                          )}
                        >
                          {groupCount} 人
                        </span>
                      )}
                    </div>

                    {!readOnly && (
                      <div className="flex shrink-0 items-center gap-0.5">
                        {groups.length > 1 && (
                          <>
                            <button
                              type="button"
                              disabled={gi === 0}
                              onClick={() => moveGroup(gi, -1)}
                              title="上移策略组"
                              aria-label={`上移策略组 ${gi + 1}`}
                              className="inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ChevronUp className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={gi === groups.length - 1}
                              onClick={() => moveGroup(gi, 1)}
                              title="下移策略组"
                              aria-label={`下移策略组 ${gi + 1}`}
                              className="inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ChevronDown className="size-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => removeGroup(gi)}
                          title="删除策略组"
                          aria-label={`删除策略组 ${gi + 1}`}
                          className="inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-error/10 hover:text-error"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {group.rules.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border/80 bg-background/60 px-3 py-2.5 text-center text-[11px] text-muted-foreground">
                      本组尚未添加条件
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {group.rules.map((rule, ri) => (
                        <div key={ri} className="space-y-1.5">
                          {ri > 0 && (
                            <div className="flex items-center gap-1.5 pl-2">
                              <span className="rounded bg-brand/10 px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                                且 (AND)
                              </span>
                              <span className="h-px flex-1 bg-border/60" />
                            </div>
                          )}
                          <RuleItemRow
                            rule={rule}
                            dicts={dicts}
                            names={names}
                            orderedUsers={ordered}
                            readOnly={readOnly}
                            invalid={incomplete?.badRuleKeys.has(`${gi}:${ri}`)}
                            onChange={(nextRule) => updateGroupRule(gi, ri, nextRule)}
                            onRemove={() => removeGroupRule(gi, ri)}
                            onMergeNames={onMergeNames}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {!readOnly && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
                      <span className="text-[11px] text-muted-foreground">
                        {group.rules.length === 0 ? "添加条件：" : "添加交集条件 (AND)："}
                      </span>
                      <QuickAddRuleButtons
                        prefix="添加交集"
                        disabled={rulesFull}
                        disabledTitle={`单组最多 ${CANDIDATE_POOL_LIMITS.maxRulesPerGroup} 条规则`}
                        onAdd={(t) => addGroupRule(gi, t)}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {!readOnly && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={groups.length >= CANDIDATE_POOL_LIMITS.maxGroups}
              title={
                groups.length >= CANDIDATE_POOL_LIMITS.maxGroups
                  ? `最多配置 ${CANDIDATE_POOL_LIMITS.maxGroups} 个策略组`
                  : undefined
              }
              onClick={() => addGroup("user")}
              className="h-8 w-full border-dashed text-xs"
            >
              <Plus className="size-3.5" />
              添加策略组（或）
              {groups.length >= 10 && (
                <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                  {groups.length}/{CANDIDATE_POOL_LIMITS.maxGroups}
                </span>
              )}
            </Button>
          )}
        </div>
      )}

      {/* 顶层排除条件（可折叠） */}
      <div className="rounded-xl border border-border/80 bg-muted/10">
        <button
          type="button"
          onClick={() => setExcludesOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted/40"
        >
          <span className="inline-flex items-center gap-1.5">
            <Filter className="size-3.5 text-muted-foreground" />
            <span>排除条件（可选）</span>
            {excludes.length > 0 && (
              <span className="rounded-full bg-warning/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-warning">
                {excludes.length} 条
              </span>
            )}
          </span>
          {excludesOpen ? (
            <ChevronDown className="size-3.5 text-muted-foreground" />
          ) : (
            <ChevronRight className="size-3.5 text-muted-foreground" />
          )}
        </button>

        {excludesOpen && (
          <div className="space-y-2 border-t border-border/60 p-3">
            <p className="text-[11px] leading-snug text-muted-foreground">
              命中以下任意条件的用户将从最终结果中剔除（条间取并集，对主体做人级集合差集）。
            </p>
            {excludes.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border/75 bg-background/50 px-3 py-2 text-center text-[11px] text-muted-foreground">
                暂无排除条件
              </p>
            ) : (
              <div className="space-y-1.5">
                {excludes.map((rule, ei) => (
                  <div key={ei} className="space-y-1.5">
                    {ei > 0 && (
                      <div className="flex items-center gap-1.5 pl-2">
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          或
                        </span>
                        <span className="h-px flex-1 bg-border/60" />
                      </div>
                    )}
                    <RuleItemRow
                      rule={rule}
                      dicts={dicts}
                      names={names}
                      readOnly={readOnly}
                      invalid={incomplete?.badExcludes.has(ei)}
                      onChange={(nextRule) => updateExcludeRule(ei, nextRule)}
                      onRemove={() => removeExcludeRule(ei)}
                      onMergeNames={onMergeNames}
                    />
                  </div>
                ))}
              </div>
            )}

            {!readOnly && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-muted-foreground">添加排除维度：</span>
                <QuickAddRuleButtons
                  prefix="排除"
                  disabled={excludes.length >= CANDIDATE_POOL_LIMITS.maxExcludes}
                  disabledTitle={`排除条件最多 ${CANDIDATE_POOL_LIMITS.maxExcludes} 条`}
                  onAdd={addExcludeRule}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* 画布实时预览（编辑态与只读态均开放） */}
      {groups.length > 0 && (
        <div className="space-y-2.5 rounded-xl border border-border/80 bg-surface/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={previewing}
                onClick={handlePreview}
                className="h-7 gap-1.5 text-xs"
              >
                {previewing ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : previewState ? (
                  <RefreshCw className="size-3.5" />
                ) : (
                  <Users className="size-3.5 text-brand" />
                )}
                {previewing ? "计算中…" : previewState ? "刷新预览" : "预览命中人员"}
              </Button>
              {isStale && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-medium text-warning">
                  配置已变更，请刷新
                </span>
              )}
            </div>

            {previewState && (
              <div
                className={cn(
                  "flex flex-wrap items-center gap-1.5 text-[11px] transition-opacity",
                  isStale && "opacity-55",
                )}
              >
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-medium tabular-nums",
                    previewState.data.total === 0
                      ? "bg-warning/15 text-warning"
                      : "bg-success/12 text-success",
                  )}
                >
                  命中 {previewState.data.total} 人
                </span>
                {previewState.data.excludedCount > 0 && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground tabular-nums">
                    已排除 {previewState.data.excludedCount} 人
                  </span>
                )}
                {previewState.data.truncated && (
                  <span className="rounded-full bg-info/12 px-2 py-0.5 text-info">
                    仅预览前 50 人，共 {previewState.data.total} 人
                  </span>
                )}
              </div>
            )}
          </div>

          {(incomplete?.message || previewError) && (
            <div className="flex items-start gap-1.5 rounded-lg border border-error/40 bg-error/8 px-2.5 py-2 text-xs text-error">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              <span>{incomplete?.message ?? previewError}</span>
            </div>
          )}

          {excludeSelfHint && previewState && (
            <p className="text-[11px] leading-snug text-muted-foreground">
              预览为规则静态命中结果，运行时将自动排除当前操作人自身。
            </p>
          )}

          {previewState && (
            <div className={cn("transition-opacity", isStale && "opacity-55")}>
              {previewState.data.users.length === 0 ? (
                <p className="rounded-lg border border-dashed border-warning/40 bg-warning/5 px-3 py-3 text-center text-xs text-warning">
                  当前策略组命中 0 名活跃用户，请检查交集条件或排除规则
                </p>
              ) : (
                <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
                  {previewState.data.users.map((u, idx) => {
                    const orgLabel = u.orgNames?.filter(Boolean).join(" / ") || "";
                    return (
                      <div
                        key={u.id}
                        className="flex items-center gap-2 rounded-lg border border-border/70 bg-background px-2.5 py-1.5 text-xs"
                      >
                        {ordered && (
                          <span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded bg-brand/15 px-1 font-mono text-[10px] font-medium text-brand">
                            {idx + 1}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-medium text-foreground">
                              {u.nickname || u.username}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                              {u.username}
                            </span>
                          </div>
                          {orgLabel && (
                            <div
                              title={orgLabel}
                              className="truncate text-[10px] text-muted-foreground"
                            >
                              {orgLabel}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---- 窄属性栏摘要卡 + 宽幅曜石弹窗（供 candidatePool / ccPool / startEvent.copyPool 共用）----
export function CandidatePoolFieldCard({
  fieldName,
  title,
  description,
  value,
  names,
  onMergeNames,
  onChange,
  readOnly = false,
  ordered = false,
  excludeSelfHint = false,
  highlightField,
}: {
  fieldName: string;
  title: string;
  description?: string;
  value?: CandidatePoolRule;
  names: Record<string, string>;
  onMergeNames: (added: Record<string, string>) => void;
  onChange: (next: CandidatePoolRule | undefined) => void;
  readOnly?: boolean;
  ordered?: boolean;
  excludeSelfHint?: boolean;
  highlightField?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const dicts = useCandidateDicts();
  const groups = value?.groups ?? [];
  const excludes = value?.excludes ?? [];
  const hasPool = groups.length > 0 || excludes.length > 0;
  const draftCheck = useMemo(
    () => (hasPool ? validatePoolCompleteness(value) : null),
    [hasPool, value],
  );

  return (
    <>
      <div
        data-validation-field={fieldName}
        className={cn(
          "space-y-2 rounded-lg border border-border/75 bg-muted/15 p-2.5",
          validationFieldHighlight(highlightField, fieldName),
        )}
      >
        {!hasPool ? (
          <p className="text-[11px] text-muted-foreground">暂未配置选人策略组</p>
        ) : (
          <div className="space-y-1.5">
            {groups.slice(0, 4).map((g, gi) => (
              <div key={gi} className="flex items-start gap-1.5 text-[11px] leading-snug">
                <span className="mt-0.5 shrink-0 rounded bg-brand/12 px-1 py-0 font-mono text-[10px] font-medium text-brand">
                  #{gi + 1}
                </span>
                <span className="min-w-0 flex-1 break-words text-foreground">
                  {g.rules.length === 0
                    ? "空策略组"
                    : g.rules.map((r) => formatRuleText(r, dicts, names)).join(" ∩ ")}
                </span>
              </div>
            ))}
            {groups.length > 4 && (
              <p className="text-[10px] text-muted-foreground">
                还有 {groups.length - 4} 个策略组…
              </p>
            )}
            {excludes.length > 0 && (
              <div className="flex items-start gap-1.5 border-t border-border/60 pt-1.5 text-[11px] leading-snug">
                <span className="mt-0.5 shrink-0 rounded bg-warning/15 px-1 py-0 text-[10px] font-medium text-warning">
                  排除
                </span>
                <span className="min-w-0 flex-1 break-words text-muted-foreground">
                  {excludes
                    .slice(0, 2)
                    .map((r) => formatRuleText(r, dicts, names))
                    .join("、")}
                  {excludes.length > 2 ? ` 等${excludes.length}条` : ""}
                </span>
              </div>
            )}
            {draftCheck && !draftCheck.ok && (
              <div className="flex items-center gap-1 text-[10px] text-warning">
                <AlertTriangle className="size-3 shrink-0" />
                <span className="truncate">{draftCheck.message}</span>
              </div>
            )}
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          className="h-8 w-full justify-between text-xs"
        >
          <span className="inline-flex items-center gap-1.5">
            {readOnly ? (
              <Eye className="size-3.5 text-brand" />
            ) : (
              <SlidersHorizontal className="size-3.5 text-brand" />
            )}
            {readOnly
              ? "查看策略组与预览"
              : hasPool
                ? "编辑策略组与预览"
                : "配置选人策略组"}
          </span>
          {groups.length > 0 && (
            <span className="rounded bg-brand/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-brand">
              {groups.length} 组
            </span>
          )}
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <ObsidianDialogContent
          icon={readOnly ? Eye : SlidersHorizontal}
          title={title}
          description={
            description ??
            (readOnly
              ? "只读查看选人策略组配置，可点击预览命中人员"
              : "组内条件取交集（AND），策略组间取保序并集（OR），排除条件做人级差集。")
          }
          className="w-[calc(100vw-1.5rem)] sm:max-w-3xl"
          bodyClassName="max-h-[68vh] overflow-y-auto p-4 pb-36 md:p-5 md:pb-36"
          footer={
            <div className="flex w-full items-center justify-between gap-2">
              <span className="truncate text-xs text-muted-foreground">
                {groups.length} 个策略组
                {excludes.length > 0 ? ` · ${excludes.length} 条排除` : ""}
                {!readOnly && <span className="hidden sm:inline">（实时保存至画布）</span>}
              </span>
              <Button size="sm" onClick={() => setOpen(false)}>
                {readOnly ? "关闭" : "完成"}
              </Button>
            </div>
          }
        >
          <CandidatePoolEditor
            value={value}
            names={names}
            onMergeNames={onMergeNames}
            onChange={onChange}
            readOnly={readOnly}
            ordered={ordered}
            excludeSelfHint={excludeSelfHint}
          />
        </ObsidianDialogContent>
      </Dialog>
    </>
  );
}

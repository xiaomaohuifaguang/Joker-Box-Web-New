"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, Search, User as UserIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { selectorInitByIds, selectorUserByScope } from "@/lib/api/user";
import type { UserDisplayItem } from "@/types";
import { useDismissOnOutside } from "../useDismissOnOutside";

const DEFAULT_LIMIT = 50;

interface UserPickerProps {
  value: number[];
  onChange: (ids: number[], items: UserDisplayItem[]) => void;
  /** 内部异步水合人员元数据后回传给父级（如 OrgUserSelectorControl 精准过滤归属） */
  onMetaHydrated?: (items: UserDisplayItem[]) => void;
  multiple?: boolean;
  /** 候选范围：ALL / ORG / ROLE / CURRENT_USER_ORG */
  scopeType?: "ALL" | "ORG" | "ROLE" | "CURRENT_USER_ORG";
  /** 当 scopeType 为 ORG 或 ROLE 时的限定 ID 列表 */
  scopeIds?: number[];
  /** 按部门筛选时是否含下级子部门（默认 true） */
  includeSubOrg?: boolean;
  /** 面板与回显是否展示人员所属部门（默认 true） */
  showOrg?: boolean;
  /** true 时忽略 CURRENT_USER_ORG 运行时范围限制（设计态/条件配置态使用） */
  relaxScope?: boolean;
  /** 后端初始水合的 displayValue（优先使用，免初次请求） */
  displayItems?: UserDisplayItem[];
  placeholder?: string;
  /** 当范围为空（如联动选人尚未选部门）时禁用并提示的文案 */
  blockedHint?: string;
  disabled?: boolean;
}

// 通用人员选择器（走 POST /user/selectorByScope + POST /user/selectorInitByIds；内联面板不 portal）。
export function UserPicker({
  value,
  onChange,
  onMetaHydrated,
  multiple = false,
  scopeType = "ALL",
  scopeIds = [],
  includeSubOrg = true,
  showOrg = true,
  relaxScope = false,
  displayItems,
  placeholder,
  blockedHint,
  disabled = false,
}: UserPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<UserDisplayItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [metaMap, setMetaMap] = useState<Record<number, UserDisplayItem>>({});
  const rootRef = useRef<HTMLDivElement>(null);

  const displayMapFromProp = useMemo(() => {
    const m: Record<number, UserDisplayItem> = {};
    for (const item of displayItems ?? []) {
      if (item && typeof item.id === "number") m[item.id] = item;
    }
    return m;
  }, [displayItems]);

  const missingIds = useMemo(
    () => value.filter((id) => !displayMapFromProp[id] && !metaMap[id]),
    [value, displayMapFromProp, metaMap],
  );
  const missingKey = missingIds.join(",");

  const onMetaHydratedRef = useRef(onMetaHydrated);
  useEffect(() => {
    onMetaHydratedRef.current = onMetaHydrated;
  });

  // 未被 prop displayValue 覆盖的已选 ID，按需调 POST /user/selectorInitByIds 回显。
  useEffect(() => {
    if (!missingKey) return;
    const ids = missingKey.split(",").map(Number).filter((n) => !Number.isNaN(n));
    if (ids.length === 0) return;
    let cancelled = false;
    selectorInitByIds(ids)
      .then((list) => {
        if (cancelled) return;
        setMetaMap((prev) => {
          const next = { ...prev };
          for (const u of list) next[u.id] = u;
          return next;
        });
        if (list.length > 0) onMetaHydratedRef.current?.(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [missingKey]);

  const effectiveScopeType =
    relaxScope && scopeType === "CURRENT_USER_ORG" ? "ALL" : scopeType;
  const scopeIdsKey = scopeIds.join(",");
  const scopeEmpty =
    (effectiveScopeType === "ORG" || effectiveScopeType === "ROLE") &&
    scopeIds.length === 0;
  const isDisabled = disabled || Boolean(blockedHint);

  // 搜索或打开下拉时，防抖拉取候选人员（POST /user/selectorByScope）。
  const canQuery = open && !isDisabled && !scopeEmpty;
  const querySig = `${canQuery ? 1 : 0}|${effectiveScopeType}|${scopeIdsKey}|${includeSubOrg ? 1 : 0}|${search}`;
  const [prevSig, setPrevSig] = useState(querySig);
  if (prevSig !== querySig) {
    setPrevSig(querySig);
    setLoading(canQuery);
  }

  useEffect(() => {
    if (!canQuery) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      const parsedScopeIds = scopeIdsKey
        ? scopeIdsKey.split(",").map(Number).filter((n) => !Number.isNaN(n))
        : [];
      selectorUserByScope({
        ...(effectiveScopeType === "ORG" ? { orgIds: parsedScopeIds, includeSubOrg } : {}),
        ...(effectiveScopeType === "ROLE" ? { roleIds: parsedScopeIds } : {}),
        ...(effectiveScopeType === "CURRENT_USER_ORG"
          ? { currentUserOrgOnly: true, includeSubOrg }
          : {}),
        search: search.trim() || undefined,
        limit: DEFAULT_LIMIT,
      })
        .then((list) => {
          if (cancelled) return;
          setOptions(list);
          // 缓存候选人元数据，选中后无需额外回显请求。
          setMetaMap((prev) => {
            const next = { ...prev };
            for (const u of list) next[u.id] = u;
            return next;
          });
          if (list.length > 0) onMetaHydratedRef.current?.(list);
        })
        .catch(() => {
          if (!cancelled) setOptions([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [canQuery, effectiveScopeType, scopeIdsKey, includeSubOrg, search]);

  useDismissOnOutside(open, rootRef, () => setOpen(false));

  const selectedSet = useMemo(() => new Set(value), [value]);

  function resolveItem(id: number): UserDisplayItem {
    return (
      metaMap[id] ??
      displayMapFromProp[id] ?? {
        id,
        username: "",
        nickname: `用户 #${id}`,
        orgIds: [],
        orgNames: [],
        deleted: false,
      }
    );
  }

  function emit(nextIds: number[], extra?: UserDisplayItem) {
    const nextItems = nextIds.map((id) =>
      extra && extra.id === id ? extra : resolveItem(id),
    );
    onChange(nextIds, nextItems);
  }

  function toggleUser(u: UserDisplayItem) {
    const on = selectedSet.has(u.id);
    if (multiple) {
      const next = on ? value.filter((x) => x !== u.id) : [...value, u.id];
      emit(next, u);
    } else {
      emit(on ? [] : [u.id], u);
      setOpen(false);
    }
  }

  const items = value.map(resolveItem);
  const canClear = !isDisabled && items.length > 0;

  return (
    <div ref={rootRef} className="relative w-full">
      <div
        data-df-control="input"
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-disabled={isDisabled}
        onClick={() => !isDisabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!isDisabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className={cn(
          "flex min-h-9 w-full items-center gap-1.5 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm transition-colors",
          disabled ? "cursor-default" : isDisabled ? "cursor-not-allowed opacity-70" : "cursor-pointer hover:border-muted-foreground/40",
        )}
      >
        <UserIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {items.length === 0 ? (
            <span className="truncate text-muted-foreground">
              {disabled
                ? "—"
                : blockedHint || placeholder || (multiple ? "搜索并选择人员（可多选）" : "搜索并选择人员")}
            </span>
          ) : (
            items.map((item) => {
              const name = item.nickname || item.username || `用户 #${item.id}`;
              const orgText =
                showOrg && item.orgNames && item.orgNames.length > 0
                  ? item.orgNames.join("、")
                  : "";
              const isDeleted = item.deleted === true;
              return (
                <span
                  key={item.id}
                  title={orgText ? `${name}（${orgText}）` : name}
                  onClick={(e) => e.stopPropagation()}
                  className={cn(
                    "inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs",
                    isDeleted
                      ? "border border-dashed border-destructive/50 bg-destructive/10 text-destructive"
                      : "bg-secondary text-foreground",
                  )}
                >
                  <span className={cn("truncate", isDeleted && "line-through")}>{name}</span>
                  {isDeleted && <span className="shrink-0 text-[10px]">失效</span>}
                  {orgText && !isDeleted && (
                    <span className="max-w-32 truncate text-[10px] text-muted-foreground">
                      {orgText}
                    </span>
                  )}
                  {!isDisabled && (
                    <button
                      type="button"
                      aria-label={`移除 ${name}`}
                      onClick={() => emit(value.filter((x) => x !== item.id))}
                      className="shrink-0 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              );
            })
          )}
        </div>
        {canClear ? (
          <button
            type="button"
            aria-label="清空"
            onClick={(e) => {
              e.stopPropagation();
              onChange([], []);
            }}
            className="shrink-0 rounded-full p-0.5 text-muted-foreground/70 hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <ChevronDown className="df-chevron h-4 w-4 shrink-0 text-muted-foreground/70" />
        )}
      </div>

      {open && !isDisabled && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-xl border border-border bg-popover shadow-lg">
          <div className="relative border-b p-2">
            <Search className="absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索用户名或昵称"
              className="h-8 pl-7 text-xs"
            />
          </div>
          <div className="max-h-60 overflow-y-auto p-1">
            {scopeEmpty ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                未配置限定范围，暂无可选人员
              </p>
            ) : loading ? (
              <div className="flex items-center justify-center gap-1.5 py-6 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                加载人员中…
              </div>
            ) : options.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">无匹配人员</p>
            ) : (
              <>
                {options.map((u) => {
                  const on = selectedSet.has(u.id);
                  const orgText =
                    showOrg && u.orgNames && u.orgNames.length > 0
                      ? u.orgNames.join("、")
                      : "";
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleUser(u)}
                      className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-accent"
                    >
                      <span
                        className={cn(
                          "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border",
                          on && "border-brand bg-brand text-brand-foreground",
                        )}
                      >
                        {on && <Check className="h-2.5 w-2.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-medium">
                            {u.nickname || u.username}
                          </span>
                          {u.username && (
                            <span className="shrink-0 text-muted-foreground">
                              {u.username}
                            </span>
                          )}
                        </div>
                        {orgText && (
                          <div className="truncate text-[11px] text-muted-foreground">
                            {orgText}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
                {options.length >= DEFAULT_LIMIT && (
                  <p className="border-t px-2 py-1.5 text-center text-[11px] text-muted-foreground">
                    仅展示前 {DEFAULT_LIMIT} 条，请输入关键词精确搜索
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

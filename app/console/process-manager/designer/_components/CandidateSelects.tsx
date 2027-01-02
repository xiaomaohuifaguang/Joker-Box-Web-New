"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { selectorInitByIds, selectorUserWithInfo } from "@/lib/api/user";
import { getRoleSelector } from "@/lib/api/apiPath";
import { getOrgTree } from "@/lib/api/org";
import type { CandidatePoolRule, OrgTree, SelectOption, SelectorUser } from "@/types";

// 选人基础控件（值统一为正整数 number[]，与 CandidatePoolRule.ids 对齐）。
// 下拉面板内联绝对定位（不 portal），兼容 Dialog 内滚轮滚动，点外部收起。

// 逗号串 -> 非空数组（仍供 actionButtons / backCandidateNodeIds 等逗号串属性复用）。
export function parseCsvIds(s: string | undefined): string[] {
  return (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
}

// 递归解包并过滤机构树中的非正整数虚拟根节点（如 id=-1「全部」），从源头杜绝选出非法部门 ID。
function unwrapSelectableOrgTree(nodes: OrgTree[]): OrgTree[] {
  const out: OrgTree[] = [];
  for (const n of nodes) {
    if (n.id > 0) {
      out.push(
        n.children?.length ? { ...n, children: unwrapSelectableOrgTree(n.children) } : n,
      );
    } else if (n.children?.length) {
      out.push(...unwrapSelectableOrgTree(n.children));
    }
  }
  return out;
}

// ---- 角色/部门字典共享缓存（并发去重 + 短 TTL，避免多条规则行与摘要卡重复请求）----
const DICT_TTL_MS = 60_000;

interface DictCache<T> {
  data: T | null;
  fetchedAt: number;
  inflight: Promise<T> | null;
}

const rolesCache: DictCache<SelectOption[]> = { data: null, fetchedAt: 0, inflight: null };
const orgTreeCache: DictCache<OrgTree[]> = { data: null, fetchedAt: 0, inflight: null };

function loadCached<T>(cache: DictCache<T>, fetcher: () => Promise<T>): Promise<T> {
  const now = Date.now();
  if (cache.data && now - cache.fetchedAt < DICT_TTL_MS) {
    return Promise.resolve(cache.data);
  }
  if (!cache.inflight) {
    cache.inflight = fetcher()
      .then((res) => {
        cache.data = res;
        cache.fetchedAt = Date.now();
        return res;
      })
      .finally(() => {
        cache.inflight = null;
      });
  }
  return cache.inflight;
}

export interface CandidateDicts {
  roles: SelectOption[];
  roleNameMap: Record<number, string>;
  orgTree: OrgTree[];
  orgNameMap: Record<number, string>;
  loading: boolean;
}

export function useCandidateDicts(): CandidateDicts {
  const [roles, setRoles] = useState<SelectOption[]>(() => rolesCache.data ?? []);
  const [orgTree, setOrgTree] = useState<OrgTree[]>(() => orgTreeCache.data ?? []);
  const [loading, setLoading] = useState(() => !rolesCache.data || !orgTreeCache.data);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadCached(rolesCache, getRoleSelector).catch(() => rolesCache.data ?? []),
      loadCached(orgTreeCache, () => getOrgTree().then(unwrapSelectableOrgTree)).catch(
        () => orgTreeCache.data ?? [],
      ),
    ]).then(([r, o]) => {
      if (cancelled) return;
      setRoles(r);
      setOrgTree(o);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const roleNameMap = useMemo(() => {
    const m: Record<number, string> = {};
    for (const o of roles) {
      const id = Number(o.key);
      if (Number.isInteger(id) && id > 0) m[id] = o.value;
    }
    return m;
  }, [roles]);

  const orgNameMap = useMemo(() => {
    const m: Record<number, string> = {};
    const walk = (nodes: OrgTree[]) => {
      for (const n of nodes) {
        m[n.id] = n.name;
        if (n.children?.length) walk(n.children);
      }
    };
    walk(orgTree);
    return m;
  }, [orgTree]);

  return { roles, roleNameMap, orgTree, orgNameMap, loading };
}

// 通用外壳：触发器（已选 chips + 下拉箭头）+ 内联面板。点外部收起。
function MultiSelectShell({
  placeholder,
  selected,
  onRemove,
  ordered,
  onMove,
  disabled,
  children,
}: {
  placeholder: string;
  selected: { id: number; name: string }[];
  onRemove: (id: number) => void;
  /** 是否显示顺位编号与移位调序按钮（顺序会签用） */
  ordered?: boolean;
  onMove?: (index: number, delta: -1 | 1) => void;
  disabled?: boolean;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div ref={ref} className="relative min-w-0 flex-1">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className={cn(
          "flex min-h-8 w-full cursor-pointer flex-wrap items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        {selected.length === 0 ? (
          <span className="text-muted-foreground">{placeholder}</span>
        ) : (
          selected.map((s, idx) => (
            <span
              key={s.id}
              className="flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              {ordered && (
                <span className="mr-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded bg-brand/15 px-1 font-mono text-[10px] font-medium text-brand">
                  {idx + 1}
                </span>
              )}
              <span>{s.name}</span>
              {ordered && !disabled && selected.length > 1 && onMove && (
                <>
                  <button
                    type="button"
                    aria-label={`前移 ${s.name}`}
                    disabled={idx === 0}
                    onClick={() => onMove(idx, -1)}
                    className="text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`后移 ${s.name}`}
                    disabled={idx === selected.length - 1}
                    onClick={() => onMove(idx, 1)}
                    className="text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </>
              )}
              {!disabled && (
                <button
                  type="button"
                  aria-label={`移除 ${s.name}`}
                  onClick={() => onRemove(s.id)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          ))
        )}
        <ChevronDown className="ml-auto h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </div>
      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 rounded-md border bg-popover shadow-md">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

// ---- 候选用户：远程搜索多选（仅面板打开时挂载拉取，防多规则行无谓请求）----
function UserSearchPanel({
  selectedSet,
  onToggle,
}: {
  selectedSet: ReadonlySet<number>;
  onToggle: (u: SelectorUser, on: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<SelectorUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [prevSearch, setPrevSearch] = useState(search);
  if (prevSearch !== search) {
    setPrevSearch(search);
    setLoading(true);
  }

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      selectorUserWithInfo(search)
        .then((list) => !cancelled && setOptions(list))
        .catch(() => !cancelled && setOptions([]))
        .finally(() => !cancelled && setLoading(false));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search]);

  return (
    <div>
      <div className="relative border-b p-2">
        <Search className="absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索用户名/昵称"
          className="h-8 pl-7 text-xs"
        />
      </div>
      <div className="max-h-48 overflow-y-auto p-1">
        {loading ? (
          <div className="flex items-center justify-center gap-1 py-4 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> 加载中…
          </div>
        ) : options.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">无匹配用户</p>
        ) : (
          options.map((u) => {
            const on = selectedSet.has(u.id);
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => onToggle(u, !on)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-accent"
              >
                <span
                  className={cn(
                    "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border",
                    on && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {on && <Check className="h-2.5 w-2.5" />}
                </span>
                <span className="min-w-0 flex-1 truncate">{u.nickname || u.username}</span>
                <span className="shrink-0 text-muted-foreground">{u.username}</span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

export function CandidateUsersSelect({
  value,
  names,
  ordered,
  disabled,
  onChange,
}: {
  value: number[];
  names: Record<string, string>;
  ordered?: boolean;
  disabled?: boolean;
  onChange: (ids: number[], addedNames: Record<string, string>) => void;
}) {
  const selectedSet = useMemo(() => new Set(value), [value]);

  function toggle(u: SelectorUser, on: boolean) {
    if (u.id <= 0) return;
    const next = on ? [...value, u.id] : value.filter((x) => x !== u.id);
    onChange(next, on ? { [String(u.id)]: u.nickname || u.username } : {});
  }

  function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next, {});
  }

  return (
    <MultiSelectShell
      placeholder="搜索并选择用户"
      disabled={disabled}
      ordered={ordered}
      onMove={move}
      selected={value.map((id) => ({ id, name: names[String(id)] ?? `#${id}` }))}
      onRemove={(id) => onChange(value.filter((x) => x !== id), {})}
    >
      {() => <UserSearchPanel selectedSet={selectedSet} onToggle={toggle} />}
    </MultiSelectShell>
  );
}

// ---- 候选角色：复用共享字典多选 ----
export function CandidateRolesSelect({
  value,
  roles,
  roleNameMap,
  loading,
  disabled,
  onChange,
}: {
  value: number[];
  roles: SelectOption[];
  roleNameMap: Record<number, string>;
  loading?: boolean;
  disabled?: boolean;
  onChange: (ids: number[]) => void;
}) {
  const selectedSet = useMemo(() => new Set(value), [value]);

  function toggle(id: number, on: boolean) {
    if (!Number.isInteger(id) || id <= 0) return;
    const next = on ? [...value, id] : value.filter((x) => x !== id);
    onChange(next);
  }

  return (
    <MultiSelectShell
      placeholder={loading ? "加载中…" : "选择角色（可多选）"}
      disabled={disabled}
      selected={value.map((id) => ({ id, name: roleNameMap[id] ?? `#${id}` }))}
      onRemove={(id) => onChange(value.filter((x) => x !== id))}
    >
      {() => (
        <div className="max-h-48 overflow-y-auto p-1">
          {roles.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {loading ? "加载中…" : "暂无角色"}
            </p>
          ) : (
            roles.map((o) => {
              const id = Number(o.key);
              if (!Number.isInteger(id) || id <= 0) return null;
              const on = selectedSet.has(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggle(id, !on)}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-accent"
                >
                  <span
                    className={cn(
                      "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border",
                      on && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {on && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{o.value}</span>
                </button>
              );
            })
          )}
        </div>
      )}
    </MultiSelectShell>
  );
}

// ---- 候选部门：复用共享机构树多选（已自动跳过 id <= 0 虚拟根）----
export function CandidateDeptsSelect({
  value,
  orgTree,
  orgNameMap,
  loading,
  disabled,
  onChange,
}: {
  value: number[];
  orgTree: OrgTree[];
  orgNameMap: Record<number, string>;
  loading?: boolean;
  disabled?: boolean;
  onChange: (ids: number[]) => void;
}) {
  // 顶级节点默认展开，子级默认收起；记录用户显式切换过的 id 避免异步加载后丢默认展开态。
  const [toggled, setToggled] = useState<Set<number>>(() => new Set());
  const selectedSet = useMemo(() => new Set(value), [value]);

  function toggle(node: OrgTree, on: boolean) {
    if (node.id <= 0) return;
    const next = on ? [...value, node.id] : value.filter((x) => x !== node.id);
    onChange(next);
  }

  function toggleExpand(id: number) {
    setToggled((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function renderNodes(nodes: OrgTree[], depth: number): React.ReactNode {
    return nodes.map((n) => {
      const hasChildren = !!n.children?.length;
      const on = selectedSet.has(n.id);
      const open = depth === 0 ? !toggled.has(n.id) : toggled.has(n.id);
      return (
        <div key={n.id}>
          <div
            className="flex items-center gap-1 rounded px-1 py-1 text-xs hover:bg-accent"
            style={{ paddingLeft: depth * 14 + 4 }}
          >
            <button
              type="button"
              aria-label={open ? "收起" : "展开"}
              onClick={() => hasChildren && toggleExpand(n.id)}
              className={cn("flex h-4 w-4 items-center justify-center", !hasChildren && "invisible")}
            >
              {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </button>
            <Checkbox
              checked={on}
              onCheckedChange={(c) => toggle(n, c === true)}
              aria-label={n.name}
              className="h-3.5 w-3.5"
            />
            <button
              type="button"
              onClick={() => toggle(n, !on)}
              className="min-w-0 flex-1 truncate text-left"
            >
              {n.name}
            </button>
          </div>
          {hasChildren && open && renderNodes(n.children!, depth + 1)}
        </div>
      );
    });
  }

  return (
    <MultiSelectShell
      placeholder={loading ? "加载中…" : "选择部门（可多选）"}
      disabled={disabled}
      selected={value.map((id) => ({ id, name: orgNameMap[id] ?? `#${id}` }))}
      onRemove={(id) => onChange(value.filter((x) => x !== id))}
    >
      {() => (
        <div className="max-h-56 overflow-y-auto p-1">
          {orgTree.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {loading ? "加载中…" : "暂无部门"}
            </p>
          ) : (
            renderNodes(orgTree, 0)
          )}
        </div>
      )}
    </MultiSelectShell>
  );
}

// 从若干选人策略组（含 groups 与 excludes）提取全部正整数用户 ID（去重保序）。
function collectPoolUserIds(
  pools: ReadonlyArray<CandidatePoolRule | undefined>,
): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  const collectRule = (r: { type?: string; ids?: number[] }) => {
    if (r.type !== "user" || !Array.isArray(r.ids)) return;
    for (const id of r.ids) {
      if (Number.isInteger(id) && id > 0 && !seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
  };
  for (const pool of pools) {
    if (!pool) continue;
    for (const g of pool.groups ?? []) {
      for (const r of g.rules ?? []) collectRule(r);
    }
    for (const e of pool.excludes ?? []) collectRule(e);
  }
  return out;
}

// 统一按策略组内的用户 ID 批量回显展示名进 node.data.__names（切节点/改值自动去重补齐）。
export function useCandidateUserNames(
  nodeId: string,
  pools: ReadonlyArray<CandidatePoolRule | undefined>,
  names: Record<string, string>,
  onMergeNames: (added: Record<string, string>) => void,
) {
  const namesRef = useRef(names);
  const mergeRef = useRef(onMergeNames);
  useEffect(() => {
    namesRef.current = names;
    mergeRef.current = onMergeNames;
  });

  const idsKey = collectPoolUserIds(pools).join(",");

  useEffect(() => {
    if (!idsKey) return;
    const missing = idsKey
      .split(",")
      .map(Number)
      .filter((id) => id > 0 && !namesRef.current[String(id)]);
    if (missing.length === 0) return;
    let cancelled = false;
    selectorInitByIds(missing)
      .then((list) => {
        if (cancelled) return;
        const added: Record<string, string> = {};
        for (const u of list) added[String(u.id)] = u.nickname || u.username;
        if (Object.keys(added).length > 0) mergeRef.current(added);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [nodeId, idsKey]);
}

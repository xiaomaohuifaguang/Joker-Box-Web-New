"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { CornerDownLeft, Search, X } from "lucide-react";
import { JokerBoxMark } from "@/components/JokerBoxMark";
import { MenuIcon } from "@/components/menuIcons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { useAccess } from "@/hooks/useAccess";
import { useUserDisplay } from "@/hooks/useUserDisplay";
import { flattenMenuLeaves } from "@/lib/nav-match";
import { cn } from "@/lib/utils";
import { PERMISSION_SCOPE, type PermissionNavNode } from "@/types";

type SearchScope = "all" | "front" | "console";

interface SearchEntry {
  menu: PermissionNavNode;
  parents: string[];
  section: "front" | "console";
}

const SCOPES: { id: SearchScope; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "front", label: "前台" },
  { id: "console", label: "后台" },
];

// 本组件只在外壳的 useMounted 门控之后渲染，这里读 navigator 不会有水合差异。
function isMac() {
  return (
    typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)
  );
}

function KeyCap({ children, dark }: { children: string; dark?: boolean }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border px-1.5 font-mono text-[10px] font-medium leading-none",
        dark
          ? "border-white/22 bg-white/10 text-(--ink-fg)/85"
          : "border-border/80 bg-background text-muted-foreground shadow-[0_1px_0_var(--border)]",
      )}
    >
      {children}
    </kbd>
  );
}

function toEntries(
  menus: PermissionNavNode[] | null | undefined,
  section: "front" | "console",
): SearchEntry[] {
  return flattenMenuLeaves(menus ?? []).map(({ menu, parents }) => ({
    menu,
    parents,
    section,
  }));
}

function CommandPaletteView({
  frontEntries,
  consoleEntries,
  isAdmin,
  loading,
  pathname,
  onSelect,
  onClose,
}: {
  frontEntries: SearchEntry[];
  consoleEntries: SearchEntry[];
  isAdmin: boolean;
  loading: boolean;
  pathname: string;
  onSelect: (path: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<SearchScope>("all");
  const [activeKey, setActiveKey] = useState<string>("");
  const listRef = useRef<HTMLDivElement>(null);

  const allEntries = useMemo(
    () => (isAdmin ? [...frontEntries, ...consoleEntries] : frontEntries),
    [isAdmin, frontEntries, consoleEntries],
  );

  const normalized = query.trim().toLowerCase();

  const matchingAll = useMemo(() => {
    if (!normalized) return allEntries;
    return allEntries.filter(({ menu, parents }) => {
      const hay = [menu.name, ...parents, menu.description, menu.path]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(normalized);
    });
  }, [allEntries, normalized]);

  const counts = useMemo(() => {
    let front = 0;
    let consoleCount = 0;
    for (const entry of matchingAll) {
      if (entry.section === "front") front += 1;
      else consoleCount += 1;
    }
    return { all: matchingAll.length, front, console: consoleCount };
  }, [matchingAll]);

  const filtered = useMemo(() => {
    if (!isAdmin || scope === "all") return matchingAll;
    return matchingAll.filter((entry) => entry.section === scope);
  }, [isAdmin, matchingAll, scope]);

  const frontItems = useMemo(
    () => filtered.filter((entry) => entry.section === "front"),
    [filtered],
  );
  const consoleItems = useMemo(
    () => filtered.filter((entry) => entry.section === "console"),
    [filtered],
  );

  const entryKey = (entry: SearchEntry) => `${entry.section}:${entry.menu.id}`;
  const activeEntry =
    filtered.find((entry) => entryKey(entry) === activeKey) ??
    filtered[0] ??
    null;
  const resolvedActiveKey = activeEntry ? entryKey(activeEntry) : "";

  useEffect(() => {
    if (!resolvedActiveKey || !listRef.current) return;
    const escaped =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(resolvedActiveKey)
        : resolvedActiveKey.replace(/["\\]/g, "\\$&");
    listRef.current
      .querySelector(`[data-command-key="${escaped}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [resolvedActiveKey]);

  function handleKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (filtered.length === 0) return;
      e.preventDefault();
      const idx = filtered.findIndex(
        (entry) => entryKey(entry) === resolvedActiveKey,
      );
      const next =
        e.key === "ArrowDown"
          ? (idx + 1) % filtered.length
          : (idx - 1 + filtered.length) % filtered.length;
      setActiveKey(entryKey(filtered[next]));
    } else if (e.key === "Tab" && !e.shiftKey && isAdmin) {
      e.preventDefault();
      const order: SearchScope[] = ["all", "front", "console"];
      setScope(order[(order.indexOf(scope) + 1) % order.length]);
    } else if (e.key === "Enter" && activeEntry?.menu.path) {
      e.preventDefault();
      onSelect(activeEntry.menu.path);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  }

  function resetFilters() {
    setQuery("");
    setScope("all");
    setActiveKey("");
  }

  const renderGroup = (title: string, items: SearchEntry[]) => {
    if (items.length === 0) return null;
    return (
      <div>
        <p className="px-3.5 pt-2.5 pb-1 text-[11px] font-medium text-muted-foreground">
          {title}
        </p>
        {items.map((entry) => {
          const key = entryKey(entry);
          const { menu, parents } = entry;
          const active = key === resolvedActiveKey;
          const isCurrent = menu.path === pathname;
          const subtitle =
            parents.length > 0
              ? `${parents.join(" / ")} · ${menu.path}`
              : menu.path;
          return (
            <button
              key={key}
              data-command-key={key}
              type="button"
              onMouseEnter={() => setActiveKey(key)}
              onClick={() => menu.path && onSelect(menu.path)}
              className={cn(
                "relative flex w-full items-center gap-3 px-3.5 py-2 text-left transition-colors",
                active
                  ? "bg-brand/8 text-foreground dark:bg-white/6"
                  : "text-foreground/85 hover:bg-muted/50",
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-brand"
                />
              )}
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                  active
                    ? "border-brand/30 bg-surface text-brand shadow-2xs"
                    : "border-border/60 bg-background text-muted-foreground",
                )}
              >
                {menu.icon ? (
                  <MenuIcon name={menu.icon} className="size-4" />
                ) : (
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-current opacity-50"
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">{menu.name}</span>
                  {isCurrent && (
                    <span className="shrink-0 rounded border border-brand/25 bg-brand/10 px-1.5 py-0.5 text-[10px] font-medium text-brand">
                      当前
                    </span>
                  )}
                </span>
                <span className="block truncate font-mono text-[11px] text-muted-foreground">
                  {subtitle}
                </span>
              </span>
              {active && (
                <CornerDownLeft className="size-3.5 shrink-0 text-brand" />
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* 曜石金属头部 */}
      <div
        className="border-b border-(--ink-line) bg-(--ink) px-4 pt-3.5 pb-2.5 text-(--ink-fg)"
        style={{
          backgroundImage:
            "radial-gradient(120% 90% at 8% 0%, color-mix(in oklab, var(--brand) 16%, transparent), transparent 62%)",
        }}
      >
        <div className="flex items-center gap-3">
          <JokerBoxMark className="size-5 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入页面名称或路由…"
            aria-label="搜索页面"
            className="min-w-0 flex-1 bg-transparent text-sm text-(--ink-fg) outline-none placeholder:text-(--ink-muted)"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="清空搜索"
              className="rounded p-1 text-(--ink-muted) hover:bg-white/10 hover:text-(--ink-fg) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand)/55"
            >
              <X className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭搜索面板"
            className="shrink-0 rounded-[5px] transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand)/55"
          >
            <KeyCap dark>ESC</KeyCap>
          </button>
        </div>

        {isAdmin && (
          <div className="mt-3 flex items-center gap-1.5">
            {SCOPES.map((s) => {
              const active = scope === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setScope(s.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand)/55",
                    active
                      ? "bg-white/12 font-medium text-(--ink-fg) ring-1 ring-(color:--ink-brand)/35"
                      : "text-(--ink-muted) hover:bg-white/6 hover:text-(--ink-fg)",
                  )}
                >
                  <span>{s.label}</span>
                  <span className="text-[10px] tabular-nums opacity-75">
                    {counts[s.id]}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 结果托盘 */}
      <div ref={listRef} className="max-h-[320px] overflow-y-auto bg-surface pb-2">
        {loading && allEntries.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            正在加载菜单…
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-center">
            <JokerBoxMark
              variant="mono"
              className="size-8 text-muted-foreground/45"
            />
            <p className="text-sm text-muted-foreground">
              {query ? `未检索到「${query}」` : "当前分区暂无可访问页面"}
            </p>
            {(query || scope !== "all") && (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                重置条件
              </Button>
            )}
          </div>
        ) : (
          <>
            {renderGroup("前台页面", frontItems)}
            {isAdmin && renderGroup("管理后台", consoleItems)}
          </>
        )}
      </div>

      {/* 底部键位说明 */}
      <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-background/70 px-4 py-2 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <KeyCap>↑</KeyCap>
            <KeyCap>↓</KeyCap>
            选择
          </span>
          <span className="inline-flex items-center gap-1">
            <KeyCap>↵</KeyCap>
            打开
          </span>
          {isAdmin && (
            <span className="hidden items-center gap-1 sm:inline-flex">
              <KeyCap>Tab</KeyCap>
              切分区
            </span>
          )}
          <span className="hidden items-center gap-1 sm:inline-flex">
            <KeyCap>ESC</KeyCap>
            关闭
          </span>
        </div>
        <span className="shrink-0 tabular-nums">共 {filtered.length} 项</span>
      </div>
    </>
  );
}

// 拆成两个组件以确保非管理员绝不调用后台 useAccess(ADMIN)，同时符合 Hooks 规则。
function AdminCommandPaletteBody(props: {
  pathname: string;
  onSelect: (path: string) => void;
  onClose: () => void;
}) {
  const front = useAccess(PERMISSION_SCOPE.FRONT);
  const consoleAccess = useAccess(PERMISSION_SCOPE.ADMIN);
  const frontEntries = useMemo(
    () => toEntries(front.menus, "front"),
    [front.menus],
  );
  const consoleEntries = useMemo(
    () => toEntries(consoleAccess.menus, "console"),
    [consoleAccess.menus],
  );
  return (
    <CommandPaletteView
      frontEntries={frontEntries}
      consoleEntries={consoleEntries}
      isAdmin
      loading={front.loading || consoleAccess.loading}
      {...props}
    />
  );
}

function StandardCommandPaletteBody(props: {
  pathname: string;
  onSelect: (path: string) => void;
  onClose: () => void;
}) {
  const front = useAccess(PERMISSION_SCOPE.FRONT);
  const frontEntries = useMemo(
    () => toEntries(front.menus, "front"),
    [front.menus],
  );
  return (
    <CommandPaletteView
      frontEntries={frontEntries}
      consoleEntries={[]}
      isAdmin={false}
      loading={front.loading}
      {...props}
    />
  );
}

// 全局搜索（曜石指挥台）：Ctrl/Cmd+K 或顶栏按钮打开，搜索当前用户有权限的页面（菜单树已由后端过滤）。
// 菜单树仅在首次打开弹窗后才挂载拉取；后台菜单仅对管理员挂载。
export function CommandMenu({
  className,
  mobileClassName,
  compactInContainer = false,
}: {
  className?: string;
  mobileClassName?: string;
  /** 父容器声明 @container 时，按容器宽度（而非视口宽度）在搜索胶囊与图标钮间切换 */
  compactInContainer?: boolean;
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useUserDisplay();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Mac 只认 Cmd+K：Ctrl+K 在 Mac 编辑器里是「删到行尾」，不抢。
      const mod = isMac() ? e.metaKey : e.ctrlKey;
      if (e.key.toLowerCase() === "k" && mod && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function go(path: string) {
    setOpen(false);
    // 同 path 带 query 的详情态：与导航 Link 相同的处理（见 hooks/useNavTo）
    if (path === pathname && window.location.search !== "") {
      window.history.pushState(null, "", path);
      window.dispatchEvent(new PopStateEvent("popstate"));
      return;
    }
    router.push(path);
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className={cn(
          "hidden w-44 justify-start gap-2 font-normal text-muted-foreground",
          compactInContainer ? "@[1180px]:inline-flex" : "lg:inline-flex",
          className,
        )}
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">搜索页面</span>
        <Kbd>{isMac() ? "⌘ K" : "Ctrl K"}</Kbd>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label="搜索页面"
        className={cn(
          "text-muted-foreground",
          compactInContainer ? "@[1180px]:hidden" : "lg:hidden",
          mobileClassName,
        )}
      >
        <Search className="h-4 w-4" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className={cn(
            OBSIDIAN_INK_VARS,
            "flex flex-col gap-0 overflow-hidden rounded-2xl border-border/80 bg-surface p-0 shadow-2xl sm:max-w-[540px]",
          )}
        >
          <DialogHeader className="sr-only">
            <DialogTitle>搜索页面</DialogTitle>
            <DialogDescription>输入名称或路由，跳转到对应页面</DialogDescription>
          </DialogHeader>
          {open &&
            (user?.admin ? (
              <AdminCommandPaletteBody
                pathname={pathname}
                onSelect={go}
                onClose={() => setOpen(false)}
              />
            ) : (
              <StandardCommandPaletteBody
                pathname={pathname}
                onSelect={go}
                onClose={() => setOpen(false)}
              />
            ))}
        </DialogContent>
      </Dialog>
    </>
  );
}

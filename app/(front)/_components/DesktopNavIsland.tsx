"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
} from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { MenuIcon } from "@/components/menuIcons";
import { useNavTo } from "@/hooks/useNavTo";
import { useSlidingIndicator } from "@/hooks/useSlidingIndicator";
import { menuContains } from "@/lib/nav-match";
import { cn } from "@/lib/utils";
import type { PermissionNavNode } from "@/types";

// 胶囊/药丸圆角：跟随主题 --radius（圆润主题为完整胶囊，直角主题 --radius:0 自动退化为利落方条）。
export const NAV_PILL_RADIUS = "rounded-[min(9999px,calc(var(--radius)*4))]";

const navItemBaseClass = cn(
  "relative z-10 inline-flex h-8 items-center gap-1 px-2.5 text-[13px] whitespace-nowrap outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 @[1180px]:px-3.5",
  NAV_PILL_RADIUS,
);

// 桌面浮岛胶囊导航：悬停淡影 + 反白实心胶囊滑动 + 双栏毛玻璃下拉面板。
// 键盘 Tab 聚焦父项只移动 hover 淡影、不自动弹开下拉（由点击/Enter/Space 或鼠标悬停打开）。
export function DesktopNavIsland({
  navItems,
  menuItems,
  pathname,
  activePath,
  activeKey,
}: {
  navItems: PermissionNavNode[];
  menuItems: PermissionNavNode[];
  pathname: string;
  activePath?: string;
  activeKey: string | null;
}) {
  const navTo = useNavTo();

  // 下拉展开键绑定当前 pathname：路由变化后自动视为关闭，无需在 effect 里 setState。
  const [openState, setOpenState] = useState<{ key: string; pathname: string } | null>(null);
  const openKey = openState?.pathname === pathname ? openState.key : null;
  const setOpenKey = useCallback(
    (key: string | null) => setOpenState(key ? { key, pathname } : null),
    [pathname],
  );
  const [hoverKey, setHoverKey] = useState<string | null>(null);

  const navRef = useRef<HTMLDivElement>(null);
  const capsuleRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setHoverKey(null);
      setOpenKey(null);
    }, 120);
  }, [cancelClose, setOpenKey]);

  useEffect(() => cancelClose, [cancelClose]);

  useEffect(() => {
    if (!openKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenKey(null);
        setHoverKey(null);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) {
        setOpenKey(null);
        setHoverKey(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [openKey, setOpenKey]);

  const handleNavBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!navRef.current?.contains(e.relatedTarget as Node | null)) {
      setOpenKey(null);
      setHoverKey(null);
    }
  };

  const layoutKey = navItems.map((m) => m.id).join(",");
  const activeRef = useSlidingIndicator<HTMLSpanElement>(capsuleRef, activeKey, layoutKey);
  const hoverRef = useSlidingIndicator<HTMLSpanElement>(capsuleRef, hoverKey, layoutKey);

  const openItem = menuItems.find((m) => String(m.id) === openKey && m.children?.length);
  const openChildren = openItem?.children ?? [];
  const multiCol = openChildren.length > 5;

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>, path: string) => {
    setOpenKey(null);
    setHoverKey(null);
    navTo(e, path);
  };

  return (
    <div
      ref={navRef}
      className="relative hidden md:block"
      onMouseEnter={cancelClose}
      onMouseLeave={scheduleClose}
      onBlur={handleNavBlur}
    >
      <nav
        ref={capsuleRef}
        aria-label="主导航"
        data-slot="nav-island"
        className={cn(
          "relative flex items-center gap-0.5 border border-border/70 bg-surface/75 p-1 backdrop-blur-xl",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.55),var(--elevation-lg)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),var(--elevation-lg)]",
          NAV_PILL_RADIUS,
        )}
      >
        <span
          ref={hoverRef}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-1 left-0 bg-foreground/[0.07] opacity-0 transition-[transform,width,opacity] duration-[320ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
            NAV_PILL_RADIUS,
          )}
        />
        <span
          ref={activeRef}
          data-slot="nav-island-indicator"
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-1 left-0 bg-foreground opacity-0 transition-[transform,width,opacity] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
            "shadow-[0_6px_16px_-6px_color-mix(in_oklab,var(--foreground)_70%,transparent)]",
            NAV_PILL_RADIUS,
          )}
        />
        {navItems.map((item) => {
          const itemKey = String(item.id);
          const active = itemKey === activeKey;
          const hasChildren = !!item.children?.length;
          const isOpen = openKey === itemKey;
          const onEnter = () => {
            cancelClose();
            setHoverKey(itemKey);
            setOpenKey(hasChildren ? itemKey : null);
          };
          const onFocus = () => setHoverKey(itemKey);
          const itemClass = cn(
            navItemBaseClass,
            active
              ? "font-medium text-background"
              : "text-muted-foreground hover:text-foreground",
          );

          if (hasChildren) {
            return (
              <button
                key={item.id}
                type="button"
                data-nav-key={itemKey}
                aria-expanded={isOpen}
                aria-haspopup="true"
                onMouseEnter={onEnter}
                onFocus={onFocus}
                onClick={() => setOpenKey(isOpen ? null : itemKey)}
                className={itemClass}
              >
                {item.name}
                <ChevronDown
                  className={cn(
                    "size-3 opacity-60 transition-transform duration-300 motion-reduce:transition-none",
                    isOpen && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>
            );
          }

          const href = item.path ?? "/";
          return (
            <Link
              key={item.id}
              href={href}
              data-nav-key={itemKey}
              aria-current={active ? "page" : undefined}
              onMouseEnter={onEnter}
              onFocus={onFocus}
              onClick={(e) => handleLinkClick(e, href)}
              className={itemClass}
            >
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* 双栏毛玻璃下拉面板：左特写卡 / 右子项列表（>5 项两列） */}
      {openItem && (
        <div className="absolute top-full left-1/2 z-30 -translate-x-1/2 pt-3">
          <div
            key={openItem.id}
            data-slot="nav-island-panel"
            className={cn(
              "grid max-w-[calc(100vw-2rem)] gap-1.5 rounded-[calc(var(--radius)*2)] border border-border/70 bg-surface/88 p-1.5 shadow-2xl backdrop-blur-xl",
              "animate-in fade-in-0 zoom-in-[0.97] slide-in-from-top-1 duration-200 motion-reduce:animate-none",
              multiCol ? "w-[680px] grid-cols-[200px_1fr]" : "w-[560px] grid-cols-[196px_1fr]",
            )}
          >
            <div className="relative flex flex-col overflow-hidden rounded-[calc(var(--radius)*1.5)] border border-border/60 bg-background p-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_0%_0%,color-mix(in_oklab,var(--brand)_24%,transparent),transparent_65%)]"
              />
              {openItem.icon ? (
                <span className="relative flex size-10 items-center justify-center rounded-lg bg-foreground text-background shadow-md">
                  <MenuIcon name={openItem.icon} className="size-5" />
                </span>
              ) : null}
              <div className="relative mt-auto pt-6">
                <p className="text-base font-semibold tracking-tight text-foreground">
                  {openItem.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {openItem.description || `共 ${openChildren.length} 项入口`}
                </p>
              </div>
            </div>

            <ul className={cn("gap-0.5 p-1", multiCol ? "grid grid-cols-2" : "flex flex-col")}>
              {openChildren.map((c) => {
                const childActive = menuContains(c, activePath);
                const childHref = c.path ?? "/";
                return (
                  <li key={c.id}>
                    <Link
                      href={childHref}
                      aria-current={childActive ? "page" : undefined}
                      onClick={(e) => handleLinkClick(e, childHref)}
                      className={cn(
                        "group/item flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/50",
                        childActive
                          ? "bg-foreground/[0.06] dark:bg-foreground/[0.09]"
                          : "hover:bg-foreground/[0.04]",
                      )}
                    >
                      {c.icon ? (
                        <span
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.85)] border shadow-xs transition-colors duration-150",
                            childActive
                              ? "border-transparent bg-foreground text-background"
                              : "bg-background text-muted-foreground group-hover/item:text-foreground",
                          )}
                        >
                          <MenuIcon name={c.icon} className="size-4" />
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-foreground">
                          {c.name}
                        </span>
                        {c.description ? (
                          <span className="line-clamp-2 text-xs text-muted-foreground">
                            {c.description}
                          </span>
                        ) : null}
                      </span>
                      {childActive && (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-brand"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

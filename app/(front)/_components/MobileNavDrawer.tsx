"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Menu, Palette } from "lucide-react";
import { AppearancePanel } from "@/components/AppearancePanel";
import { LogoMark } from "@/components/LogoMark";
import { MenuIcon } from "@/components/menuIcons";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { UserMobilePanel } from "@/components/user-menu/UserMobilePanel";
import { useNavTo } from "@/hooks/useNavTo";
import { menuContains } from "@/lib/nav-match";
import { cn } from "@/lib/utils";
import type { PermissionNavNode } from "@/types";

// 移动菜单一级行：选中 = 反白实心胶囊 + 右侧品牌圆点。
function mobileRowClass(active: boolean) {
  return cn(
    "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm transition-[background-color,color,box-shadow] duration-150",
    active
      ? "bg-foreground font-medium text-background shadow-[0_6px_16px_-6px_color-mix(in_oklab,var(--foreground)_55%,transparent)]"
      : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
  );
}

// 前台移动端导航抽屉：同步浮岛风格（一级反白胶囊，二级内凹托底 + 浮起白卡）。
export function MobileNavDrawer({
  navItems,
  activePath,
  activeKey,
  authenticated,
}: {
  navItems: PermissionNavNode[];
  activePath?: string;
  activeKey: string | null;
  authenticated: boolean;
}) {
  const navTo = useNavTo();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground md:hidden"
          aria-label="打开菜单"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-80 gap-0 p-0" aria-describedby={undefined}>
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2 font-brand text-lg font-semibold">
            <LogoMark />
            Joker Box
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3">
          {navItems.map((item) => {
            const active = String(item.id) === activeKey;
            if (item.children?.length) {
              return (
                <Collapsible key={item.id} defaultOpen={active} className="group/mobile">
                  <CollapsibleTrigger
                    className={cn(mobileRowClass(false), active && "font-medium text-foreground")}
                  >
                    {item.icon && <MenuIcon name={item.icon} className="h-4 w-4 shrink-0" />}
                    <span className="flex-1 truncate text-left">{item.name}</span>
                    <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]/mobile:rotate-90" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mx-1 mt-1 mb-1.5 flex flex-col gap-0.5 rounded-lg bg-foreground/[0.04] p-1 dark:bg-black/28">
                      {item.children.map((c) => {
                        const childActive = menuContains(c, activePath);
                        const childHref = c.path ?? "/";
                        return (
                          <Link
                            key={c.id}
                            href={childHref}
                            aria-current={childActive ? "page" : undefined}
                            onClick={(e) => {
                              close();
                              if (c.path) navTo(e, c.path);
                            }}
                            className={cn(
                              "relative flex min-h-9 w-full flex-col items-start justify-center gap-0.5 rounded-[calc(var(--radius)*0.75)] py-1.5 pr-3 pl-7 text-sm transition-[background-color,color,box-shadow] duration-150",
                              childActive
                                ? "bg-surface font-medium text-foreground shadow-sm ring-1 ring-border/60 dark:bg-[color-mix(in_oklab,var(--surface)_90%,white)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_2px_6px_rgb(0_0_0/0.35)] dark:ring-white/15"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {childActive && (
                              <span
                                className="absolute top-1/2 left-3 size-1.5 -translate-y-1/2 rounded-full bg-brand"
                                aria-hidden="true"
                              />
                            )}
                            <span>{c.name}</span>
                            {c.description ? (
                              <span className="text-xs font-normal text-muted-foreground">
                                {c.description}
                              </span>
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              );
            }

            const href = item.path ?? "/";
            return (
              <Link
                key={item.id}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={(e) => {
                  close();
                  if (item.path) navTo(e, item.path);
                }}
                className={mobileRowClass(active)}
              >
                {item.icon && (
                  <MenuIcon
                    name={item.icon}
                    className={cn("h-4 w-4 shrink-0", active && "text-background")}
                  />
                )}
                <span className="flex-1 truncate">{item.name}</span>
                {active && (
                  <span className="size-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                )}
              </Link>
            );
          })}

          {/* 外观内联在滚动区，避免在 Sheet 里再开浮层 */}
          <Collapsible className="group/mobile mt-2 border-t pt-2">
            <CollapsibleTrigger className={mobileRowClass(false)}>
              <Palette className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate text-left">外观设置</span>
              <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]/mobile:rotate-90" />
            </CollapsibleTrigger>
            <CollapsibleContent className="px-2 py-2">
              <AppearancePanel showLayout />
            </CollapsibleContent>
          </Collapsible>
        </nav>
        <div className="border-t">
          {authenticated ? (
            <UserMobilePanel onNavigate={close} />
          ) : (
            <div className="flex gap-2 p-3">
              <Button asChild variant="outline" className="flex-1">
                <Link href="/register" onClick={close}>
                  注册
                </Link>
              </Button>
              <Button asChild className="flex-1">
                <Link href="/login" onClick={close}>
                  登录
                </Link>
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

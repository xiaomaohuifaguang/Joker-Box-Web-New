"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { LogoMark } from "@/components/LogoMark";
import { MenuIcon } from "@/components/menuIcons";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAccess } from "@/hooks/useAccess";
import { useCurrentSearch } from "@/hooks/useActiveMenu";
import { useNavTo } from "@/hooks/useNavTo";
import { menuContains, resolveActiveMenuPath } from "@/lib/nav-match";
import { cn } from "@/lib/utils";
import type { PermissionScope } from "@/types";

// 应用侧栏（前台 side 模式 + 后台共用）：菜单由 myAccess(scope) 驱动，可折叠图标栏 + 移动端 Sheet。
// 一级带图标，二级不带；选中态统一走 lib/nav-match（支持 ROUTE 的 activeMenu 高亮）。
export function AppSidebar({
  scope,
  homeHref,
  subtitle,
  pinHome = false,
  variant = "floating",
  footer,
}: {
  scope: PermissionScope;
  /** Logo 指向 */
  homeHref: string;
  subtitle: string;
  /** 菜单首位常驻「首页」（前台用；接口若也返回 "/" 则去重） */
  pinHome?: boolean;
  /** 外观变体：floating（前台无界画布）/ crafted（后台精工壳体） */
  variant?: "floating" | "crafted";
  footer: ReactNode;
}) {
  const pathname = usePathname();
  const search = useCurrentSearch();
  const navTo = useNavTo();
  const { menus, routes, loading } = useAccess(scope);
  const { state, isMobile, setOpenMobile } = useSidebar();
  // 分组展开状态（按节点 id 记，兼容 path 为空的 DIR 分组）。
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>({});

  const items = (menus ?? []).filter((m) => !pinHome || m.path !== "/");
  const activePath = resolveActiveMenuPath(items, routes, pathname, search);
  const closeMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar variant={variant} collapsible="icon">
      <SidebarHeader className="px-3 pt-3.5 pb-2 group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="h-10 text-foreground hover:bg-transparent">
              <Link href={homeHref} onClick={closeMobile}>
                <LogoMark />
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <span data-slot="logo-text" className="font-brand truncate font-semibold">
                    Joker Box
                  </span>
                  <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-2.5 py-2">
          <SidebarGroupContent>
            <SidebarMenu>
              {pinHome && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/"} tooltip="首页">
                    <Link href="/" onClick={closeMobile}>
                      <MenuIcon name="Home" />
                      <span>首页</span>
                      {pathname === "/" && (
                        <span
                          className="ml-auto size-1.5 shrink-0 rounded-full bg-brand group-data-[collapsible=icon]:hidden"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {loading ? (
                <>
                  <SidebarMenuSkeleton showIcon />
                  <SidebarMenuSkeleton showIcon />
                  <SidebarMenuSkeleton showIcon />
                  <SidebarMenuSkeleton showIcon />
                </>
              ) : (
                items.map((item) => {
                  const active = menuContains(item, activePath);

                  if (!item.children?.length) {
                    const href = item.path ?? "#";
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton asChild isActive={active} tooltip={item.name}>
                          <Link
                            href={href}
                            onClick={(e) => {
                              if (item.path) navTo(e, item.path);
                              closeMobile();
                            }}
                          >
                            <MenuIcon name={item.icon ?? ""} />
                            <span>{item.name}</span>
                            {active && (
                              <span
                                className="ml-auto size-1.5 shrink-0 rounded-full bg-brand group-data-[collapsible=icon]:hidden"
                                aria-hidden="true"
                              />
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  }

                  // 折叠态：点开向右毛玻璃浮层，子项自动关闭并跳转
                  if (state === "collapsed" && !isMobile) {
                    return (
                      <SidebarMenuItem key={item.id}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <SidebarMenuButton isActive={active}>
                              <MenuIcon name={item.icon ?? ""} />
                              <span>{item.name}</span>
                              <ChevronRight className="ml-auto group-data-[collapsible=icon]:hidden" />
                            </SidebarMenuButton>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            side="right"
                            align="start"
                            sideOffset={8}
                            className="w-52 rounded-xl border-border/70 bg-surface/92 p-1.5 shadow-xl backdrop-blur-xl"
                          >
                            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                              {item.name}
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {item.children.map((child) => {
                              const childActive = menuContains(child, activePath);
                              const childHref = child.path ?? "#";
                              return (
                                <DropdownMenuItem
                                  asChild
                                  key={child.id}
                                  className={cn(
                                    "rounded-lg",
                                    childActive &&
                                      "bg-foreground/[0.06] font-medium text-foreground focus:bg-foreground/[0.08]",
                                  )}
                                >
                                  <Link
                                    href={childHref}
                                    onClick={(e) => {
                                      if (child.path) navTo(e, child.path);
                                    }}
                                    className="flex items-center gap-2"
                                  >
                                    <span className="truncate">{child.name}</span>
                                    {childActive && (
                                      <span
                                        className="ml-auto size-1.5 shrink-0 rounded-full bg-brand"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </Link>
                                </DropdownMenuItem>
                              );
                            })}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </SidebarMenuItem>
                    );
                  }

                  return (
                    <Collapsible
                      key={item.id}
                      asChild
                      open={openGroups[item.id] ?? active}
                      onOpenChange={(open) =>
                        setOpenGroups((prev) => ({ ...prev, [item.id]: open }))
                      }
                      className="group/collapsible"
                    >
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton tooltip={item.name} data-group-active={active}>
                            <MenuIcon name={item.icon ?? ""} />
                            <span>{item.name}</span>
                            <ChevronRight className="ml-auto text-muted-foreground transition-transform group-data-[state=open]/collapsible:rotate-90" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.children.map((child) => {
                              const childActive = menuContains(child, activePath);
                              const childHref = child.path ?? "#";
                              return (
                                <SidebarMenuSubItem key={child.id}>
                                  <SidebarMenuSubButton asChild isActive={childActive}>
                                    <Link
                                      href={childHref}
                                      onClick={(e) => {
                                        if (child.path) navTo(e, child.path);
                                        closeMobile();
                                      }}
                                    >
                                      {childActive && (
                                        <span
                                          className="absolute top-1/2 left-3.5 size-1.5 -translate-y-1/2 rounded-full bg-brand"
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span>{child.name}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  );
                })
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-2.5 group-data-[collapsible=icon]:px-1.5">{footer}</SidebarFooter>
    </Sidebar>
  );
}

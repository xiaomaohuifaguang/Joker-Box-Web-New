"use client";

import { ChevronsUpDown } from "lucide-react";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { UserAvatar } from "@/components/UserAvatar";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { UserMenuDropdown } from "@/components/user-menu/UserMenuDropdown";
import { useUserDisplay } from "@/hooks/useUserDisplay";
import { cn } from "@/lib/utils";

// 侧栏底部的用户入口（方案 D 曜石迷你凭卡）：展开态向上弹出、折叠图标态透明居中并向右弹出。
export function SidebarUserMenu({ context }: { context: "front" | "console" }) {
  const { user, name, initials } = useUserDisplay();
  const { state, isMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <UserMenuDropdown
          context={context}
          side={collapsed ? "right" : "top"}
          align={collapsed ? "end" : "start"}
        >
          <SidebarMenuButton
            size="lg"
            tooltip={name}
            aria-label={collapsed ? "用户菜单" : undefined}
            className={cn(
              // 展开态：曜石迷你凭卡
              "relative h-auto overflow-hidden rounded-[calc(var(--radius)*1.3)] bg-(--ink) p-2 text-(--ink-fg) shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_6px_16px_-8px_rgb(0_0_0/0.45)] transition-[opacity,box-shadow] duration-150",
              // 悬停与展开态（覆写基础 hover 背景防闪白）
              "hover:bg-(--ink) hover:text-(--ink-fg) hover:opacity-95",
              "data-[state=open]:bg-(--ink) data-[state=open]:text-(--ink-fg) data-[state=open]:ring-1 data-[state=open]:ring-(color:--ink-brand)/55",
              // 折叠图标态：还原为透明居中头像钮
              "group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-1! group-data-[collapsible=icon]:text-foreground group-data-[collapsible=icon]:shadow-none",
              "group-data-[collapsible=icon]:hover:bg-foreground/[0.05] group-data-[collapsible=icon]:hover:opacity-100",
              "group-data-[collapsible=icon]:data-[state=open]:bg-foreground/[0.08] group-data-[collapsible=icon]:data-[state=open]:ring-0",
              OBSIDIAN_INK_VARS,
            )}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_120%_at_100%_0%,color-mix(in_oklab,var(--brand)_32%,transparent),transparent_60%)] group-data-[collapsible=icon]:hidden"
            />
            <UserAvatar
              userId={user?.userId}
              initials={initials}
              className="relative size-8 shrink-0 rounded-lg ring-1 ring-white/15 group-data-[collapsible=icon]:ring-border/70"
              fallbackClassName="rounded-lg bg-brand-2 text-xs font-semibold text-background"
            />
            <div className="relative grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[13px] font-semibold text-(--ink-fg)">
                  {name}
                </span>
                {user?.admin && (
                  <span
                    className="size-1.5 shrink-0 rounded-full bg-(--ink-brand) shadow-[0_0_6px_var(--ink-brand)]"
                    aria-hidden="true"
                  />
                )}
              </div>
              <span className="truncate font-mono text-[11px] text-(--ink-muted)">
                @{user?.username ?? "-"}
              </span>
            </div>
            <ChevronsUpDown className="relative ml-auto size-3.5! shrink-0 text-(--ink-muted) group-data-[collapsible=icon]:hidden" />
          </SidebarMenuButton>
        </UserMenuDropdown>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

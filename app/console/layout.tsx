"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  AiChatDockPanel,
  AiSidebarAutoCollapse,
} from "@/components/ai-chat/AiChatDockPanel";
import { AiChatTrigger } from "@/components/ai-chat/AiChatTrigger";
import { AppearanceMenu } from "@/components/AppearanceMenu";
import { CommandMenu } from "@/components/CommandMenu";
import { RequireAdmin } from "@/components/RequireAdmin";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useActiveMenu } from "@/hooks/useActiveMenu";
import { PERMISSION_SCOPE } from "@/types";
import { ConsoleBreadcrumb } from "./_components/ConsoleBreadcrumb";
import { ConsoleSidebar } from "./_components/ConsoleSidebar";

// 后台浏览器页签标题联动：跟随当前命中的后台菜单名，未命中时 /console 显示「仪表盘」，卸载恢复默认。
// 用 MutationObserver 防止 Next.js 在仅改 query 的软导航（如 ?tableId=）时把 <title> 覆写回默认值。
function ConsoleTitleSync() {
  const pathname = usePathname();
  const activeMenu = useActiveMenu(PERMISSION_SCOPE.ADMIN);

  useEffect(() => {
    const label = activeMenu?.name ?? (pathname === "/console" ? "仪表盘" : "");
    const expected = label ? `${label} - Joker Box` : "Joker Box";
    const sync = () => {
      if (document.title !== expected) {
        document.title = expected;
      }
    };
    sync();

    // 监听 document.head 而非单个 <title> 节点：Next.js 16 在软导航后会替换整个 <title> 元素。
    const observer = new MutationObserver(sync);
    observer.observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => {
      observer.disconnect();
      document.title = "Joker Box";
    };
  }, [activeMenu?.name, pathname]);

  return null;
}

// 后台布局（方案 C 精工壳体）：所有 /console/* 都经 <RequireAdmin>（登录 + admin）守卫。
// 紧凑 8px 框距 + 左侧精工侧栏 + 主区（h-12 齐平顶栏、胶囊面包屑、连体分格工具排）+ 右侧精工圆角 AI 停靠面板。
export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAdmin>
      <ConsoleTitleSync />
      <SidebarProvider className="h-svh overflow-hidden">
        <ConsoleSidebar />
        <SidebarInset className="flex min-w-0 flex-col overflow-hidden">
          <header className="flex h-12 shrink-0 items-center gap-2.5 border-b border-border/70 bg-surface/60 px-3.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <SidebarTrigger className="size-7 rounded-md border border-border/60 bg-background text-muted-foreground hover:text-foreground" />
              </TooltipTrigger>
              <TooltipContent>切换侧栏</TooltipContent>
            </Tooltip>
            <span className="h-4 w-px bg-border/80" aria-hidden="true" />
            <ConsoleBreadcrumb />
            <div className="ml-auto inline-flex h-8 shrink-0 items-center divide-x divide-border/70 overflow-hidden rounded-lg border border-border/70 bg-background shadow-2xs">
              <span className="flex h-full items-center">
                <CommandMenu
                  className="h-full w-40 rounded-none border-0 bg-transparent shadow-none hover:bg-foreground/[0.04]"
                  mobileClassName="h-full w-8 rounded-none"
                />
              </span>
              <AiChatTrigger className="h-full w-8 rounded-none" />
              <AppearanceMenu className="h-full w-8 rounded-none" />
            </div>
          </header>
          <div className="flex-1 overflow-y-auto p-6">{children}</div>
        </SidebarInset>
        <AiSidebarAutoCollapse />
        <AiChatDockPanel variant="console" />
      </SidebarProvider>
    </RequireAdmin>
  );
}

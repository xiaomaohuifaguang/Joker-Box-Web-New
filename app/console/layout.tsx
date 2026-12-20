"use client";

import type { ReactNode } from "react";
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
import { ConsoleBreadcrumb } from "./_components/ConsoleBreadcrumb";
import { ConsoleSidebar } from "./_components/ConsoleSidebar";

// 后台布局：所有 /console/* 都经 <RequireAdmin>（登录 + admin）守卫。
// app-shell（shadcn Sidebar）：左导航侧栏 + 主区 + 右侧 AI 伴随面板；主区顶栏放触发钮
// （桌面折叠 / 移动抽屉）、面包屑、全局搜索、AI 助手开关和外观设置。主区内部滚动，侧栏固定全高。
export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAdmin>
      <SidebarProvider className="h-svh overflow-hidden">
        <ConsoleSidebar />
        <SidebarInset className="flex min-w-0 flex-col overflow-hidden">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <Tooltip>
              <TooltipTrigger asChild>
                <SidebarTrigger />
              </TooltipTrigger>
              <TooltipContent>切换侧栏</TooltipContent>
            </Tooltip>
            <ConsoleBreadcrumb />
            <div className="ml-auto flex items-center gap-2">
              <CommandMenu />
              <AiChatTrigger />
              <AppearanceMenu />
            </div>
          </header>
          <div className="flex-1 overflow-y-auto p-6">{children}</div>
        </SidebarInset>
        <AiSidebarAutoCollapse />
        <AiChatDockPanel variant="shell" />
      </SidebarProvider>
    </RequireAdmin>
  );
}

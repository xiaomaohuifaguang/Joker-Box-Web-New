"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AiChatDockPanel,
  AiSidebarAutoCollapse,
} from "@/components/ai-chat/AiChatDockPanel";
import { AI_CHAT_ROUTE } from "@/components/ai-chat/AiChatProvider";
import { AiChatTrigger } from "@/components/ai-chat/AiChatTrigger";
import { AppearanceMenu } from "@/components/AppearanceMenu";
import { CommandMenu } from "@/components/CommandMenu";
import { SystemPromptBanner } from "@/components/SystemPromptBanner";
import { Button } from "@/components/ui/button";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useActiveMenu } from "@/hooks/useActiveMenu";
import { useAuth } from "@/hooks/useAuth";
import { useFrontLayout } from "@/hooks/useFrontLayout";
import { useMounted } from "@/hooks/useMounted";
import { cn } from "@/lib/utils";
import { PERMISSION_SCOPE } from "@/types";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { FrontBreadcrumb } from "./FrontBreadcrumb";
import { FrontSidebar } from "./FrontSidebar";
import { NAV_PILL_RADIUS } from "./DesktopNavIsland";
import { UserMenu } from "./UserMenu";

// 前台浏览器页签标题联动：仅当当前路由命中前台菜单项时同步，不覆盖自带静态 metadata 的页面（如 /settings/*）。
// 监听 document.head 防止 Next.js 16 软导航替换 <title> 元素后闪回默认值。
function FrontTitleSync() {
  const activeMenu = useActiveMenu(PERMISSION_SCOPE.FRONT);
  const menuName = activeMenu?.name?.trim();

  useEffect(() => {
    if (!menuName) return;
    const expected = `${menuName} - Joker Box`;
    const sync = () => {
      if (document.title !== expected) {
        document.title = expected;
      }
    };
    sync();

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
  }, [menuName]);

  return null;
}

// 前台外壳：两种布局模式可切换（lib/front-layout 持久化，LayoutToggle 切换）：
// - top（默认）：横向 Flex（左主列 Header + 公告横幅 + main + Footer，右停靠 AI 面板 sticky h-svh）。
// - side：仿后台 app-shell（SidebarProvider + FrontSidebar + SidebarInset + 右停靠 AI 面板），
//   inset 顶栏放触发钮/搜索/AI/外观/用户入口，主区内部容器滚动，Footer 在滚动区底部。
// 独立全屏对话页（/chat）下隐藏 Footer、锁满剩余视口高度，且右侧伴随面板与顶栏开关自动隐藏。
// 切换入口在外观菜单（AppearanceMenu），供 (front)/layout.tsx 与 NotFoundPage 共用。
// useMounted 门控：布局存 localStorage（client-only），首帧渲染占位避免顶栏->侧栏跳变。
// --front-chrome-h：顶栏模式 sticky/scroll 偏移 = Header 高（4rem）；侧栏模式 inset 顶栏
// 在滚动区外，sticky 相对容器顶只需小缓冲（0.5rem）。供 website 等页使用。
export function FrontShell({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  const pathname = usePathname();
  const { layout } = useFrontLayout();
  const { authenticated } = useAuth();
  const isChatPage = pathname === AI_CHAT_ROUTE;

  if (!mounted) {
    return <div className="min-h-screen" />;
  }

  if (layout === "side") {
    return (
      <SidebarProvider
        className="h-svh overflow-hidden bg-background"
        style={{ "--front-chrome-h": "0.5rem" } as CSSProperties}
      >
        <FrontTitleSync />
        <FrontSidebar />
        <SidebarInset className="relative flex min-w-0 flex-col overflow-hidden bg-background">
          <header className="flex h-14 shrink-0 items-center gap-3 bg-gradient-to-b from-background via-background/85 to-transparent px-5">
            <Tooltip>
              <TooltipTrigger asChild>
                <SidebarTrigger className="rounded-lg text-muted-foreground hover:text-foreground" />
              </TooltipTrigger>
              <TooltipContent>切换侧栏</TooltipContent>
            </Tooltip>
            <FrontBreadcrumb />
            <div className="ml-auto flex items-center gap-2">
              <CommandMenu
                className={cn(
                  "border-transparent bg-foreground/[0.04] shadow-none hover:bg-foreground/[0.08]",
                  NAV_PILL_RADIUS,
                )}
              />
              <AiChatTrigger className="rounded-full" />
              <AppearanceMenu showLayout className="rounded-full" />
              {authenticated ? (
                <UserMenu />
              ) : (
                <>
                  <Button asChild variant="outline" size="sm" className={NAV_PILL_RADIUS}>
                    <Link href="/register">注册</Link>
                  </Button>
                  <Button asChild size="sm" className={NAV_PILL_RADIUS}>
                    <Link href="/login">登录</Link>
                  </Button>
                </>
              )}
            </div>
          </header>
          <SystemPromptBanner inset />
          {isChatPage ? (
            <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
              {children}
            </main>
          ) : (
            <div className="flex flex-1 flex-col overflow-y-auto">
              <main className="flex flex-1 flex-col">{children}</main>
              <Footer />
            </div>
          )}
        </SidebarInset>
        <AiSidebarAutoCollapse />
        <AiChatDockPanel variant="front-side" />
      </SidebarProvider>
    );
  }

  return (
    <div
      className={cn(
        "flex w-full",
        isChatPage ? "h-svh overflow-hidden" : "min-h-screen",
      )}
      style={{ "--front-chrome-h": "4rem" } as CSSProperties}
    >
      <FrontTitleSync />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <SystemPromptBanner />
        <main
          className={cn(
            "flex flex-1 flex-col",
            isChatPage && "min-h-0 overflow-hidden",
          )}
        >
          {children}
        </main>
        {!isChatPage && <Footer />}
      </div>
      <AiChatDockPanel variant="front-top" />
    </div>
  );
}

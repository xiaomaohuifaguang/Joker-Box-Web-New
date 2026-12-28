"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppearanceMenu } from "@/components/AppearanceMenu";
import { CommandMenu } from "@/components/CommandMenu";
import { AiChatTrigger } from "@/components/ai-chat/AiChatTrigger";
import { Container } from "@/components/Container";
import { LogoMark } from "@/components/LogoMark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useAccess } from "@/hooks/useAccess";
import { useCurrentSearch } from "@/hooks/useActiveMenu";
import { menuContains, resolveActiveMenuPath } from "@/lib/nav-match";
import { cn } from "@/lib/utils";
import { PERMISSION_SCOPE, type PermissionNavNode } from "@/types";
import { DesktopNavIsland, NAV_PILL_RADIUS } from "./DesktopNavIsland";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { UserMenu } from "./UserMenu";

const HOME_ITEM: PermissionNavNode = {
  id: 0,
  parentId: 0,
  type: "MENU",
  path: "/",
  name: "首页",
  icon: "Home",
  sort: -1,
};

// 前台头部（方案 A「浮岛」）：左 logo / 中 DesktopNavIsland / 右 搜索 + AI + 外观 + 用户入口或 MobileNavDrawer。
// 保持 h-16（4rem）以对齐 --front-chrome-h 与 SystemPromptBanner top-16。
// 导航由 /permission/myAccess?scope=FRONT 驱动。
export function Header() {
  const { authenticated } = useAuth();
  const pathname = usePathname();
  const search = useCurrentSearch();
  const { menus, routes } = useAccess(PERMISSION_SCOPE.FRONT);

  // 首页固定常驻首位（logo 也回首页）；接口若也返回 "/" 则去重。
  const menuItems = (menus ?? []).filter((m) => m.path !== "/");
  const navItems: PermissionNavNode[] = [HOME_ITEM, ...menuItems];
  const activePath = resolveActiveMenuPath(menuItems, routes, pathname, search);
  const matchedRoot = menuItems.find((m) => menuContains(m, activePath));
  const activeKey =
    pathname === "/" ? String(HOME_ITEM.id) : matchedRoot ? String(matchedRoot.id) : null;

  return (
    <header
      data-slot="front-header"
      className="@container sticky top-0 z-50 h-16 bg-gradient-to-b from-background via-background/85 to-transparent"
    >
      <Container className="flex h-full items-center gap-3">
        <div className="flex flex-1 shrink-0 items-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <LogoMark />
            <span
              data-slot="logo-text"
              className="font-brand shrink-0 whitespace-nowrap text-lg font-semibold tracking-tight"
            >
              Joker Box
            </span>
          </Link>
        </div>

        <DesktopNavIsland
          navItems={navItems}
          menuItems={menuItems}
          pathname={pathname}
          activePath={activePath}
          activeKey={activeKey}
        />

        <div className="flex flex-1 items-center justify-end gap-2">
          <CommandMenu
            compactInContainer
            className={cn(
              "border-transparent bg-foreground/[0.04] shadow-none hover:bg-foreground/[0.08]",
              NAV_PILL_RADIUS,
            )}
            mobileClassName="rounded-full"
          />
          <AiChatTrigger className="rounded-full" />
          <div className="hidden items-center gap-2 md:flex">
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

          <MobileNavDrawer
            navItems={navItems}
            activePath={activePath}
            activeKey={activeKey}
            authenticated={authenticated}
          />
        </div>
      </Container>
    </header>
  );
}

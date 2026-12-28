"use client";

import { AppSidebar } from "@/components/app-shell/AppSidebar";
import { SidebarUserMenu } from "@/components/app-shell/SidebarUserMenu";
import { PERMISSION_SCOPE } from "@/types";

// 后台侧栏：菜单由 myAccess(ADMIN) 驱动，Logo 回仪表盘。
export function ConsoleSidebar() {
  return (
    <AppSidebar
      scope={PERMISSION_SCOPE.ADMIN}
      homeHref="/console"
      subtitle="管理后台"
      variant="crafted"
      footer={<SidebarUserMenu context="console" />}
    />
  );
}

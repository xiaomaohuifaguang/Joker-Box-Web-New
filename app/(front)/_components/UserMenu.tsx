"use client";

import { UserAvatar } from "@/components/UserAvatar";
import { UserMenuDropdown } from "@/components/user-menu/UserMenuDropdown";
import { useUserDisplay } from "@/hooks/useUserDisplay";

// 前台顶栏的用户头像入口（浮岛风格轻描边圆环）。
export function UserMenu() {
  const { user, initials } = useUserDisplay();
  return (
    <UserMenuDropdown context="front">
      <button
        type="button"
        className="rounded-full bg-surface/75 p-0.5 shadow-xs ring-1 ring-border/70 backdrop-blur-md transition-[box-shadow,color] duration-150 hover:ring-brand/50 data-[state=open]:ring-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="用户菜单"
      >
        <UserAvatar
          userId={user?.userId}
          initials={initials}
          className="h-8 w-8"
          fallbackClassName="bg-brand-2 text-xs font-medium text-background"
        />
      </button>
    </UserMenuDropdown>
  );
}

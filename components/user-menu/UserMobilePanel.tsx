"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, LayoutDashboard, LogOut, Settings } from "lucide-react";
import { useUserDisplay } from "@/hooks/useUserDisplay";
import { LogoutConfirmDialog } from "./LogoutConfirmDialog";
import {
  USER_ACTION_CHEVRON_CLASS,
  USER_ACTION_TILE_CLASS,
  USER_DIVIDER_CLASS,
  USER_LOGOUT_TILE_CLASS,
} from "./menuStyles";
import { UserIdentity } from "./UserIdentity";

const rowClass =
  "group/act flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-foreground/[0.06] dark:hover:bg-foreground/[0.09]";

// 移动菜单底部的用户区：与桌面用户菜单同样的曜石凭卡和图标块入口，退出同样需要确认。
export function UserMobilePanel({ onNavigate }: { onNavigate: () => void }) {
  const { user } = useUserDisplay();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <div className="flex flex-col">
      <div className="p-2.5 pb-1.5">
        <UserIdentity />
      </div>
      <div className="flex flex-col gap-0.5 p-2 pt-0.5">
        {user?.admin ? (
          <Link href="/console" onClick={onNavigate} className={rowClass}>
            <span className={USER_ACTION_TILE_CLASS}>
              <LayoutDashboard className="size-4" />
            </span>
            <span className="flex-1">后台管理</span>
            <ChevronRight className={USER_ACTION_CHEVRON_CLASS} />
          </Link>
        ) : null}
        <Link href="/settings" onClick={onNavigate} className={rowClass}>
          <span className={USER_ACTION_TILE_CLASS}>
            <Settings className="size-4" />
          </span>
          <span className="flex-1">个人设置</span>
          <ChevronRight className={USER_ACTION_CHEVRON_CLASS} />
        </Link>
        <div className={USER_DIVIDER_CLASS} aria-hidden="true" />
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className="group/logout flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium text-destructive transition-colors hover:bg-destructive/10"
        >
          <span className={USER_LOGOUT_TILE_CLASS}>
            <LogOut className="size-4" />
          </span>
          <span className="flex-1 text-left">退出登录</span>
        </button>
      </div>
      <LogoutConfirmDialog open={confirmLogout} onOpenChange={setConfirmLogout} />
    </div>
  );
}

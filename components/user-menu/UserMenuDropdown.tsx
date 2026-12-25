"use client";

import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, Home, LayoutDashboard, LogOut, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUserDisplay } from "@/hooks/useUserDisplay";
import { LogoutConfirmDialog } from "./LogoutConfirmDialog";
import {
  USER_ACTION_CHEVRON_CLASS,
  USER_ACTION_TILE_CLASS,
  USER_DIVIDER_CLASS,
  USER_LOGOUT_TILE_CLASS,
} from "./menuStyles";
import { UserIdentity } from "./UserIdentity";

const actionItemClass =
  "group/act flex items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium text-foreground transition-colors focus:bg-foreground/[0.06] dark:focus:bg-foreground/[0.09]";

// 用户菜单下拉：前台顶栏、前台侧栏、后台侧栏共用。
// context=front 显示「后台管理」（仅管理员），context=console 显示「返回前台」。
export function UserMenuDropdown({
  context,
  side,
  align = "end",
  children,
}: {
  context: "front" | "console";
  side?: ComponentProps<typeof DropdownMenuContent>["side"];
  align?: ComponentProps<typeof DropdownMenuContent>["align"];
  /** 触发器（单个可接收 ref 的元素） */
  children: ReactNode;
}) {
  const { user } = useUserDisplay();
  const [confirmLogout, setConfirmLogout] = useState(false);
  // 防误触：Radix 菜单 pointerdown 即开，且 MenuItem 会把「没有对应 pointerdown 的 pointerup」
  // 合成 click。开菜单那次点击的抬起若落在菜单项上（如贴边的退出登录）会被误触发，
  // 这里拦掉内容内未先按下的第一次抬起；正常点击不受影响。
  const downInsideRef = useRef(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          asChild
          onPointerDownCapture={() => {
            downInsideRef.current = false;
          }}
        >
          {children}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={side}
          sideOffset={10}
          align={align}
          data-slot="user-menu-panel"
          className="w-[340px] max-w-[calc(100vw-1rem)] rounded-[calc(var(--radius)*2)] border-border/70 bg-surface/92 p-1.5 shadow-2xl backdrop-blur-xl"
          onPointerDownCapture={() => {
            downInsideRef.current = true;
          }}
          onPointerUpCapture={(e) => {
            if (!downInsideRef.current) e.stopPropagation();
          }}
        >
          <UserIdentity />
          <div className="mt-1.5 flex flex-col gap-0.5 p-0.5">
            {context === "console" ? (
              <DropdownMenuItem asChild className={actionItemClass}>
                <Link href="/">
                  <span className={USER_ACTION_TILE_CLASS}>
                    <Home className="size-4" />
                  </span>
                  <span className="flex-1">返回前台</span>
                  <ChevronRight className={USER_ACTION_CHEVRON_CLASS} />
                </Link>
              </DropdownMenuItem>
            ) : user?.admin ? (
              <DropdownMenuItem asChild className={actionItemClass}>
                <Link href="/console">
                  <span className={USER_ACTION_TILE_CLASS}>
                    <LayoutDashboard className="size-4" />
                  </span>
                  <span className="flex-1">后台管理</span>
                  <ChevronRight className={USER_ACTION_CHEVRON_CLASS} />
                </Link>
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem asChild className={actionItemClass}>
              <Link href="/settings">
                <span className={USER_ACTION_TILE_CLASS}>
                  <Settings className="size-4" />
                </span>
                <span className="flex-1">个人设置</span>
                <ChevronRight className={USER_ACTION_CHEVRON_CLASS} />
              </Link>
            </DropdownMenuItem>
            <div className={USER_DIVIDER_CLASS} aria-hidden="true" />
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault(); // 保持下拉打开，避免 AlertDialog 焦点冲突
                setConfirmLogout(true);
              }}
              className="group/logout flex items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium text-destructive transition-colors focus:bg-destructive/10 focus:text-destructive"
            >
              <span className={USER_LOGOUT_TILE_CLASS}>
                <LogOut className="size-4 text-destructive" />
              </span>
              <span className="flex-1">退出登录</span>
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <LogoutConfirmDialog open={confirmLogout} onOpenChange={setConfirmLogout} />
    </>
  );
}

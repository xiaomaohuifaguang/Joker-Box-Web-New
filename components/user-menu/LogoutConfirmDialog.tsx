"use client";

import { LogOut } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

// 退出登录二次确认（方案 A · 曜石精工）：所有用户菜单入口共用。
// 样式直接落在 AlertDialogContent 上，保留主题专属发牌动画与烫金顶边，避免双层框。
export function LogoutConfirmDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { logout } = useAuth();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className={cn(
          OBSIDIAN_INK_VARS,
          "gap-0 overflow-hidden rounded-2xl p-0 data-[size=default]:sm:max-w-[420px]",
        )}
      >
        <div
          className="flex items-center gap-3.5 border-b border-(--ink-line) bg-(--ink) px-5 py-4 text-left text-(--ink-fg)"
          style={{
            backgroundImage:
              "radial-gradient(120% 95% at 8% 0%, color-mix(in oklab, var(--brand) 16%, transparent), transparent 62%)",
          }}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/15 text-red-300">
            <LogOut className="size-4.5" />
          </span>
          <AlertDialogHeader className="block space-y-0.5 text-left">
            <AlertDialogTitle className="text-base font-semibold text-(--ink-fg)">
              确认退出登录？
            </AlertDialogTitle>
            <p className="text-xs text-(--ink-muted)">退出当前账号会话</p>
          </AlertDialogHeader>
        </div>

        <div className="bg-surface px-5 py-4">
          <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
            退出后将清除本机登录凭证，需要重新登录才能继续使用受限功能。
          </AlertDialogDescription>
        </div>

        <AlertDialogFooter className="border-t border-border/60 bg-background/65 px-5 py-3">
          <AlertDialogCancel size="sm">取消</AlertDialogCancel>
          <AlertDialogAction
            size="sm"
            variant="destructive"
            onClick={() => void logout()}
          >
            退出登录
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

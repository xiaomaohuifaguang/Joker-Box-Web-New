"use client";

import type { ReactNode } from "react";
import { Trash2, type LucideIcon } from "lucide-react";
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
import { cn } from "@/lib/utils";

const OBSIDIAN_CONFIRM_SHEEN = {
  backgroundImage:
    "radial-gradient(120% 95% at 8% 0%, color-mix(in oklab, var(--brand) 16%, transparent), transparent 62%)",
};

// 后台统一曜石二次确认弹窗（方案 B · 曜石冠顶台，与 LogoutConfirmDialog 同源）：
// 样式直接落在单层 AlertDialogContent 上，避免双层框。
export function ObsidianConfirmDialog({
  open,
  onOpenChange,
  title,
  subtitle = "此操作不可撤销",
  description,
  confirmLabel = "确认删除",
  cancelLabel = "取消",
  destructive = true,
  busy = false,
  icon: Icon,
  onConfirm,
  extraAction,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  subtitle?: ReactNode;
  description: ReactNode;
  confirmLabel?: ReactNode;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  icon?: LucideIcon;
  onConfirm: () => void | Promise<void>;
  /** 可选附加操作钮（如角色管理的「强制删除」） */
  extraAction?: ReactNode;
}) {
  const ResolvedIcon = Icon ?? Trash2;
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && busy) return;
        onOpenChange(next);
      }}
    >
      <AlertDialogContent
        className={cn(
          OBSIDIAN_INK_VARS,
          "gap-0 overflow-hidden rounded-2xl p-0 data-[size=default]:sm:max-w-[420px]",
        )}
      >
        <div
          className="flex items-center gap-3.5 border-b border-(--ink-line) bg-(--ink) px-5 py-4 text-left text-(--ink-fg)"
          style={OBSIDIAN_CONFIRM_SHEEN}
        >
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl border",
              destructive
                ? "border-destructive/30 bg-destructive/15 text-red-300"
                : "border-white/15 bg-white/10 text-(--ink-brand)",
            )}
          >
            <ResolvedIcon className="size-4.5" />
          </span>
          <AlertDialogHeader className="block space-y-0.5 text-left">
            <AlertDialogTitle className="text-base font-semibold text-(--ink-fg)">
              {title}
            </AlertDialogTitle>
            {subtitle && (
              <p className="text-xs text-(--ink-muted)">{subtitle}</p>
            )}
          </AlertDialogHeader>
        </div>

        <div className="bg-surface px-5 py-4">
          <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </AlertDialogDescription>
        </div>

        <AlertDialogFooter className="border-t border-border/65 bg-background/60 px-5 py-3">
          <AlertDialogCancel size="sm" disabled={busy}>
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            size="sm"
            variant={destructive ? "destructive" : "default"}
            disabled={busy}
            onClick={(e) => {
              e.preventDefault();
              void onConfirm();
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
          {extraAction}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

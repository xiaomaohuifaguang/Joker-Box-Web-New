"use client";

import type { ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import { JokerBoxMark } from "@/components/JokerBoxMark";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { cn } from "@/lib/utils";

const OBSIDIAN_DIALOG_SHEEN = {
  backgroundImage:
    "radial-gradient(120% 95% at 8% 0%, color-mix(in oklab, var(--brand) 16%, transparent), transparent 62%)",
};

// 后台统一曜石弹窗外壳（方案 B · 曜石冠顶台）：
// 直接样式化单层 DialogContent，保留 joker/midnight 主题专属动效与烫金/星云边晕，避免双层边框；
// 主体强制实底 bg-surface，防止暗色径向渐变透染表单区。
export function ObsidianDialogContent({
  title,
  description,
  icon: Icon,
  iconSlot,
  footer,
  children,
  className,
  bodyClassName,
  showCloseButton = true,
}: {
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  /** 完全自定义左侧徽章图标（优先于 icon 与默认 JokerBoxMark） */
  iconSlot?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  showCloseButton?: boolean;
}) {
  return (
    <DialogContent
      showCloseButton={false}
      className={cn(
        OBSIDIAN_INK_VARS,
        "flex flex-col gap-0 overflow-visible rounded-2xl border-border/80 bg-surface p-0 shadow-2xl sm:max-w-lg",
        className,
      )}
    >
      <div
        className="flex shrink-0 items-center gap-3.5 rounded-t-[calc(1rem-1px)] border-b border-(--ink-line) bg-(--ink) px-5 py-4 text-left text-(--ink-fg)"
        style={OBSIDIAN_DIALOG_SHEEN}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/8 text-(--ink-brand)">
          {iconSlot ?? (Icon ? <Icon className="size-4.5" /> : <JokerBoxMark className="size-5.5" />)}
        </span>
        <DialogHeader className="block min-w-0 flex-1 space-y-0.5 text-left">
          <DialogTitle className="truncate text-base font-semibold text-(--ink-fg)">
            {title}
          </DialogTitle>
          {description ? (
            <DialogDescription className="truncate text-xs text-(--ink-muted)">
              {description}
            </DialogDescription>
          ) : (
            <DialogDescription className="sr-only">{title}</DialogDescription>
          )}
        </DialogHeader>
        {showCloseButton && (
          <DialogClose
            aria-label="关闭"
            className="shrink-0 rounded-lg p-1.5 text-(--ink-muted) transition-colors hover:bg-white/10 hover:text-(--ink-fg) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand)/55"
          >
            <X className="size-4" />
          </DialogClose>
        )}
      </div>

      <div
        className={cn(
          "min-h-0 flex-1 bg-surface px-5 py-4",
          !footer && "rounded-b-[calc(1rem-1px)]",
          bodyClassName,
        )}
      >
        {children}
      </div>

      {footer && (
        <DialogFooter className="shrink-0 rounded-b-[calc(1rem-1px)] border-t border-border/65 bg-background/60 px-5 py-3">
          {footer}
        </DialogFooter>
      )}
    </DialogContent>
  );
}

"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { JokerBoxMark } from "@/components/JokerBoxMark";
import { MenuIcon } from "@/components/menuIcons";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { useActiveMenu } from "@/hooks/useActiveMenu";
import { cn } from "@/lib/utils";
import { PERMISSION_SCOPE } from "@/types";

/** 曜石冠顶条上的次要描边按钮样式，供各后台页右侧操作按钮复用。 */
export const CREST_OUTLINE_BTN_CLASS =
  "border-white/16 bg-white/8 text-(--ink-fg) hover:bg-white/14 hover:text-(--ink-fg) focus-visible:ring-(color:--ink-brand)/55";

const OBSIDIAN_HEADER_SHEEN = {
  backgroundImage:
    "radial-gradient(120% 95% at 8% 0%, color-mix(in oklab, var(--brand) 18%, transparent), transparent 62%)",
};

// 后台曜石冠顶页头（方案 B · 曜石冠顶台）：
// - 列表/工具页传 defaultTitle / defaultSubtitle：自动跟随当前命中的后台菜单名、图标与描述，未命中或未填时兜底默认值。
// - 二级详情页或动态运行态传 title / subtitle：显式锁定业务对象名/动态摘要，不被菜单配置覆盖。
export function ConsolePageHeader({
  title,
  defaultTitle,
  subtitle,
  defaultSubtitle,
  icon: Icon,
  leading,
  actions,
  className,
}: {
  /** 显式锁定标题（详情子视图传它，优先级最高） */
  title?: string;
  /** 默认标题（列表/工具页传它；命中菜单时优先显示 menu.name） */
  defaultTitle?: string;
  /** 显式锁定副标题（详情子视图或动态运行态传它，优先级最高，不被 menu.description 覆盖） */
  subtitle?: ReactNode;
  /** 默认副标题（列表/工具页传它；非锁定标题且命中菜单配了 description 时整条替换为 menu.description） */
  defaultSubtitle?: ReactNode;
  /** 页面默认图标（未命中菜单或菜单未配图标时使用） */
  icon?: LucideIcon;
  /** 可选前置控件（如详情页返回按钮） */
  leading?: ReactNode;
  /** 右侧操作区 */
  actions?: ReactNode;
  className?: string;
}) {
  const activeMenu = useActiveMenu(PERMISSION_SCOPE.ADMIN);
  const menuName = activeMenu?.name?.trim() || undefined;
  const menuDesc = activeMenu?.description?.trim() || undefined;
  const resolvedTitle = title ?? menuName ?? defaultTitle ?? "";
  const resolvedSubtitle =
    subtitle ?? (!title ? menuDesc : undefined) ?? defaultSubtitle;
  const useMenuIcon = !title && !!activeMenu?.icon;

  return (
    <div
      className={cn(
        OBSIDIAN_INK_VARS,
        "flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--ink-line) bg-(--ink) px-5 py-3.5 text-(--ink-fg) shadow-md",
        className,
      )}
      style={OBSIDIAN_HEADER_SHEEN}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        {leading}
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/8 text-(--ink-brand)">
          {useMenuIcon ? (
            <MenuIcon name={activeMenu.icon ?? undefined} className="size-4.5" />
          ) : Icon ? (
            <Icon className="size-4.5" />
          ) : (
            <JokerBoxMark className="size-5.5" />
          )}
        </span>
        <div className="min-w-0">
          <h1 className="truncate font-brand text-lg font-semibold tracking-tight text-(--ink-fg)">
            {resolvedTitle}
          </h1>
          {resolvedSubtitle && (
            <p className="mt-0.5 truncate text-xs text-(--ink-muted)">
              {resolvedSubtitle}
            </p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

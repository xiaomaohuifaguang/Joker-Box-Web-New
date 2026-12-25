// 用户菜单动作行共享样式（桌面 UserMenuDropdown 与移动 UserMobilePanel 共用）。

export const USER_ACTION_TILE_CLASS =
  "flex size-8 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.75)] border bg-background text-muted-foreground shadow-2xs transition-colors group-hover/act:border-foreground/15 group-hover/act:text-foreground group-focus/act:text-foreground";

export const USER_ACTION_CHEVRON_CLASS =
  "ml-auto size-3.5 text-muted-foreground/50 transition-transform duration-150 group-hover/act:translate-x-0.5 group-hover/act:text-muted-foreground";

export const USER_LOGOUT_TILE_CLASS =
  "flex size-8 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.75)] border border-destructive/20 bg-destructive/8 text-destructive transition-colors group-hover/logout:bg-destructive/14";

export const USER_DIVIDER_CLASS = "my-1 h-px bg-border/60";

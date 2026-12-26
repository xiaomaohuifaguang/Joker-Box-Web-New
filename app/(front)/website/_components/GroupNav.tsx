"use client";

import { cn } from "@/lib/utils";

export const ALL_WEBSITE_GROUPS = "__all__";

export interface GroupNavItem {
  groupName: string;
  count: number;
}

interface GroupNavProps {
  groups: GroupNavItem[];
  totalCount: number;
  selected: string;
  onSelect: (groupName: string) => void;
}

// 居中分组筛选胶囊行：全部 + 各分组及其当前匹配数量。
export function GroupNav({
  groups,
  totalCount,
  selected,
  onSelect,
}: GroupNavProps) {
  const pillBase =
    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs outline-none transition-colors duration-200 ease-in-out focus-visible:ring-2 focus-visible:ring-ring";
  const pillActive = "bg-brand font-medium text-background shadow-2xs";
  const pillInactive =
    "border border-border/65 bg-surface/80 text-muted-foreground hover:border-border hover:text-foreground";

  return (
    <nav
      aria-label="网站分组筛选"
      className="mt-5 flex max-w-full flex-wrap justify-center gap-2"
    >
      <button
        type="button"
        aria-pressed={selected === ALL_WEBSITE_GROUPS}
        onClick={() => onSelect(ALL_WEBSITE_GROUPS)}
        className={cn(
          pillBase,
          selected === ALL_WEBSITE_GROUPS ? pillActive : pillInactive,
        )}
      >
        <span>全部</span>
        <span className="text-[11px] tabular-nums opacity-80">
          {totalCount}
        </span>
      </button>
      {groups.map((g) => {
        const isActive = selected === g.groupName;
        return (
          <button
            key={g.groupName}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(g.groupName)}
            className={cn(
              pillBase,
              isActive ? pillActive : pillInactive,
              !isActive && g.count === 0 && "opacity-50",
            )}
          >
            <span className="max-w-36 truncate">{g.groupName}</span>
            <span className="text-[11px] tabular-nums opacity-80">
              {g.count}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

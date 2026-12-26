"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

// 设置导航项（模块级常量，避免 react-hooks/static-components）。
// 加设置页 = 这里加一项 + 建对应子路由。
const SETTINGS_NAV = [
  {
    href: "/settings/profile",
    label: "个人资料",
    icon: UserRound,
  },
  {
    href: "/settings/security",
    label: "账号安全",
    icon: ShieldCheck,
  },
] as const;

// 方案 A 居中胶囊分段导航：窄屏支持横向滚动，选中项呈现柔和白卡质感。
export function SettingsNav() {
  const pathname = usePathname();
  return (
    <div className="flex justify-center overflow-x-auto py-0.5">
      <nav
        aria-label="个人设置导航"
        className="inline-flex shrink-0 rounded-full border border-border/75 bg-surface p-1 shadow-2xs"
      >
        {SETTINGS_NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                active
                  ? "bg-background text-foreground shadow-2xs ring-1 ring-border/60"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

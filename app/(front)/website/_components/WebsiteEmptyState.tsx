import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface WebsiteEmptyStateProps {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
}

// 空状态：无数据 / 搜索无结果共用。
export function WebsiteEmptyState({
  icon: Icon,
  title,
  children,
}: WebsiteEmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-20 text-center">
      <span className="flex size-10 items-center justify-center rounded-md bg-brand/12 text-foreground">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="text-sm text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

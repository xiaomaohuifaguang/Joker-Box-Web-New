import type { ReactNode } from "react";

// 图表卡片外壳（方案 B · 曜石冠顶台）：温润 surface 面板 + 清晰顶带，保证图表高对比易读。
export function ChartCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/75 bg-surface shadow-xs">
      <div className="flex flex-wrap items-center gap-2 border-b border-border/60 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {subtitle && (
          <span className="text-xs text-muted-foreground">{subtitle}</span>
        )}
        {action && <div className="ml-auto">{action}</div>}
      </div>
      <div className="h-72 p-4">{children}</div>
    </div>
  );
}

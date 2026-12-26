import type { LucideIcon } from "lucide-react";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// KPI 曜石英雄卡（方案 B · 曜石冠顶台）：墨色金属底 + 主题微光 + 大号品牌衬线数字。
export function StatCard({
  icon: Icon,
  label,
  value,
  loading,
  error,
  onRetry,
  accent = "brand",
}: {
  icon: LucideIcon;
  label: string;
  value: number | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  accent?: "brand" | "brand-2";
}) {
  const isPrimary = accent === "brand";
  return (
    <div
      className={cn(
        OBSIDIAN_INK_VARS,
        "flex items-center justify-between gap-4 rounded-2xl border border-(--ink-line) bg-(--ink) px-6 py-5 text-(--ink-fg) shadow-md",
      )}
      style={{
        backgroundImage: isPrimary
          ? "radial-gradient(120% 95% at 8% 0%, color-mix(in oklab, var(--brand) 18%, transparent), transparent 62%)"
          : "radial-gradient(120% 95% at 88% 0%, color-mix(in oklab, var(--brand-2) 22%, transparent), transparent 62%)",
      }}
    >
      <div className="min-w-0">
        <div className="text-xs text-(--ink-muted)">{label}</div>
        <div
          className={cn(
            "mt-1.5 font-brand text-4xl font-semibold leading-none tabular-nums",
            isPrimary ? "text-(--ink-brand)" : "text-(--ink-fg)",
          )}
        >
          {loading ? (
            <Skeleton className="h-9 w-28 bg-white/12" />
          ) : error ? (
            <button
              type="button"
              onClick={onRetry}
              className="font-sans text-sm font-normal text-(--ink-fg)/80 underline decoration-dotted underline-offset-4 hover:text-(--ink-fg)"
            >
              {error}，点击重试
            </button>
          ) : (
            (value ?? 0).toLocaleString()
          )}
        </div>
      </div>
      <div
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/8",
          isPrimary ? "text-(--ink-brand)" : "text-(--ink-fg)",
        )}
      >
        <Icon className="size-5.5" />
      </div>
    </div>
  );
}

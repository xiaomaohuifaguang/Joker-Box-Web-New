import type { ReactNode } from "react";
import { JokerBoxMark } from "@/components/JokerBoxMark";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { cn } from "@/lib/utils";

export type StatusPlaqueTone = "warning" | "error" | "brand" | "info";

const TONE_DOT_CLASS: Record<StatusPlaqueTone, string> = {
  warning: "bg-warning",
  error: "bg-error",
  brand: "bg-brand",
  info: "bg-info",
};

// 系统状态铭牌（曜石铭牌 / Obsidian Plaque）：
// 统一承载 404 / 403 / 运行时异常 / 敬请期待占位页，与曜石凭卡、指挥台、调色台同源墨色金属材质。
// Server Component（不含 "use client"）。
export function StatusPlaque({
  code,
  badge,
  tone = "warning",
  title,
  description,
  meta,
  actions,
  className,
}: {
  code: string;
  badge: string;
  tone?: StatusPlaqueTone;
  title: string;
  description: ReactNode;
  meta?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[60vh] flex-1 items-center justify-center px-6 py-16",
        className,
      )}
    >
      <div
        className={cn(
          OBSIDIAN_INK_VARS,
          "w-full max-w-[420px] overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-xl dark:border-white/10 dark:shadow-[0_18px_40px_-14px_rgb(0_0_0/0.65)]",
        )}
      >
        {/* 曜石雕版头部 */}
        <div
          className="flex items-start justify-between gap-4 border-b border-(--ink-line) bg-(--ink) px-5 py-4 text-(--ink-fg)"
          style={{
            backgroundImage:
              "radial-gradient(120% 95% at 8% 0%, color-mix(in oklab, var(--brand) 18%, transparent), transparent 62%)",
          }}
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-2 py-0.5 text-[10px] font-medium text-(--ink-fg)/90">
              <span
                aria-hidden="true"
                className={cn("size-1.5 rounded-full", TONE_DOT_CLASS[tone])}
              />
              <span>{badge}</span>
            </div>
            <div className="font-brand text-4xl font-semibold leading-none tracking-tight tabular-nums text-(--ink-fg)">
              {code}
            </div>
          </div>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/6">
            <JokerBoxMark className="size-6" />
          </span>
        </div>

        {/* 温润操作面 */}
        <div className="space-y-3 px-5 py-4 text-left">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            <div className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {description}
            </div>
          </div>

          {meta && (
            <code className="block truncate rounded-lg border border-border/70 bg-background/80 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
              {meta}
            </code>
          )}

          {actions && <div className="flex flex-wrap gap-2 pt-1">{actions}</div>}
        </div>
      </div>
    </div>
  );
}

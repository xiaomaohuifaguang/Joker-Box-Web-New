"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatCountdown, formatRunGap } from "./cronUtils";

const COUNT_OPTIONS = [5, 10, 20] as const;

interface CronTimelineProps {
  nextRuns: Date[];
  nowMs: number | null;
  error: string | null;
  runCount: number;
  timeZone: string | null;
  onChangeRunCount: (count: number) => void;
}

// 方案 B · 浮岛工作坊：竖向时间轴连线，首条突出抬升并带实时倒计时。
export function CronTimeline({
  nextRuns,
  nowMs,
  error,
  runCount,
  timeZone,
  onChangeRunCount,
}: CronTimelineProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  async function copyRun(d: Date, index: number) {
    const text = format(d, "yyyy-MM-dd HH:mm:ss");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(index);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(
        () => setCopiedIdx((prev) => (prev === index ? null : prev)),
        1400,
      );
      toast.success(`已复制 ${text}`);
    } catch {
      toast.error("复制失败，请手动复制");
    }
  }

  return (
    <section
      style={{ "--fx-delay": "80ms" } as CSSProperties}
      className="fx-enter rounded-2xl border border-border/65 bg-surface p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-sm font-medium text-foreground">未来触发时间轴</h2>
          {timeZone && (
            <span className="font-mono text-[11px] text-muted-foreground">{timeZone}</span>
          )}
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="预览触发次数">
          {COUNT_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={runCount === n}
              onClick={() => onChangeRunCount(n)}
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs transition-colors",
                runCount === n
                  ? "bg-brand font-medium text-background"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {n} 次
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-dashed border-border/70 py-12 text-center text-sm text-muted-foreground">
          修正表达式后生成时间轴
        </div>
      ) : nextRuns.length === 0 ? (
        <div className="space-y-2.5">
          <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
          <div className="h-10 animate-pulse rounded-xl bg-muted/45" />
          <div className="h-10 animate-pulse rounded-xl bg-muted/35" />
        </div>
      ) : (
        <ol
          className={cn(
            "relative space-y-2",
            runCount > 10 && "max-h-[440px] overflow-y-auto pr-1",
          )}
        >
          {/* 竖向时间连线 */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-7 bottom-4 left-[15px] w-px bg-border/80"
          />
          {nextRuns.map((d, i) => {
            const isFirst = i === 0;
            const gap = i > 0 ? formatRunGap(nextRuns[i - 1], d) : null;
            return (
              <li
                key={d.getTime()}
                className={cn(
                  "group relative flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 pl-9 transition-colors",
                  isFirst
                    ? "border border-brand/30 bg-brand/10 shadow-2xs"
                    : "hover:bg-background/80",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-1/2 left-[11px] -translate-y-1/2 rounded-full",
                    isFirst
                      ? "size-2.5 bg-brand ring-4 ring-brand/18"
                      : "size-2 border border-border bg-surface",
                  )}
                />
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <span className="font-mono text-sm font-medium text-foreground tabular-nums">
                    {format(d, "yyyy-MM-dd HH:mm:ss")}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {format(d, "EEEE", { locale: zhCN })}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {isFirst && nowMs !== null ? (
                    <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground ring-1 ring-border/65 tabular-nums">
                      {formatCountdown(d.getTime(), nowMs)}
                    </span>
                  ) : gap ? (
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {gap}
                    </span>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => copyRun(d, i)}
                    aria-label={`复制第 ${i + 1} 次触发时间`}
                    className="flex size-7 items-center justify-center rounded-full text-muted-foreground opacity-50 transition-all hover:bg-accent hover:text-foreground group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                  >
                    {copiedIdx === i ? (
                      <Check className="size-3.5 text-success" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

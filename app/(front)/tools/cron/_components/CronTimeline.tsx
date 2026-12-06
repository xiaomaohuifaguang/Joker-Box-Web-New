"use client";

import { useState, type CSSProperties } from "react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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

export function CronTimeline({
  nextRuns,
  nowMs,
  error,
  runCount,
  timeZone,
  onChangeRunCount,
}: CronTimelineProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  async function copyRun(d: Date, index: number) {
    const text = format(d, "yyyy-MM-dd HH:mm:ss");
    await navigator.clipboard.writeText(text);
    setCopiedIdx(index);
    setTimeout(() => setCopiedIdx((prev) => (prev === index ? null : prev)), 1400);
    toast.success(`已复制 ${text}`);
  }

  return (
    <section
      style={{ "--fx-delay": "80ms" } as CSSProperties}
      className="fx-enter overflow-hidden rounded-lg border bg-surface"
    >
      {/* 顶栏 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-sm font-medium text-foreground">未来触发时间</h2>
          {timeZone && (
            <span className="font-mono text-xs text-muted-foreground">{timeZone}</span>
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
                "fx-chip rounded-md px-2 py-0.5 text-xs",
                runCount === n
                  ? "bg-brand/14 font-medium text-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {n} 次
            </button>
          ))}
        </div>
      </div>

      {/* 列表区 */}
      {error ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">
          修正表达式后显示未来触发时间
        </div>
      ) : nextRuns.length === 0 ? (
        <div className="space-y-2 p-5">
          <div className="h-9 animate-pulse rounded bg-muted/60" />
          <div className="h-9 animate-pulse rounded bg-muted/45" />
          <div className="h-9 animate-pulse rounded bg-muted/35" />
        </div>
      ) : (
        <ol
          className={cn(
            "divide-y",
            runCount > 10 && "max-h-[460px] overflow-y-auto",
          )}
        >
          {nextRuns.map((d, i) => {
            const isFirst = i === 0;
            const gap = i > 0 ? formatRunGap(nextRuns[i - 1], d) : null;
            return (
              <li
                key={d.getTime()}
                className={cn(
                  "group flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 transition-colors hover:bg-accent/50",
                  isFirst && "bg-brand/[0.04]",
                )}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span className="flex w-6 items-center justify-center font-mono text-xs text-muted-foreground">
                    {isFirst ? (
                      <span
                        className="fx-pulse inline-block size-2 rounded-full bg-brand"
                        title="下一次触发"
                      />
                    ) : (
                      String(i + 1).padStart(2, "0")
                    )}
                  </span>

                  <span className="font-mono text-sm text-foreground">
                    {format(d, "yyyy-MM-dd")}{" "}
                    <span className={cn(isFirst ? "font-semibold text-brand" : "font-medium")}>
                      {format(d, "HH:mm:ss")}
                    </span>
                  </span>

                  <span className="text-xs text-muted-foreground">
                    {format(d, "EEEE", { locale: zhCN })}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {isFirst && nowMs !== null ? (
                    <span className="font-mono text-xs font-medium text-foreground">
                      {formatCountdown(d.getTime(), nowMs)}
                    </span>
                  ) : gap ? (
                    <span className="font-mono text-xs text-muted-foreground">{gap}</span>
                  ) : null}

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => copyRun(d, i)}
                    aria-label={`复制第 ${i + 1} 次触发时间`}
                    className="text-muted-foreground opacity-50 transition-opacity hover:text-foreground group-hover:opacity-100"
                  >
                    {copiedIdx === i ? (
                      <Check className="size-3.5 text-brand" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

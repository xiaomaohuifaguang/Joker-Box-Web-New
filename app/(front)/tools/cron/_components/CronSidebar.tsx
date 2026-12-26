"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { CRON_FIELDS, PRESET_GROUPS, SYNTAX_ITEMS } from "./cronUtils";

interface CronSidebarProps {
  cron: string;
  activeField: number;
  onApplyPreset: (fields: string[]) => void;
  onApplySyntax: (fieldIndex: number, example: string) => void;
}

/** 按当前选中的段位生成合法示例，避免点击语法速查产生越界报错。 */
function exampleForField(symbol: string, fieldIndex: number): string {
  if (symbol === "*") return "*";
  if (symbol === ",") {
    const map = ["0,30", "9,18", "1,15", "1,7", "1,3,5"];
    return map[fieldIndex] ?? "1,2";
  }
  if (symbol === "-") {
    const map = ["0-30", "9-18", "1-15", "1-6", "1-5"];
    return map[fieldIndex] ?? "1-5";
  }
  if (symbol === "/") {
    const map = ["*/5", "*/2", "*/2", "*/3", "*/2"];
    return map[fieldIndex] ?? "*/2";
  }
  return "*";
}

// 方案 B · 浮岛工作坊：分组预设胶囊浮岛 + 2×2 语法符号速查浮岛。
export function CronSidebar({
  cron,
  activeField,
  onApplyPreset,
  onApplySyntax,
}: CronSidebarProps) {
  const activeMeta = CRON_FIELDS[activeField];

  return (
    <aside className="flex flex-col gap-4">
      <section
        style={{ "--fx-delay": "100ms" } as CSSProperties}
        className="fx-enter rounded-2xl border border-border/65 bg-surface p-5 shadow-sm"
      >
        <h2 className="mb-3 text-sm font-medium text-foreground">常用预设</h2>
        <div className="space-y-3.5">
          {PRESET_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <div className="text-[11px] text-muted-foreground">{group.title}</div>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((preset) => {
                  const expr = preset.fields.join(" ");
                  const active = expr === cron;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      title={expr}
                      aria-pressed={active}
                      onClick={() => onApplyPreset(preset.fields)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors",
                        active
                          ? "border-brand bg-brand font-medium text-background"
                          : "border-border/65 bg-background/65 text-foreground/85 hover:border-brand/40 hover:bg-surface",
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        style={{ "--fx-delay": "140ms" } as CSSProperties}
        className="fx-enter rounded-2xl border border-border/60 bg-surface/90 p-4 shadow-xs"
      >
        <div className="mb-2.5 flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-medium text-foreground">语法符号速查</h2>
          <span className="text-[11px] text-muted-foreground">
            点击插入「{activeMeta.label}」
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {SYNTAX_ITEMS.map((item) => {
            const sample = exampleForField(item.symbol, activeField);
            return (
              <button
                key={item.symbol}
                type="button"
                title={item.desc}
                onClick={() => onApplySyntax(activeField, sample)}
                className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/65 px-2.5 py-2 text-left transition-colors hover:border-brand/40 hover:bg-surface"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-brand/14 font-mono text-xs font-semibold text-foreground">
                    {item.symbol}
                  </span>
                  <span className="truncate text-xs text-foreground">{item.name}</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {sample}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 text-[11px] text-muted-foreground">
          周字段中 0 和 7 均代表周日，1–6 对应周一至周六。
        </p>
      </section>
    </aside>
  );
}

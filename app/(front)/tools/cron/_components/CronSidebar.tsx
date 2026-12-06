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

export function CronSidebar({
  cron,
  activeField,
  onApplyPreset,
  onApplySyntax,
}: CronSidebarProps) {
  const activeMeta = CRON_FIELDS[activeField];

  return (
    <aside className="flex flex-col gap-5">
      {/* 常用预设：安静列表式 */}
      <section
        style={{ "--fx-delay": "100ms" } as CSSProperties}
        className="fx-enter overflow-hidden rounded-lg border bg-surface"
      >
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-medium text-foreground">常用预设</h2>
        </div>

        <div className="divide-y">
          {PRESET_GROUPS.map((group) => (
            <div key={group.title} className="p-3">
              <div className="mb-1.5 px-2 text-xs text-muted-foreground">{group.title}</div>
              <div className="flex flex-col gap-0.5">
                {group.items.map((preset) => {
                  const expr = preset.fields.join(" ");
                  const active = expr === cron;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onApplyPreset(preset.fields)}
                      className={cn(
                        "fx-chip flex w-full items-center justify-between gap-2 rounded-md border border-transparent px-2.5 py-1.5 text-left text-xs",
                        active
                          ? "border-brand/40 bg-brand/12 font-medium text-foreground"
                          : "text-foreground/85 hover:bg-accent hover:text-foreground",
                      )}
                    >
                      <span className="truncate">{preset.label}</span>
                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                        {expr}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 语法速查：紧凑 4 行表 */}
      <section
        style={{ "--fx-delay": "140ms" } as CSSProperties}
        className="fx-enter overflow-hidden rounded-lg border bg-surface"
      >
        <div className="flex items-baseline justify-between gap-2 border-b px-4 py-3">
          <h2 className="text-sm font-medium text-foreground">语法速查</h2>
          <span className="text-xs text-muted-foreground">点示例填入「{activeMeta.label}」</span>
        </div>

        <div className="divide-y">
          {SYNTAX_ITEMS.map((item) => {
            const sample = exampleForField(item.symbol, activeField);
            return (
              <button
                key={item.symbol}
                type="button"
                onClick={() => onApplySyntax(activeField, sample)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-4 shrink-0 text-center font-mono text-sm font-semibold text-brand">
                    {item.symbol}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-foreground">{item.name}</div>
                    <div className="truncate text-[11px] text-muted-foreground">{item.desc}</div>
                  </div>
                </div>
                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {sample}
                </span>
              </button>
            );
          })}
        </div>

        <div className="border-t px-4 py-2.5 text-[11px] text-muted-foreground">
          周字段中 0 和 7 均代表周日，1–6 对应周一至周六。
        </div>
      </section>
    </aside>
  );
}

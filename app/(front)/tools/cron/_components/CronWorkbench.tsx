"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  CRON_FIELDS,
  WEEKDAY_OPTIONS,
  describeField,
  parseSelectedWeekdays,
  splitPastedCron,
  toggleWeekday,
} from "./cronUtils";

interface CronWorkbenchProps {
  fields: string[];
  activeField: number;
  description: string | null;
  error: string | null;
  editingRaw: boolean;
  rawDraft: string;
  onRawDraftChange: (value: string) => void;
  onCommitRawEdit: () => void;
  onCancelRawEdit: () => void;
  onSelectField: (index: number) => void;
  onChangeField: (index: number, value: string) => void;
  onReplaceAll: (nextFields: string[]) => void;
}

// 方案 B · 浮岛工作坊：居中五段表达式舞台卡 + 聚焦单段编辑浮岛条。
export function CronWorkbench({
  fields,
  activeField,
  description,
  error,
  editingRaw,
  rawDraft,
  onRawDraftChange,
  onCommitRawEdit,
  onCancelRawEdit,
  onSelectField,
  onChangeField,
  onReplaceAll,
}: CronWorkbenchProps) {
  const slotInputRef = useRef<HTMLInputElement>(null);

  const activeMeta = CRON_FIELDS[activeField];
  const activeValue = fields[activeField] ?? "";
  const selectedWeekdays =
    activeField === 4 ? parseSelectedWeekdays(activeValue) : new Set<string>();

  function focusSlot(i: number) {
    onSelectField(i);
    window.setTimeout(() => slotInputRef.current?.focus(), 0);
  }

  function handleRawKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      onCommitRawEdit();
    } else if (e.key === "Escape") {
      onCancelRawEdit();
    }
  }

  function handleFieldPaste(e: ClipboardEvent<HTMLInputElement>) {
    const parts = splitPastedCron(e.clipboardData.getData("text"));
    if (!parts) return;
    e.preventDefault();
    onReplaceAll(parts);
    toast.success("已自动拆分填入 5 段表达式");
  }

  return (
    <div className="space-y-5">
      {/* ① 居中舞台卡：自然语言读数 + 超大五段胶囊 */}
      <section className="fx-enter rounded-2xl border border-border/65 bg-surface p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          {error ? (
            <div
              key={error}
              className="fx-swap flex items-center gap-2 rounded-full bg-destructive/10 px-4 py-1.5 text-sm text-destructive"
            >
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <h2
              key={description}
              className="fx-swap font-brand text-2xl font-normal tracking-tight text-foreground sm:text-4xl"
            >
              {description}
            </h2>
          )}

          {editingRaw ? (
            <div className="mt-6 flex w-full max-w-lg items-center gap-2">
              <Input
                autoFocus
                value={rawDraft}
                onChange={(e) => onRawDraftChange(e.target.value)}
                onKeyDown={handleRawKeyDown}
                placeholder="例如：*/15 9-18 * * 1-5"
                className="h-12 flex-1 rounded-full bg-background px-5 text-center font-mono text-base"
                spellCheck={false}
                aria-label="编辑完整 Cron 表达式"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="rounded-full"
                onClick={onCancelRawEdit}
              >
                取消
              </Button>
              <button
                type="button"
                onClick={onCommitRawEdit}
                className="inline-flex h-9 items-center rounded-full bg-brand px-4 text-xs font-medium text-background transition-opacity hover:opacity-90"
              >
                应用
              </button>
            </div>
          ) : (
            <div className="mt-7 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-5">
              {CRON_FIELDS.map((field, i) => {
                const isActive = activeField === i;
                const summary = describeField(i, fields[i]);
                return (
                  <button
                    key={field.key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => focusSlot(i)}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-2xl border p-3.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "border-brand/50 bg-brand/12 shadow-sm ring-1 ring-brand/25"
                        : "border-border/65 bg-background/60 hover:border-border hover:bg-background",
                    )}
                  >
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {field.label} · {field.range}
                    </span>
                    <span className="font-mono text-2xl font-semibold text-foreground">
                      {fields[i] || "∅"}
                    </span>
                    <span
                      title={summary}
                      className="max-w-full truncate text-[11px] text-muted-foreground"
                    >
                      {summary}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ② 单段聚焦编辑条（浮岛） */}
      <section className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-surface/95 px-5 py-4 shadow-xs lg:flex-row lg:items-center lg:gap-4">
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="text-xs font-medium text-foreground">
            编辑「{activeMeta.label}」
          </span>
          <Input
            ref={slotInputRef}
            value={activeValue}
            onChange={(e) => onChangeField(activeField, e.target.value)}
            onPaste={handleFieldPaste}
            className="h-9 w-28 rounded-xl bg-background text-center font-mono text-sm font-semibold"
            spellCheck={false}
            aria-label={`${activeMeta.label} (${activeMeta.range})`}
          />
          {activeValue.trim() !== "*" && (
            <button
              type="button"
              onClick={() => onChangeField(activeField, "*")}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              清为 *
            </button>
          )}
        </div>

        <div className="hidden h-5 w-px bg-border/75 lg:block" aria-hidden />

        <div className="flex flex-wrap items-center gap-1.5">
          {activeField === 4 && (
            <div className="mr-1.5 flex items-center gap-1 border-r border-border/70 pr-2.5">
              {WEEKDAY_OPTIONS.map((day) => {
                const checked = selectedWeekdays.has(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-pressed={checked}
                    title={day.full}
                    onClick={() => onChangeField(4, toggleWeekday(activeValue, day.value))}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full text-xs font-medium transition-colors",
                      checked
                        ? "bg-brand text-background"
                        : "bg-background/80 text-muted-foreground ring-1 ring-border/60 hover:text-foreground",
                    )}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
          )}

          {activeMeta.quickOptions.map((opt) => {
            const matched = activeValue.trim() === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={matched}
                onClick={() => onChangeField(activeField, opt.value)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs transition-colors",
                  matched
                    ? "bg-brand font-medium text-background shadow-2xs"
                    : "bg-background/80 text-muted-foreground ring-1 ring-border/60 hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

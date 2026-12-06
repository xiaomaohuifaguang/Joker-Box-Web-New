"use client";

import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { AlertCircle, Check, Copy, Pencil, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  CRON_FIELDS,
  DEFAULT_CRON_FIELDS,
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
  onSelectField: (index: number) => void;
  onChangeField: (index: number, value: string) => void;
  onReplaceAll: (nextFields: string[]) => void;
  onReset: () => void;
}

export function CronWorkbench({
  fields,
  activeField,
  description,
  error,
  onSelectField,
  onChangeField,
  onReplaceAll,
  onReset,
}: CronWorkbenchProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [copied, setCopied] = useState(false);
  const [editingRaw, setEditingRaw] = useState(false);
  const [rawDraft, setRawDraft] = useState("");

  const cron = fields.join(" ");
  const isDefault = fields.every((f, i) => f === DEFAULT_CRON_FIELDS[i]);
  const activeMeta = CRON_FIELDS[activeField];
  const activeValue = fields[activeField] ?? "";
  const selectedWeekdays = activeField === 4 ? parseSelectedWeekdays(activeValue) : new Set<string>();

  async function handleCopy() {
    await navigator.clipboard.writeText(cron);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    toast.success("已复制表达式");
  }

  function startRawEdit() {
    setRawDraft(cron);
    setEditingRaw(true);
  }

  function commitRawEdit() {
    const parts = splitPastedCron(rawDraft);
    if (parts) {
      onReplaceAll(parts);
      setEditingRaw(false);
      return;
    }
    toast.error("请输入空格分隔的 5 段表达式（分 时 日 月 周）");
  }

  function handleRawKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commitRawEdit();
    } else if (e.key === "Escape") {
      setEditingRaw(false);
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
    <section className="fx-enter divide-y rounded-lg border bg-surface">
      {/* ① 解读结果 + 完整表达式操作条 */}
      <div className="flex flex-col gap-4 p-5">
        {error ? (
          <div
            key={error}
            className="fx-swap flex items-start gap-2.5 text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <div>
              <div className="text-sm font-medium">表达式无效</div>
              <div className="mt-0.5 text-xs text-destructive/85">{error}</div>
            </div>
          </div>
        ) : (
          <div>
            <div className="text-xs text-muted-foreground">执行说明</div>
            <div
              key={description}
              className="fx-swap mt-1 font-display text-2xl font-semibold tracking-tight text-foreground"
            >
              {description}
            </div>
          </div>
        )}

        {/* 完整表达式栏：5 段联动点击 / 一键整体编辑 / 复制 */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-2">
          {editingRaw ? (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Input
                autoFocus
                value={rawDraft}
                onChange={(e) => setRawDraft(e.target.value)}
                onKeyDown={handleRawKeyDown}
                placeholder="例如：*/15 9-18 * * 1-5"
                className="h-8 flex-1 font-mono text-sm"
                spellCheck={false}
                aria-label="编辑完整 Cron 表达式"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setEditingRaw(false)}
              >
                取消
              </Button>
              <Button type="button" size="sm" className="h-8 text-xs" onClick={commitRawEdit}>
                应用
              </Button>
            </div>
          ) : (
            <>
              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="表达式分段联动"
              >
                {fields.map((part, i) => {
                  const isActive = activeField === i;
                  return (
                    <button
                      key={CRON_FIELDS[i].key}
                      type="button"
                      onClick={() => {
                        onSelectField(i);
                        inputRefs.current[i]?.focus();
                      }}
                      title={`${CRON_FIELDS[i].label}（${CRON_FIELDS[i].range}）`}
                      className={cn(
                        "fx-chip rounded px-2 py-1 font-mono text-sm font-medium",
                        isActive
                          ? "bg-brand/15 text-foreground"
                          : "text-foreground/80 hover:bg-accent hover:text-foreground",
                      )}
                    >
                      {part || "∅"}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                  onClick={startRawEdit}
                >
                  <Pencil className="size-3.5" />
                  整体输入
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isDefault}
                  className="h-8 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                  onClick={onReset}
                >
                  <RotateCcw className="size-3.5" />
                  重置
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1.5 px-3 text-xs"
                  onClick={handleCopy}
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? "已复制" : "复制"}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ② 5 段输入区 */}
      <div className="p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {CRON_FIELDS.map((field, i) => {
            const isActive = activeField === i;
            const summary = describeField(i, fields[i]);
            return (
              <div
                key={field.key}
                onClick={() => {
                  onSelectField(i);
                  inputRefs.current[i]?.focus();
                }}
                className={cn(
                  "fx-card flex cursor-text flex-col gap-2 rounded-lg border bg-background/60 p-3",
                  isActive && "border-brand bg-background",
                )}
              >
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-xs font-medium text-foreground">{field.label}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">{field.range}</span>
                </div>

                <Input
                  ref={(el) => {
                    inputRefs.current[i] = el;
                  }}
                  value={fields[i]}
                  onFocus={() => onSelectField(i)}
                  onChange={(e) => onChangeField(i, e.target.value)}
                  onPaste={handleFieldPaste}
                  className="h-9 bg-surface text-center font-mono text-base font-semibold"
                  spellCheck={false}
                  aria-label={`${field.label} (${field.range})`}
                />

                <div
                  title={summary}
                  className="truncate text-center text-xs text-muted-foreground"
                >
                  {summary}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ③ 当前段快捷设置（内嵌底栏，按选中段位联动） */}
      <div className="flex flex-col gap-2.5 px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            快捷设置 · <span className="font-medium text-foreground">{activeMeta.label}</span>
            <span className="ml-1 font-mono">({activeMeta.range})</span>
          </span>
          {activeValue.trim() !== "*" && (
            <button
              type="button"
              onClick={() => onChangeField(activeField, "*")}
              className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              重置为 *
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {activeField === 4 && (
            <div className="mr-1.5 flex items-center gap-1 border-r pr-2.5">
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
                      "fx-chip flex size-7 items-center justify-center rounded-md border text-xs font-medium",
                      checked
                        ? "border-brand bg-brand text-primary-foreground"
                        : "bg-background text-muted-foreground hover:text-foreground",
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
                  "fx-chip rounded-md border px-2.5 py-1 text-xs",
                  matched
                    ? "border-brand bg-brand/12 font-medium text-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

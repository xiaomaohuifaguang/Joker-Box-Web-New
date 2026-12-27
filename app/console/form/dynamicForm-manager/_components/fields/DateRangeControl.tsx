"use client";

import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { parseLocalDate, type FieldControlProps } from "./registry";

// 日期范围（DATERANGE）：值 = [start, end] 字符串数组（可为空数组/undefined）。
// date-only 存 yyyy-MM-dd；props.withTime===true 时存 yyyy-MM-dd HH:mm（日历下方加时间 Input）。
// 结束 < 开始 不在此强制，由校验层（validate.ts）处理。

// 单个端点选择器：无边框轻量触发，嵌入连体双端点胶囊内。
function RangeEndpointPicker({
  value,
  onChange,
  placeholder,
  disabled,
  withTime,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  disabled?: boolean;
  withTime: boolean;
}) {
  const date = parseLocalDate(value);
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "h-7 min-w-0 flex-1 truncate rounded px-1.5 text-left font-mono text-xs tabular-nums transition-colors outline-none hover:bg-accent/60 focus-visible:bg-accent/60",
            value ? "text-foreground" : "font-sans text-muted-foreground",
          )}
        >
          {value || placeholder}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(d) => {
            if (!d) return;
            const base = format(d, "yyyy-MM-dd");
            // 保留已输入的时间：Calendar onSelect 给的是当日 0 点 Date，
            // 直接 format(d,"HH:mm") 会把已选时间冲成 00:00。
            const keep = (withTime && value.includes(" ") ? value.split(" ")[1] : "") || "00:00";
            onChange(withTime ? `${base} ${keep}` : base);
            if (!withTime) setOpen(false);
          }}
        />
        {withTime && (
          <div className="border-t p-2">
            <Input
              type="time"
              value={value.includes(" ") ? value.split(" ")[1] : ""}
              onChange={(e) => {
                const base = value ? value.split(" ")[0] : format(new Date(), "yyyy-MM-dd");
                const time = e.target.value || "00:00";
                onChange(`${base} ${time}`);
              }}
              className="bg-background text-foreground dark:[color-scheme:dark]"
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export default function DateRangeControl({ value, onChange, disabled, field }: FieldControlProps) {
  const withTime = field.props?.withTime === true;
  const arr = Array.isArray(value) ? (value as string[]) : [];
  const start = arr[0] ?? "";
  const end = arr[1] ?? "";
  const hasAny = start !== "" || end !== "";

  if (disabled) {
    return (
      <div
        data-df-control="picker"
        className="flex min-h-9 items-center gap-2 border-b border-transparent py-1.5 font-mono text-sm tabular-nums text-foreground"
      >
        <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground" />
        <span className={cn(!hasAny && "font-sans text-muted-foreground")}>
          {hasAny ? `${start || "—"} 至 ${end || "—"}` : "—"}
        </span>
      </div>
    );
  }

  return (
    <div
      data-df-control="picker"
      className="flex min-h-9 w-full items-center gap-1 rounded-md border border-input bg-background px-2.5 text-sm shadow-2xs transition-colors"
    >
      <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground" />
      <RangeEndpointPicker
        value={start}
        onChange={(s) => onChange([s, end])}
        placeholder="开始日期"
        withTime={withTime}
      />
      <span className="shrink-0 text-xs text-muted-foreground">至</span>
      <RangeEndpointPicker
        value={end}
        onChange={(e) => onChange([start, e])}
        placeholder="结束日期"
        withTime={withTime}
      />
      {hasAny && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          aria-label="清空"
          className="shrink-0 rounded-full p-0.5 text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

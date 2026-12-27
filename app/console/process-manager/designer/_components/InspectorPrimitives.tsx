"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Copy, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// 属性检查器单行紧凑元信息头（置于任何 fieldset disabled 之外，只读态也可一键复制 ID/Key）。
export function CompactMetaHeader({
  icon: Icon,
  chipClass = "bg-brand/15 text-brand",
  title,
  idText,
  copyable = true,
  copyValue,
  copyLabel = "ID",
}: {
  icon: LucideIcon;
  chipClass?: string;
  title: string;
  idText?: string;
  copyable?: boolean;
  copyValue?: string;
  copyLabel?: string;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-border/70 bg-muted/25 px-3.5 py-2.5">
      <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-md", chipClass)}>
        <Icon className="size-3.5" />
      </span>
      <span className="shrink-0 text-xs font-semibold text-foreground">{title}</span>
      {idText ? (
        copyable ? (
          <button
            type="button"
            onClick={() =>
              navigator.clipboard
                .writeText(copyValue ?? idText)
                .then(() => toast.success(`已复制${copyLabel}`))
                .catch(() => toast.error("复制失败"))
            }
            title={`点击复制${copyLabel}`}
            className="ml-auto inline-flex min-w-0 max-w-44 items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <span className="truncate">{idText}</span>
            <Copy className="size-3 shrink-0 opacity-70" />
          </button>
        ) : (
          <span
            title={idText}
            className="ml-auto min-w-0 max-w-44 truncate rounded px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
          >
            {idText}
          </span>
        )
      ) : null}
    </div>
  );
}

// 属性检查器可折叠分节（标题独立于禁用区之外，只读态也可自由折展）。
// forceOpenToken 每次变化且非空时自动展开，配合校验定位绝不漏掉已折叠字段。
export function InspectorSection({
  title,
  summary,
  badge,
  defaultOpen = true,
  forceOpenToken,
  children,
}: {
  title: string;
  /** 收起态标题右侧单行摘要 */
  summary?: string;
  /** 展开态与收起态均可见的轻计数徽章 */
  badge?: string;
  defaultOpen?: boolean;
  forceOpenToken?: string | null;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen || Boolean(forceOpenToken));
  const [prevToken, setPrevToken] = useState<string | null | undefined>(forceOpenToken);
  if (prevToken !== forceOpenToken) {
    setPrevToken(forceOpenToken);
    if (forceOpenToken) setOpen(true);
  }

  return (
    <section className="min-w-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/35"
      >
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="text-[11px] font-semibold tracking-wide text-foreground/85">{title}</span>
          {badge && (
            <span className="rounded bg-muted px-1.5 py-0 font-mono text-[10px] font-medium text-muted-foreground">
              {badge}
            </span>
          )}
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          {!open && summary && (
            <span className="truncate text-[11px] text-muted-foreground">{summary}</span>
          )}
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
              open && "rotate-180",
            )}
          />
        </span>
      </button>
      {open && <div className="space-y-3 px-3.5 pb-3.5 pt-0.5">{children}</div>}
    </section>
  );
}

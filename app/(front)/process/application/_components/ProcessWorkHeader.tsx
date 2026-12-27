"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  PROCESS_INSTANCE_STATUS,
  PROCESS_INSTANCE_STATUS_FALLBACK,
} from "@/types";

// 工单头：流程详情/无表单批办卡顶部的「批办单头」。
// 编号（font-mono + № 钢印）+ 任务胶囊 + font-brand 标题，状态做成微倾斜印章徽标（motion-safe；reduced-motion/打印回正）。
// 颜色全走 token，不写死 hex，跟随多维主题预设。
export function ProcessWorkHeader({
  code,
  title,
  subtitle,
  processStatus,
  taskName,
  action,
  className,
}: {
  /** 流程编号（工单号） */
  code?: string;
  /** 工单标题 */
  title?: string;
  /** 副标（流程名 · 版本等，一行） */
  subtitle?: string;
  /** 流程状态（决定状态章 label/variant） */
  processStatus?: string;
  /** 当前任务名称（待办/待认领详情返回；有值时以胶囊展示） */
  taskName?: string;
  /** 头部右侧操作（如「流程预览/追踪」按钮组），渲染在状态章上方或下方 */
  action?: ReactNode;
  className?: string;
}) {
  const st =
    PROCESS_INSTANCE_STATUS[processStatus ?? ""] ??
    PROCESS_INSTANCE_STATUS_FALLBACK;
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground">
            <span className="mr-0.5 text-foreground/70">№</span>
            {code || "—"}
          </p>
          {taskName && (
            <span className="rounded-full bg-brand/12 px-2.5 py-0.5 text-[11px] font-medium text-foreground ring-1 ring-brand/22">
              {taskName}
            </span>
          )}
        </div>
        <h1 className="mt-2 font-brand text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
          {title || "未命名流程"}
        </h1>
        {subtitle && (
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        {/* 状态章：微倾斜像盖上去的章；reduced-motion/打印回正 */}
        <Badge
          variant={st.variant}
          className="px-2.5 py-1 text-xs motion-safe:-rotate-2 motion-safe:shadow-xs motion-safe:print:rotate-0"
        >
          {st.label}
        </Badge>
        {action}
      </div>
    </header>
  );
}

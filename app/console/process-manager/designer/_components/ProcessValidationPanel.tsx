"use client";

import { useState } from "react";
import { AlertCircle, AlertTriangle, ChevronDown, ChevronUp, RefreshCw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { ProcessValidationIssue, ProcessValidationResult } from "@/types";

const SCOPE_LABEL: Record<ProcessValidationIssue["scope"], string> = {
  GLOBAL: "全局",
  NODE: "节点",
  EDGE: "连线",
};

/** 右侧属性面板字段定位高亮样式（点击校验项跳转时突出显示对应配置项）。 */
export function validationFieldHighlight(
  highlightField: string | null | undefined,
  ...keys: string[]
): string | undefined {
  if (!highlightField || !keys.includes(highlightField)) return undefined;
  return "rounded-md ring-2 ring-error/70 ring-offset-2 ring-offset-surface bg-error/5 p-1.5 -m-1.5 transition-all";
}

// 校验问题清单（设计器底部预校验抽屉 + 列表页发布失败弹窗共用，避免两处重复渲染）。
export function ProcessValidationIssuesList({
  errors,
  warnings,
  onSelect,
  targetDisplayOf,
  className,
}: {
  errors: ProcessValidationIssue[];
  warnings: ProcessValidationIssue[];
  /** 传入后条目可点击定位（设计器用）；列表页弹窗只读展示不传 */
  onSelect?: (issue: ProcessValidationIssue) => void;
  /** 自定义目标展示名（设计器可为未命名连线拼「源节点 → 目标节点」） */
  targetDisplayOf?: (issue: ProcessValidationIssue) => string | undefined;
  className?: string;
}) {
  const rows: Array<{ level: "error" | "warning"; issue: ProcessValidationIssue }> = [
    ...errors.map((issue) => ({ level: "error" as const, issue })),
    ...warnings.map((issue) => ({ level: "warning" as const, issue })),
  ];

  if (rows.length === 0) return null;

  return (
    <ul className={cn("flex flex-col divide-y divide-border/70", className)}>
      {rows.map(({ level, issue }, idx) => {
        const isErr = level === "error";
        const targetText =
          targetDisplayOf?.(issue) ??
          issue.targetName ??
          (issue.scope === "GLOBAL" ? undefined : issue.targetId ?? undefined);
        const content = (
          <>
            {isErr ? (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-error" />
            ) : (
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[10px] font-medium leading-none",
                    isErr
                      ? "bg-error/12 text-error"
                      : "bg-warning/15 text-warning",
                  )}
                >
                  {SCOPE_LABEL[issue.scope] ?? issue.scope}
                </span>
                {targetText && (
                  <span className="max-w-44 truncate text-xs font-medium text-foreground">
                    {targetText}
                  </span>
                )}
              </div>
              <p className="mt-0.5 break-words text-xs leading-relaxed text-muted-foreground">
                {issue.message}
              </p>
            </div>
          </>
        );

        return (
          <li key={`${level}-${issue.scope}-${issue.targetId ?? ""}-${issue.field ?? ""}-${idx}`}>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(issue)}
                className="flex w-full items-start gap-2 px-3 py-2 text-left transition-colors hover:bg-accent/70"
              >
                {content}
              </button>
            ) : (
              <div className="flex items-start gap-2 px-3 py-2">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// 设计器画布底部的紧凑校验结果抽屉：展示 errors/warnings 计数、支持折叠/展开、重检、关闭与点击定位。
export function ProcessValidationPanel({
  result,
  validating,
  targetDisplayOf,
  onLocate,
  onRevalidate,
  onClose,
}: {
  result: ProcessValidationResult;
  validating: boolean;
  targetDisplayOf?: (issue: ProcessValidationIssue) => string | undefined;
  onLocate: (issue: ProcessValidationIssue) => void;
  onRevalidate: () => void;
  onClose: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const errCount = result.errors.length;
  const warnCount = result.warnings.length;
  const total = errCount + warnCount;
  if (total === 0) return null;

  return (
    <div className="shrink-0 overflow-hidden rounded-xl border border-border/85 bg-surface/95 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-1.5">
        <span className="text-xs font-medium text-foreground">校验结果</span>
        {errCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-error/12 px-2 py-0.5 text-[11px] font-medium text-error">
            <AlertCircle className="h-3 w-3" />
            {errCount} 项错误
          </span>
        )}
        {warnCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning">
            <AlertTriangle className="h-3 w-3" />
            {warnCount} 项警告
          </span>
        )}
        <span className="hidden text-[11px] text-muted-foreground sm:inline">
          点击条目定位到对应节点/连线
        </span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            disabled={validating}
            onClick={onRevalidate}
            title="重新校验"
            aria-label="重新校验"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", validating && "animate-spin")} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? "展开" : "收起"}
            aria-label={collapsed ? "展开" : "收起"}
          >
            {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onClose}
            title="关闭"
            aria-label="关闭"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {!collapsed && (
        <div className="max-h-44 overflow-y-auto">
          <ProcessValidationIssuesList
            errors={result.errors}
            warnings={result.warnings}
            onSelect={onLocate}
            targetDisplayOf={targetDisplayOf}
          />
        </div>
      )}
    </div>
  );
}

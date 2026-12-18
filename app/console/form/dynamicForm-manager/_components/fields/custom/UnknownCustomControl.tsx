"use client";

import type { CustomFieldControlProps } from "./types";

// 未知 customType 的降级展示：优先展示后端 displaySummary，其次原始值 JSON，始终禁用编辑。
export function UnknownCustomControl({ field, value }: CustomFieldControlProps) {
  const code = field.customType || "未知";
  const summary = field.displaySummary;
  const fallback =
    value !== undefined && value !== null && value !== ""
      ? typeof value === "string"
        ? value
        : JSON.stringify(value)
      : "";

  return (
    <div className="flex flex-col gap-1 rounded-md border border-dashed bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
      {summary ? (
        <span className="text-sm text-foreground">{summary}</span>
      ) : fallback ? (
        <span className="break-all font-mono text-foreground">{fallback}</span>
      ) : null}
      <span>暂不支持的自定义组件（{code}）</span>
    </div>
  );
}

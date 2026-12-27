"use client";

import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { DynamicFormTableColumn } from "@/types";
import type { FieldControlProps } from "./registry";

// 动态表格（TABLE）：值 = Record<列key, string>[]（行对象数组）。
// 列 = field.columns（设计器配置）；单元格统一为单行文本 Input。
// 添加/删除整行，编辑单元格；disabled 只读展示（隐藏增删、禁用输入）。
export default function TableControl({ value, onChange, disabled, field }: FieldControlProps) {
  const rows: Record<string, string>[] = Array.isArray(value)
    ? (value as Record<string, string>[])
    : [];
  const columns: DynamicFormTableColumn[] = field.columns ?? [];

  // 无列兜底：预览时设计器没配列。
  if (columns.length === 0) {
    return <p className="text-xs text-muted-foreground">请先在字段配置添加表格列</p>;
  }

  // 新行：每列 key 初始空串。
  const addRow = () => {
    const row: Record<string, string> = {};
    for (const col of columns) row[col.key] = "";
    onChange([...rows, row]);
  };

  const setCell = (r: number, key: string, v: string) =>
    onChange(rows.map((row, i) => (i === r ? { ...row, [key]: v } : row)));

  const removeRow = (r: number) => onChange(rows.filter((_, i) => i !== r));

  return (
    <div
      data-df-control="block"
      className="overflow-hidden border-y border-border/75"
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-border/65 text-left text-muted-foreground">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="whitespace-nowrap px-3 py-2 font-medium"
                >
                  {col.title}
                </th>
              ))}
              {!disabled && <th className="w-10 px-2 py-2" />}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (disabled ? 0 : 1)}
                  className="px-3 py-6 text-center text-xs text-muted-foreground"
                >
                  暂无明细
                </td>
              </tr>
            ) : (
              rows.map((row, r) => (
                <tr key={r} className="border-b border-border/45 last:border-b-0">
                  {columns.map((col) =>
                    disabled ? (
                      <td
                        key={col.key}
                        className="min-w-32 px-3 py-2.5 text-sm text-foreground"
                      >
                        {row[col.key] || "—"}
                      </td>
                    ) : (
                      <td key={col.key} className="min-w-32 px-2 py-1.5">
                        <Input
                          value={row[col.key] ?? ""}
                          onChange={(e) => setCell(r, col.key, e.target.value)}
                          aria-label={`${col.title} 第${r + 1}行`}
                          className="h-8 border-transparent bg-transparent shadow-none hover:border-border focus-visible:border-brand focus-visible:bg-background"
                        />
                      </td>
                    ),
                  )}
                  {!disabled && (
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeRow(r)}
                        aria-label="删除行"
                        className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/55 bg-muted/25 px-3 py-2">
        {!disabled ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={addRow}
            className="h-7 gap-1 px-2 text-xs font-medium text-foreground hover:bg-accent"
          >
            <Plus className="size-3.5 text-brand" />
            添加明细行
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">
            共 {rows.length} 项明细
          </span>
        )}
        {!disabled && (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            共 {rows.length} 行
          </span>
        )}
      </div>
    </div>
  );
}

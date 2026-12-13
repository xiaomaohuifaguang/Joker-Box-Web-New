"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Database, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api";
import { getCodeGenTables } from "@/lib/api/codeFactory";
import { cn } from "@/lib/utils";
import type { TableSummary } from "@/types";

interface TableSelectorProps {
  value: string;
  onChange: (tableName: string) => void;
  disabled?: boolean;
}

// 数据库表名输入 + 可搜索业务表选择浮层（GET /rapidDevelopment/tables）。
export function TableSelector({
  value,
  onChange,
  disabled,
}: TableSelectorProps) {
  const [open, setOpen] = useState(false);
  const [tables, setTables] = useState<TableSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");

  useEffect(() => {
    let cancelled = false;
    getCodeGenTables()
      .then((list) => {
        if (!cancelled) {
          setTables(list);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "加载业务表失败");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function refreshTables() {
    setLoading(true);
    setError(null);
    getCodeGenTables()
      .then((list) => setTables(list))
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "加载业务表失败"),
      )
      .finally(() => setLoading(false));
  }

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return tables;
    return tables.filter(
      (t) =>
        t.tableName.toLowerCase().includes(q) ||
        (t.tableComment ?? "").toLowerCase().includes(q),
    );
  }, [tables, keyword]);

  const matchedTable = useMemo(
    () => tables.find((t) => t.tableName === value.trim()),
    [tables, value],
  );

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="选择或输入表名，如 cat_website"
          disabled={disabled}
          className="min-w-0 flex-1 font-mono text-sm"
        />
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={disabled}
              aria-label="选择业务表"
              title="选择数据库业务表"
              className="shrink-0"
            >
              <Database className="size-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-80 p-0">
            <div className="flex items-center gap-1.5 border-b p-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="搜索表名或注释…"
                  className="h-8 pl-7 text-xs"
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 shrink-0"
                onClick={refreshTables}
                disabled={loading}
                aria-label="刷新业务表"
                title="刷新业务表"
              >
                <RefreshCw
                  className={cn("size-3.5", loading && "animate-spin")}
                />
              </Button>
            </div>
            <div className="max-h-64 overflow-y-auto p-1">
              {loading && tables.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                  <Spinner className="size-4" />
                  正在加载业务表…
                </div>
              ) : error ? (
                <div className="flex flex-col items-center gap-2 py-6 text-center text-xs text-muted-foreground">
                  <span>{error}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={refreshTables}
                  >
                    重试
                  </Button>
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  {tables.length === 0 ? "暂无业务表" : "未找到匹配的业务表"}
                </div>
              ) : (
                filtered.map((t) => {
                  const selected = t.tableName === value.trim();
                  return (
                    <button
                      key={t.tableName}
                      type="button"
                      onClick={() => {
                        onChange(t.tableName);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-sm px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent",
                        selected && "bg-accent",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-mono font-medium text-foreground">
                          {t.tableName}
                        </div>
                        {t.tableComment && (
                          <div className="truncate text-muted-foreground">
                            {t.tableComment}
                          </div>
                        )}
                      </div>
                      {selected && (
                        <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {matchedTable?.tableComment && (
        <p className="truncate text-xs text-muted-foreground" title={matchedTable.tableComment}>
          {matchedTable.tableComment}
        </p>
      )}
    </div>
  );
}

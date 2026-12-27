"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { useProcessInstancePage } from "@/hooks/useProcessInstancePage";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  APPROVAL_INSTANCE_TABS,
  PROCESS_INSTANCE_STATUS,
  PROCESS_INSTANCE_STATUS_FALLBACK,
  type ApprovalInstanceType,
} from "@/types";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// 方案 A · 浮岛签批台：审批任务浮岛卡（胶囊页签 + 防抖搜索 + 表格 + 底部分页栏）。
// 操作列按 tab：待办=处理、待认领=认领（均带 taskId 跳详情；认领带 claim 标志），已办=查看。
export function ApprovalListPanel({
  activeTab,
  onTabChange,
  refreshKey,
  processCategory,
  onView,
  onOpenTask,
}: {
  activeTab: ApprovalInstanceType;
  onTabChange: (t: ApprovalInstanceType) => void;
  refreshKey: number;
  /** 流程分类（路由 [type]；不传=全部） */
  processCategory?: string;
  onView: (instanceId: number) => void;
  onOpenTask: (instanceId: number, taskId?: string, claim?: boolean) => void;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [current, setCurrent] = useState(1);
  // 外部（父组件）程序化切换 tab 时（如审批操作成功后）也重置到第一页。
  const [prevTab, setPrevTab] = useState(activeTab);
  if (prevTab !== activeTab) {
    setPrevTab(activeTab);
    setCurrent(1);
  }
  const [size, setSize] = useState(10);
  const { page, loading } = useProcessInstancePage({
    type: activeTab,
    search,
    current,
    size,
    refreshKey,
    processCategory,
  });

  // 搜索防抖。
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const records = page?.records ?? [];
  const total = page?.total ?? 0;
  // 「任务」列仅待办(2)/待认领(3)显示（taskName 仅这两个 tab 返回；同实例多任务行的关键区分）。
  const showTask = activeTab === "2" || activeTab === "3";
  const colCount = showTask ? 8 : 7;

  return (
    <section className="overflow-hidden rounded-2xl border border-border/65 bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3.5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="审批状态筛选"
        >
          {APPROVAL_INSTANCE_TABS.map((t) => {
            const active = activeTab === t.value;
            return (
              <button
                key={t.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onTabChange(t.value);
                  setCurrent(1);
                }}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-brand font-medium text-background shadow-2xs"
                    : "border border-border/65 bg-background/60 text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-64 max-w-full">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="搜索标题、编号或任务…"
            aria-label="搜索审批任务"
            className="h-9 w-full rounded-full border border-border bg-background/85 pr-8 pl-9 text-xs outline-none placeholder:text-muted-foreground/75 focus:border-brand/50 focus:ring-2 focus:ring-brand/14"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="清除搜索"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-background/40 hover:bg-background/40">
              <TableHead className="pl-5">编号</TableHead>
              <TableHead>标题</TableHead>
              {showTask && <TableHead>当前任务</TableHead>}
              <TableHead className="hidden md:table-cell">流程</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="hidden xl:table-cell">创建时间</TableHead>
              <TableHead className="hidden lg:table-cell">更新时间</TableHead>
              <TableHead className="w-24 pr-5 text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell className="pl-5">
                    <Skeleton className="h-5 w-28" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-48" />
                  </TableCell>
                  {showTask && (
                    <TableCell>
                      <Skeleton className="h-5 w-24 rounded-full" />
                    </TableCell>
                  )}
                  <TableCell className="hidden md:table-cell">
                    <Skeleton className="h-5 w-28" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </TableCell>
                  <TableCell className="hidden xl:table-cell">
                    <Skeleton className="h-5 w-32" />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <Skeleton className="h-5 w-32" />
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <Skeleton className="ml-auto h-7 w-14 rounded-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow colSpan={colCount} title="暂无审批记录" />
            ) : (
              records.map((r) => {
                const st =
                  PROCESS_INSTANCE_STATUS[r.processStatus ?? ""] ??
                  PROCESS_INSTANCE_STATUS_FALLBACK;
                return (
                  // key 用 id+taskId 复合：待办/待认领中同一实例可产生多个任务（多行同 id），单 id 会撞 key。
                  <TableRow key={`${r.id}-${r.taskId ?? ""}`}>
                    <TableCell className="pl-5 font-mono text-xs text-muted-foreground">
                      <span className="mr-0.5 text-foreground/65">№</span>
                      {r.code || "-"}
                    </TableCell>
                    <TableCell className="max-w-72 truncate text-sm font-medium text-foreground">
                      {r.title || "-"}
                    </TableCell>
                    {showTask && (
                      <TableCell>
                        <span className="inline-flex max-w-44 truncate rounded-full bg-brand/12 px-2.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-brand/22">
                          {r.taskName || "-"}
                        </span>
                      </TableCell>
                    )}
                    <TableCell className="hidden max-w-48 truncate text-xs text-muted-foreground md:table-cell">
                      {r.processDefinitionName || "-"}
                      {r.processDefinitionVersion ? ` · v${r.processDefinitionVersion}` : ""}
                    </TableCell>
                    <TableCell>
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground tabular-nums xl:table-cell">
                      {r.createTime || "-"}
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground tabular-nums lg:table-cell">
                      {r.updateTime || "-"}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      {activeTab === "4" ? (
                        <button
                          type="button"
                          onClick={() => r.id != null && onView(r.id)}
                          className="inline-flex h-7 items-center rounded-full border border-border/70 bg-background/70 px-3 text-xs text-muted-foreground transition-colors hover:border-brand/45 hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          查看
                        </button>
                      ) : activeTab === "3" ? (
                        <button
                          type="button"
                          onClick={() =>
                            r.id != null && onOpenTask(r.id, r.taskId, true)
                          }
                          className="inline-flex h-7 items-center rounded-full border border-brand/40 bg-brand/12 px-3 text-xs font-medium text-foreground transition-colors hover:bg-brand/20 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          认领
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            r.id != null && onOpenTask(r.id, r.taskId, false)
                          }
                          className="inline-flex h-7 items-center rounded-full bg-brand px-3 text-xs font-medium text-background transition-opacity hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          处理
                        </button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="border-t border-border/60 bg-background/30 px-5 py-3">
        <DataPagination
          current={current}
          size={size}
          total={total}
          onCurrentChange={setCurrent}
          onSizeChange={(s) => {
            setSize(s);
            setCurrent(1);
          }}
        />
      </div>
    </section>
  );
}

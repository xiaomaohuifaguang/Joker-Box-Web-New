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
  INSTANCE_TABS,
  PROCESS_INSTANCE_STATUS,
  PROCESS_INSTANCE_STATUS_FALLBACK,
  type ProcessInstanceType,
} from "@/types";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// 方案 A · 浮岛签批台：我的流程浮岛卡（胶囊页签 + 防抖搜索 + 表格 + 底部分页栏）。
// 操作列：待处理=处理（带 taskId 进处理视图，对齐审批中心待办），草稿=编辑、其他=查看。
export function InstanceListPanel({
  activeTab,
  onTabChange,
  refreshKey,
  processCategory,
  onView,
  onEdit,
  onOpenTask,
}: {
  activeTab: ProcessInstanceType;
  onTabChange: (t: ProcessInstanceType) => void;
  refreshKey: number;
  /** 流程分类（路由 [type]；不传=全部） */
  processCategory?: string;
  onView: (instanceId: number) => void;
  onEdit: (instanceId: number) => void;
  onOpenTask: (instanceId: number, taskId?: string) => void;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [current, setCurrent] = useState(1);
  // 外部（父组件）程序化切换 tab 时（如发起/存草稿成功后）也重置到第一页。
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

  return (
    <section className="overflow-hidden rounded-2xl border border-border/65 bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3.5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="流程状态筛选"
        >
          {INSTANCE_TABS.map((t) => {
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
            placeholder="搜索标题、编号或流程…"
            aria-label="搜索我的流程"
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
              <TableEmptyRow colSpan={7} title="暂无流程记录" />
            ) : (
              records.map((r) => {
                const st =
                  PROCESS_INSTANCE_STATUS[r.processStatus ?? ""] ??
                  PROCESS_INSTANCE_STATUS_FALLBACK;
                return (
                  // key 用 id+taskId 复合：待处理 tab 同一实例可产生多个任务（多行同 id），单 id 会撞 key。
                  <TableRow key={`${r.id}-${r.taskId ?? ""}`}>
                    <TableCell className="pl-5 font-mono text-xs text-muted-foreground">
                      <span className="mr-0.5 text-foreground/65">№</span>
                      {r.code || "-"}
                    </TableCell>
                    <TableCell className="max-w-72">
                      <div className="truncate text-sm font-medium text-foreground">
                        {r.title || "-"}
                      </div>
                      {activeTab === "6" && r.taskName && (
                        <span className="mt-1 inline-flex rounded-full bg-brand/12 px-2 py-0.5 text-[11px] font-medium text-foreground ring-1 ring-brand/20">
                          {r.taskName}
                        </span>
                      )}
                    </TableCell>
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
                      {activeTab === "6" ? (
                        <button
                          type="button"
                          onClick={() => r.id != null && onOpenTask(r.id, r.taskId)}
                          className="inline-flex h-7 items-center rounded-full bg-brand px-3 text-xs font-medium text-background transition-opacity hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          处理
                        </button>
                      ) : r.processStatus === "0" ? (
                        <button
                          type="button"
                          onClick={() => r.id != null && onEdit(r.id)}
                          className="inline-flex h-7 items-center rounded-full border border-border/70 bg-background/70 px-3 text-xs text-foreground transition-colors hover:border-brand/45 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          编辑
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => r.id != null && onView(r.id)}
                          className="inline-flex h-7 items-center rounded-full border border-border/70 bg-background/70 px-3 text-xs text-muted-foreground transition-colors hover:border-brand/45 hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          查看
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

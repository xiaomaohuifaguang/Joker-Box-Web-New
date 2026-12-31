"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import {
  formatBadgeCount,
  useApprovalCounts,
  useApprovalPage,
} from "@/hooks/useProcessLists";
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
  APPROVAL_TABS,
  PROCESS_INSTANCE_STATUS,
  PROCESS_INSTANCE_STATUS_FALLBACK,
  type ApprovalTab,
} from "@/types";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

interface ApprovalRow {
  rowKey: string;
  code?: string;
  title?: string;
  taskName?: string;
  delegationState?: string;
  ownerName?: string;
  assignee?: string;
  assigneeName?: string;
  processDefinitionName?: string;
  processDefinitionVersion?: string;
  processStatus?: string;
  createTime?: string;
  secondTime?: string;
  action:
    | { kind: "handle" | "claim"; instanceId: number; taskId: string }
    | { kind: "view"; instanceId?: number; taskId?: string };
}

// 方案 A · 浮岛签批台：审批任务浮岛卡（胶囊页签 + 热数据角标 + 防抖搜索 + 表格 + 底部分页栏）。
// todo/to_claim/delegated 走任务级 ProcessTask（rowKey=taskId，跳详情传 instanceId+taskId）；done 走实例级 ProcessInstance。
export function ApprovalListPanel({
  activeTab,
  onTabChange,
  refreshKey,
  processCategory,
  onView,
  onOpenTask,
}: {
  activeTab: ApprovalTab;
  onTabChange: (t: ApprovalTab) => void;
  refreshKey: number;
  /** 流程分类编码（必填：默认页传 default，分类页传对应 type） */
  processCategory: string;
  onView: (instanceId: number, taskId?: string) => void;
  onOpenTask: (instanceId: number, taskId: string, claim?: boolean) => void;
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
  const { loading, taskPage, instancePage, total } = useApprovalPage({
    tab: activeTab,
    search,
    current,
    size,
    refreshKey,
    processCategory,
  });
  const counts = useApprovalCounts(processCategory, refreshKey);

  // 搜索防抖（未变化时不触发定时器，避免初挂 300ms 内翻页被回置第 1 页）。
  useEffect(() => {
    if (searchInput === search) return;
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, search]);

  // 「任务」列仅任务级 Tab（todo / to_claim / delegated）显示；「受托人」列仅 delegated 显示。
  const isTaskTab = activeTab !== "done";
  const isDelegatedTab = activeTab === "delegated";
  const rows: ApprovalRow[] = isTaskTab
    ? (taskPage?.records ?? []).map((r) => ({
        rowKey: r.taskId,
        code: r.code,
        title: r.title,
        taskName: r.taskName,
        delegationState: r.delegationState,
        ownerName: r.ownerName || r.owner,
        assignee: r.assignee,
        assigneeName: r.assigneeName,
        processDefinitionName: r.processDefinitionName,
        processDefinitionVersion: r.processDefinitionVersion,
        processStatus: r.processStatus,
        createTime: r.createTime,
        secondTime: r.taskCreateTime,
        action: isDelegatedTab
          ? { kind: "view", instanceId: r.instanceId, taskId: r.taskId }
          : {
              kind: activeTab === "to_claim" ? "claim" : "handle",
              instanceId: r.instanceId,
              taskId: r.taskId,
            },
      }))
    : (instancePage?.records ?? []).map((r, i) => ({
        rowKey: String(r.id ?? `inst-${i}`),
        code: r.code,
        title: r.title,
        processDefinitionName: r.processDefinitionName,
        processDefinitionVersion: r.processDefinitionVersion,
        processStatus: r.processStatus,
        createTime: r.createTime,
        secondTime: r.lastHandleTime || r.updateTime,
        action: { kind: "view", instanceId: r.id },
      }));
  const colCount = isDelegatedTab ? 9 : isTaskTab ? 8 : 7;

  function tabCountOf(tab: ApprovalTab): string | null {
    if (!counts) return null;
    if (tab === "todo") return formatBadgeCount(counts.todo);
    if (tab === "to_claim") return formatBadgeCount(counts.toClaim);
    if (tab === "delegated") return formatBadgeCount(counts.delegated);
    return null;
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border/65 bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3.5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="审批状态筛选"
        >
          {APPROVAL_TABS.map((t) => {
            const active = activeTab === t.value;
            const badge = tabCountOf(t.value);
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
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-brand font-medium text-background shadow-2xs"
                    : "border border-border/65 bg-background/60 text-muted-foreground hover:text-foreground",
                )}
              >
                <span>{t.label}</span>
                {badge && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0 font-mono text-[10px] font-medium leading-4 tabular-nums",
                      active
                        ? "bg-background/20 text-background"
                        : "bg-brand/12 text-foreground",
                    )}
                  >
                    {badge}
                  </span>
                )}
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
              {isTaskTab && <TableHead>当前任务</TableHead>}
              {isDelegatedTab && <TableHead>受托人</TableHead>}
              <TableHead className="hidden md:table-cell">流程</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="hidden xl:table-cell">发起时间</TableHead>
              <TableHead className="hidden lg:table-cell">
                {isTaskTab ? "到达时间" : "办理时间"}
              </TableHead>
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
                  {isTaskTab && (
                    <TableCell>
                      <Skeleton className="h-5 w-24 rounded-full" />
                    </TableCell>
                  )}
                  {isDelegatedTab && (
                    <TableCell>
                      <Skeleton className="h-5 w-20" />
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
            ) : rows.length === 0 ? (
              <TableEmptyRow colSpan={colCount} title="暂无审批记录" />
            ) : (
              rows.map((r) => {
                const st =
                  PROCESS_INSTANCE_STATUS[r.processStatus ?? ""] ??
                  PROCESS_INSTANCE_STATUS_FALLBACK;
                return (
                  <TableRow key={r.rowKey}>
                    <TableCell className="pl-5 font-mono text-xs text-muted-foreground">
                      <span className="mr-0.5 text-foreground/65">№</span>
                      {r.code || "-"}
                    </TableCell>
                    <TableCell className="max-w-72 truncate text-sm font-medium text-foreground">
                      {r.title || "-"}
                    </TableCell>
                    {isTaskTab && (
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex max-w-44 truncate rounded-full bg-brand/12 px-2.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-brand/22">
                            {r.taskName || "-"}
                          </span>
                          {activeTab === "todo" && r.delegationState === "PENDING" && (
                            <Badge variant="warning" className="px-1.5 py-0 text-[10px] leading-4">
                              受托{r.ownerName ? ` · ${r.ownerName}` : ""}
                            </Badge>
                          )}
                          {activeTab === "todo" && r.delegationState === "RESOLVED" && (
                            <Badge variant="info" className="px-1.5 py-0 text-[10px] leading-4">
                              委派已归还
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    )}
                    {isDelegatedTab && (
                      <TableCell className="max-w-36 truncate text-xs text-foreground">
                        {r.assigneeName || r.assignee || "-"}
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
                      {r.secondTime || "-"}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      {r.action.kind === "claim" ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (r.action.kind === "claim") {
                              onOpenTask(r.action.instanceId, r.action.taskId, true);
                            }
                          }}
                          className="inline-flex h-7 items-center rounded-full border border-brand/40 bg-brand/12 px-3 text-xs font-medium text-foreground transition-colors hover:bg-brand/20 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          认领
                        </button>
                      ) : r.action.kind === "handle" ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (r.action.kind === "handle") {
                              onOpenTask(r.action.instanceId, r.action.taskId, false);
                            }
                          }}
                          className="inline-flex h-7 items-center rounded-full bg-brand px-3 text-xs font-medium text-background transition-opacity hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          处理
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (r.action.kind === "view" && r.action.instanceId != null) {
                              onView(r.action.instanceId, r.action.taskId);
                            }
                          }}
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

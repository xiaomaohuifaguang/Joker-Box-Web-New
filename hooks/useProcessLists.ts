"use client";

import { useEffect, useState } from "react";
import {
  getApplicationCounts,
  getApprovalTaskCounts,
  queryApplicationInstancePage,
  queryApplicationPendingTaskPage,
  queryApprovalCcPage,
  queryApprovalDoneInstancePage,
  queryApprovalTaskPage,
} from "@/lib/api/process";
import type {
  ApplicationCounts,
  ApplicationTab,
  ApprovalTab,
  ApprovalTaskCounts,
  Page,
  ProcessCcRecord,
  ProcessInstance,
  ProcessQueryBaseParam,
  ProcessTask,
} from "@/types";

type ListResult =
  | { kind: "task"; page: Page<ProcessTask> | null }
  | { kind: "instance"; page: Page<ProcessInstance> | null }
  | { kind: "cc"; page: Page<ProcessCcRecord> | null };

interface ProcessListParams<TTab extends string> {
  tab: TTab;
  search: string;
  current: number;
  size: number;
  refreshKey: number;
  processCategory: string;
  readStatus?: "0" | "1";
}

/** Tab 角标数字格式化（0/空隐藏，>99 显示 99+）。 */
export function formatBadgeCount(n?: number): string | null {
  if (!n || n <= 0) return null;
  return n > 99 ? "99+" : String(n);
}

// 列表分页共用 hook：按 expectedKind 隔离任务/实例结果，杜绝跨 Tab 切换加载期残留旧 total 或错位数据。
function useProcessListPage<TTab extends string>(
  params: ProcessListParams<TTab>,
  expectedKind: ListResult["kind"],
  fetcher: (
    tab: TTab,
    base: ProcessQueryBaseParam,
    readStatus?: "0" | "1",
  ) => Promise<ListResult>,
) {
  const { tab, search, current, size, refreshKey, processCategory, readStatus } = params;
  const [result, setResult] = useState<ListResult | null>(null);
  const [loading, setLoading] = useState(true);

  // 参数变化时回到加载态（render 期内条件 setState；effect 内只在异步回调 setState）。
  const depKey = `${tab}|${search}|${current}|${size}|${refreshKey}|${processCategory}|${readStatus ?? ""}`;
  const [prevKey, setPrevKey] = useState(depKey);
  if (prevKey !== depKey) {
    setPrevKey(depKey);
    setLoading(true);
  }

  useEffect(() => {
    let cancelled = false;
    const base: ProcessQueryBaseParam = {
      search: search || undefined,
      current,
      size,
      processCategory,
    };
    fetcher(tab, base, readStatus)
      .then((res) => {
        if (!cancelled) setResult(res);
      })
      .catch(() => {
        if (!cancelled) setResult({ kind: expectedKind, page: null });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, search, current, size, refreshKey, processCategory, readStatus, expectedKind, fetcher]);

  const matched = result?.kind === expectedKind ? result : null;
  const taskPage = matched?.kind === "task" ? matched.page : null;
  const instancePage = matched?.kind === "instance" ? matched.page : null;
  const ccPage = matched?.kind === "cc" ? matched.page : null;
  const total = matched?.page?.total ?? 0;

  return { loading, taskPage, instancePage, ccPage, total };
}

function fetchApplicationPage(
  tab: ApplicationTab,
  base: ProcessQueryBaseParam,
): Promise<ListResult> {
  return tab === "pending"
    ? queryApplicationPendingTaskPage(base).then((page) => ({ kind: "task", page }))
    : queryApplicationInstancePage({ ...base, tab }).then((page) => ({ kind: "instance", page }));
}

function fetchApprovalPage(
  tab: ApprovalTab,
  base: ProcessQueryBaseParam,
  readStatus?: "0" | "1",
): Promise<ListResult> {
  if (tab === "done") {
    return queryApprovalDoneInstancePage(base).then((page) => ({ kind: "instance", page }));
  }
  if (tab === "cc") {
    return queryApprovalCcPage({
      ...base,
      ...(readStatus ? { readStatus } : {}),
    }).then((page) => ({ kind: "cc", page }));
  }
  return queryApprovalTaskPage({ ...base, tab }).then((page) => ({ kind: "task", page }));
}

// 申请中心列表：pending 走任务分页（ProcessTask），其余走实例分页（ProcessInstance）。
export function useApplicationPage(params: ProcessListParams<ApplicationTab>) {
  return useProcessListPage(
    params,
    params.tab === "pending" ? "task" : "instance",
    fetchApplicationPage,
  );
}

// 审批中心列表：done 走实例分页，cc 走抄送收件箱分页，其余走任务分页。
export function useApprovalPage(params: ProcessListParams<ApprovalTab>) {
  const kind: ListResult["kind"] =
    params.tab === "done" ? "instance" : params.tab === "cc" ? "cc" : "task";
  return useProcessListPage(params, kind, fetchApprovalPage);
}

// 角标计数共用 hook：仅随 processCategory / refreshKey 刷新（严禁随切 Tab / 翻页 / 搜索重拉或轮询）。
// 失败静默降级为 null，不阻塞主列表；切换分类时不回显上一分类旧数字。
function useCategoryCounts<T>(
  processCategory: string,
  refreshKey: number,
  fetcher: (category: string) => Promise<T>,
): T | null {
  const [state, setState] = useState<{ category: string; data: T | null }>({
    category: processCategory,
    data: null,
  });

  useEffect(() => {
    let cancelled = false;
    fetcher(processCategory)
      .then((data) => {
        if (!cancelled) setState({ category: processCategory, data });
      })
      .catch(() => {
        if (!cancelled) setState({ category: processCategory, data: null });
      });
    return () => {
      cancelled = true;
    };
  }, [processCategory, refreshKey, fetcher]);

  return state.category === processCategory ? state.data : null;
}

export function useApplicationCounts(
  processCategory: string,
  refreshKey: number,
): ApplicationCounts | null {
  return useCategoryCounts(processCategory, refreshKey, getApplicationCounts);
}

export function useApprovalCounts(
  processCategory: string,
  refreshKey: number,
): ApprovalTaskCounts | null {
  return useCategoryCounts(processCategory, refreshKey, getApprovalTaskCounts);
}

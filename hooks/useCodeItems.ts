"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listCodeItems } from "@/lib/api/codeTable";
import type { CodeItem } from "@/types";

// 按 tableId 拉码表项（扁平；树形码表由调用方按 parentId 组树）。
// label/status 为可选筛选；refreshKey 变化重拉；refresh(silent=true) 静默同步不闪骨架屏。
export function useCodeItems(params: {
  tableId: string;
  label: string;
  status: string;
  refreshKey: number;
}) {
  const { tableId, label, status, refreshKey } = params;
  const [items, setItems] = useState<CodeItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  // 竞态序号守卫：慢响应不覆盖新请求状态。
  const seqRef = useRef(0);

  const depKey = `${tableId}|${label}|${status}|${refreshKey}`;
  const [prevKey, setPrevKey] = useState(depKey);
  if (prevKey !== depKey) {
    setPrevKey(depKey);
    setLoading(true);
  }

  const fetchItems = useCallback(
    (alive: () => boolean, silent = false): Promise<void> => {
      if (!tableId) return Promise.resolve();
      const seq = ++seqRef.current;
      return listCodeItems({
        tableId,
        label: label || undefined,
        status: status || undefined,
      })
        .then((data) => {
          if (alive() && seq === seqRef.current) setItems(data ?? []);
        })
        .catch(() => {
          if (alive() && seq === seqRef.current && !silent) setItems([]);
        })
        .finally(() => {
          if (alive() && seq === seqRef.current) setLoading(false);
        });
    },
    [tableId, label, status],
  );

  // 手动刷新（事件式调用）：silent=true 时保留当前列表静默覆盖，并返回 Promise 供并发锁等待。
  const refresh = useCallback(
    (silent = false): Promise<void> => {
      if (!silent) setLoading(true);
      return fetchItems(() => true, silent);
    },
    [fetchItems],
  );

  useEffect(() => {
    if (!tableId) return;
    let cancelled = false;
    void fetchItems(() => !cancelled);
    return () => {
      cancelled = true;
    };
  }, [tableId, fetchItems, refreshKey]);

  return { items, loading, refresh };
}

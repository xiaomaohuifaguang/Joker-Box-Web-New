"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { queryPostCursor } from "@/lib/api/ganDaShi";
import type { GanDaShiPost } from "@/types";

// 游标分页查询干大事帖子列表（/ganDaShiPost/cursorPage）。
// search 或 refreshKey 变化时自动清空游标重拉首屏；loadMore 按 nextCursor 续拉并按 id 去重。
export function usePostPage(params: {
  search: string;
  size?: number;
  refreshKey: number;
}) {
  const { search, size = 20, refreshKey } = params;
  const [records, setRecords] = useState<GanDaShiPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(false);

  const nextCursorRef = useRef<string | undefined>(undefined);
  const seqRef = useRef(0);
  const loadingMoreRef = useRef(false);

  // 搜索词或 refreshKey 变化时同步复位加载态（render 期条件 setState，避免 effect 内同步 setState）。
  const depKey = `${search}|${size}|${refreshKey}`;
  const [prevKey, setPrevKey] = useState(depKey);
  if (prevKey !== depKey) {
    setPrevKey(depKey);
    setLoading(true);
    setLoadingMore(false);
    setHasMore(false);
    setError(false);
  }

  // 首屏加载（省略 cursor）。
  useEffect(() => {
    const seq = ++seqRef.current;
    nextCursorRef.current = undefined;
    loadingMoreRef.current = false;

    queryPostCursor({ search: search || undefined, size })
      .then((page) => {
        if (seq !== seqRef.current) return;
        setRecords(page.records);
        nextCursorRef.current = page.nextCursor;
        setHasMore(page.hasMore && !!page.nextCursor);
        setError(false);
      })
      .catch(() => {
        if (seq !== seqRef.current) return;
        setRecords([]);
        setHasMore(false);
        setError(true);
      })
      .finally(() => {
        if (seq === seqRef.current) setLoading(false);
      });
  }, [search, size, refreshKey]);

  const loadMore = useCallback(() => {
    const cursor = nextCursorRef.current;
    if (loadingMoreRef.current || !cursor) return;
    const seq = seqRef.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError(false);

    queryPostCursor({
      cursor,
      search: search || undefined,
      size,
    })
      .then((page) => {
        if (seq !== seqRef.current) return;
        setRecords((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          const fresh = page.records.filter((p) => !seen.has(p.id));
          return fresh.length > 0 ? [...prev, ...fresh] : prev;
        });
        nextCursorRef.current = page.nextCursor;
        setHasMore(page.hasMore && !!page.nextCursor);
      })
      .catch(() => {
        if (seq !== seqRef.current) return;
        setError(true);
      })
      .finally(() => {
        if (seq === seqRef.current) {
          loadingMoreRef.current = false;
          setLoadingMore(false);
        }
      });
  }, [search, size]);

  return { records, loading, loadingMore, hasMore, error, loadMore };
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { queryCommentCursor } from "@/lib/api/ganDaShi";
import type { GanDaShiComment } from "@/types";

// 游标分页查询干大事一级主评（/ganDaShiComment/cursorPage，parentId 为空，倒序游标）。
// 支持本地头插新评论、删除移除与回复数增量更新，避免操作后丢失已加载的游标列表。
export function useComments(params: {
  postId: string;
  size?: number;
  refreshKey: number;
}) {
  const { postId, size = 20, refreshKey } = params;
  const [records, setRecords] = useState<GanDaShiComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(false);

  const nextCursorRef = useRef<string | undefined>(undefined);
  const seqRef = useRef(0);
  const loadingMoreRef = useRef(false);

  const depKey = `${postId}|${size}|${refreshKey}`;
  const [prevKey, setPrevKey] = useState(depKey);
  if (prevKey !== depKey) {
    setPrevKey(depKey);
    setLoading(true);
    setLoadingMore(false);
    setHasMore(false);
    setError(false);
  }

  useEffect(() => {
    if (!postId) return;
    const seq = ++seqRef.current;
    nextCursorRef.current = undefined;
    loadingMoreRef.current = false;

    queryCommentCursor({ postId, size })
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
  }, [postId, size, refreshKey]);

  const loadMore = useCallback(() => {
    const cursor = nextCursorRef.current;
    if (!postId || loadingMoreRef.current || !cursor) return;
    const seq = seqRef.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError(false);

    queryCommentCursor({ postId, cursor, size })
      .then((page) => {
        if (seq !== seqRef.current) return;
        setRecords((prev) => {
          const seen = new Set(prev.map((c) => c.id));
          const fresh = page.records.filter((c) => !seen.has(c.id));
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
  }, [postId, size]);

  // 主评按倒序排列：新发表的主评本地头插（按 id 去重）。
  const prepend = useCallback((item: GanDaShiComment) => {
    setRecords((prev) => [item, ...prev.filter((c) => c.id !== item.id)]);
  }, []);

  const removeById = useCallback((id: number) => {
    setRecords((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const adjustReplayCount = useCallback((id: number, delta: number) => {
    setRecords((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, replayCount: Math.max(0, (c.replayCount ?? 0) + delta) }
          : c,
      ),
    );
  }, []);

  return {
    records,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    prepend,
    removeById,
    adjustReplayCount,
  };
}

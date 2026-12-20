"use client";

import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { addComment } from "@/lib/api/ganDaShi";
import { notifyApiError } from "@/lib/api";
import { useComments } from "@/hooks/useComments";
import { LoadMoreTrigger } from "@/components/LoadMoreTrigger";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RichTextEditor, type RichTextEditorHandle } from "./RichTextEditor";
import { CommentThread } from "./CommentThread";

// 评论区：一级主评倒序游标加载（触底自动 + 兜底按钮）+ 根评论表单 + 各主评二级回复线程。
export function CommentSection({ postId }: { postId: string }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const editorRef = useRef<RichTextEditorHandle>(null);

  const {
    records,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    prepend,
    removeById,
    adjustReplayCount,
  } = useComments({
    postId,
    size: 20,
    refreshKey,
  });

  async function submitComment() {
    const html = editorRef.current?.getHTML() ?? "";
    const text = editorRef.current?.getText() ?? "";
    if (!text.trim()) {
      toast.error("请输入评论");
      return;
    }
    setBusy(true);
    try {
      const created = await addComment({
        postId,
        parentId: "",
        replayId: "",
        comment: html,
      });
      toast.success("已评论");
      editorRef.current?.clear();
      // 主评倒序：新评论直接本地头插，无需打断已加载游标列表。
      if (created && created.id != null) {
        prepend(created);
      } else {
        setRefreshKey((k) => k + 1);
      }
    } catch (err) {
      notifyApiError(err, "评论失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border-t pt-6">
      <h2 className="font-display mb-4 text-lg font-semibold">评论</h2>

      {/* 根评论表单 */}
      <div className="mb-6 flex flex-col gap-2">
        <RichTextEditor ref={editorRef} compact placeholder="写评论..." />
        <div className="flex justify-end">
          <Button onClick={submitComment} disabled={busy} size="sm">
            {busy ? "发布中…" : "评论"}
          </Button>
        </div>
      </div>

      {/* 根评论 */}
      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      ) : records.length === 0 ? (
        error ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <p>评论加载失败</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefreshKey((k) => k + 1)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重试
            </Button>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">
            暂无评论，来抢沙发。
          </p>
        )
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {records.map((c) => (
              <CommentThread
                key={c.id}
                comment={c}
                postId={postId}
                onRootDeleted={() => removeById(c.id)}
                onReplayCountDelta={(delta) => adjustReplayCount(c.id, delta)}
              />
            ))}
          </div>

          <LoadMoreTrigger
            hasMore={hasMore}
            loading={loadingMore}
            error={error}
            onLoadMore={loadMore}
            label="加载更多评论"
            endLabel="已显示全部评论"
            className="mt-4"
          />
        </>
      )}
    </section>
  );
}

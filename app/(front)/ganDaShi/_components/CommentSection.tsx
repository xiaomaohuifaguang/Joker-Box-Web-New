"use client";

import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { LoadMoreTrigger } from "@/components/LoadMoreTrigger";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import { useComments } from "@/hooks/useComments";
import { notifyApiError } from "@/lib/api";
import { addComment } from "@/lib/api/ganDaShi";
import { PERM } from "@/lib/permission-codes";
import { PERMISSION_SCOPE } from "@/types";
import { CommentThread } from "./CommentThread";
import { RichTextEditor, type RichTextEditorHandle } from "./RichTextEditor";

// 评论区（主题原生单张讨论卡 + 清晰主次层次）：
// 一级主评倒序游标加载（触底自动 + 兜底按钮），不展示接口不存在的总评论数；主评之间仅用细横线分隔。
export function CommentSection({ postId }: { postId: string }) {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.FRONT);
  const canAddComment = hasPerm(PERM.gandashi.comment.add);
  const canDeleteComment = hasPerm(PERM.gandashi.comment.delete);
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
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-surface shadow-xs">
      <div className="border-b border-border/55 px-6 py-4">
        <h2 className="text-sm font-semibold text-foreground">评论</h2>
      </div>

      {/* 根评论输入区 */}
      {canAddComment && (
        <div className="space-y-3 border-b border-border/50 bg-background/35 p-6">
          <RichTextEditor ref={editorRef} compact placeholder="写下你的想法…" />
          <div className="flex justify-end">
            <Button
              onClick={submitComment}
              disabled={busy}
              size="sm"
              className="rounded-full px-5"
            >
              {busy ? "发布中…" : "发布评论"}
            </Button>
          </div>
        </div>
      )}

      {/* 一级主评流（去套盒，细横线分隔） */}
      {loading ? (
        <div className="space-y-4 p-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : records.length === 0 ? (
        error ? (
          <div className="flex flex-col items-center gap-2.5 py-12 text-center text-sm text-muted-foreground">
            <p>评论加载失败</p>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setRefreshKey((k) => k + 1)}
            >
              <RotateCcw className="size-3.5" />
              重试
            </Button>
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-muted-foreground">
            {canAddComment ? "暂无评论，来抢沙发。" : "暂无评论。"}
          </p>
        )
      ) : (
        <>
          <div className="divide-y divide-border/50 px-6">
            {records.map((c) => (
              <CommentThread
                key={c.id}
                comment={c}
                postId={postId}
                canAddComment={canAddComment}
                canDeleteCommentPerm={canDeleteComment}
                onRootDeleted={() => removeById(c.id)}
                onReplayCountDelta={(delta) => adjustReplayCount(c.id, delta)}
              />
            ))}
          </div>

          <div className="border-t border-border/45 px-6 py-2">
            <LoadMoreTrigger
              hasMore={hasMore}
              loading={loadingMore}
              error={error}
              onLoadMore={loadMore}
              label="加载更多评论"
              endLabel="已显示全部评论"
            />
          </div>
        </>
      )}
    </section>
  );
}

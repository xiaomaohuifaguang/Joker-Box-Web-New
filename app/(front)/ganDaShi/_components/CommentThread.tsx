"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import {
  addComment,
  queryCommentCursor,
  removeComment,
} from "@/lib/api/ganDaShi";
import { notifyApiError } from "@/lib/api";
import { useUser } from "@/hooks/useUser";
import { LoadMoreTrigger } from "@/components/LoadMoreTrigger";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RichContent } from "./RichContent";
import { RichTextEditor, type RichTextEditorHandle } from "./RichTextEditor";
import type { GanDaShiComment } from "@/types";

const REPLY_PAGE_SIZE = 10;

// 单条根评论 + 其下二级回复（正序游标分页：纯手动点击「展开更多回复」向后追加）+ 回复表单。
// 回复逻辑：parentId 始终为根评论 id；replayId 为被回复的子评论 id（回复根时为空）。
// 删评论：作者本人或 admin 显示删除按钮（后端再校验）。
export function CommentThread({
  comment: root,
  postId,
  onRootDeleted,
  onReplayCountDelta,
}: {
  comment: GanDaShiComment;
  postId: string;
  onRootDeleted: () => void;
  onReplayCountDelta: (delta: number) => void;
}) {
  const { user } = useUser();
  const [expanded, setExpanded] = useState(false);
  const [replies, setReplies] = useState<GanDaShiComment[]>([]);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [repliesLoadingMore, setRepliesLoadingMore] = useState(false);
  const [repliesHasMore, setRepliesHasMore] = useState(false);
  const [repliesError, setRepliesError] = useState(false);

  const nextCursorRef = useRef<string | undefined>(undefined);
  const seqRef = useRef(0);
  const loadingMoreRef = useRef(false);

  const [replyOpen, setReplyOpen] = useState(false);
  const [replayTarget, setReplayTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const editorRef = useRef<RichTextEditorHandle>(null);

  // 拉取二级回复首屏（正序游标，不传 cursor）。
  const fetchFirstReplies = useCallback(() => {
    const seq = ++seqRef.current;
    nextCursorRef.current = undefined;
    loadingMoreRef.current = false;

    queryCommentCursor({
      postId,
      parentId: String(root.id),
      size: REPLY_PAGE_SIZE,
    })
      .then((page) => {
        if (seq !== seqRef.current) return;
        setReplies(page.records);
        nextCursorRef.current = page.nextCursor;
        setRepliesHasMore(page.hasMore && !!page.nextCursor);
        setRepliesError(false);
      })
      .catch(() => {
        if (seq !== seqRef.current) return;
        setRepliesError(true);
      })
      .finally(() => {
        if (seq === seqRef.current) setRepliesLoading(false);
      });
  }, [postId, root.id]);

  // 手动点击「展开更多回复」：向后追加（按 id 去重）。
  const loadMoreReplies = useCallback(() => {
    const cursor = nextCursorRef.current;
    if (loadingMoreRef.current || !cursor) return;
    const seq = seqRef.current;
    loadingMoreRef.current = true;
    setRepliesLoadingMore(true);
    setRepliesError(false);

    queryCommentCursor({
      postId,
      parentId: String(root.id),
      cursor,
      size: REPLY_PAGE_SIZE,
    })
      .then((page) => {
        if (seq !== seqRef.current) return;
        setReplies((prev) => {
          const seen = new Set(prev.map((r) => r.id));
          const fresh = page.records.filter((r) => !seen.has(r.id));
          return fresh.length > 0 ? [...prev, ...fresh] : prev;
        });
        nextCursorRef.current = page.nextCursor;
        setRepliesHasMore(page.hasMore && !!page.nextCursor);
      })
      .catch(() => {
        if (seq !== seqRef.current) return;
        setRepliesError(true);
      })
      .finally(() => {
        if (seq === seqRef.current) {
          loadingMoreRef.current = false;
          setRepliesLoadingMore(false);
        }
      });
  }, [postId, root.id]);

  function toggleExpanded() {
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    setRepliesLoading(true);
    setRepliesError(false);
    fetchFirstReplies();
  }

  function openReplyToRoot() {
    setReplayTarget(null);
    setReplyOpen(true);
  }
  function openReplyToReply(r: GanDaShiComment) {
    setReplayTarget({ id: String(r.id), name: r.createByName || "匿名" });
    setReplyOpen(true);
  }

  async function submitReply() {
    const html = editorRef.current?.getHTML() ?? "";
    const text = editorRef.current?.getText() ?? "";
    if (!text.trim()) {
      toast.error("请输入回复");
      return;
    }
    setBusy(true);
    try {
      const created = await addComment({
        postId,
        parentId: String(root.id),
        replayId: replayTarget?.id ?? "",
        comment: html,
      });
      toast.success("已回复");
      editorRef.current?.clear();
      setReplyOpen(false);
      setReplayTarget(null);
      onReplayCountDelta(1);

      // 二级回复正序（最早在前）：
      // - 已展开：直接尾插本地回复（后续「展开更多」按 id 去重）；
      // - 未展开且原本无回复：直接本地展示该首条回复免重拉；
      // - 未展开且原本已有历史回复：展开并拉首屏。
      if (expanded && created && created.id != null) {
        setReplies((prev) =>
          prev.some((r) => r.id === created.id) ? prev : [...prev, created],
        );
      } else if (!expanded && root.replayCount === 0 && created && created.id != null) {
        setReplies([created]);
        setRepliesHasMore(false);
        setRepliesError(false);
        setExpanded(true);
      } else if (!expanded) {
        setExpanded(true);
        setRepliesLoading(true);
        setRepliesError(false);
        fetchFirstReplies();
      } else {
        setRepliesLoading(true);
        setRepliesError(false);
        fetchFirstReplies();
      }
    } catch (err) {
      notifyApiError(err, "回复失败");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (deletingId === null) return;
    const targetId = deletingId;
    setDeleteBusy(true);
    try {
      await removeComment(targetId);
      toast.success("已删除");
      setDeletingId(null);
      if (targetId === root.id) {
        onRootDeleted();
      } else {
        setReplies((prev) => prev.filter((r) => r.id !== targetId));
        onReplayCountDelta(-1);
      }
    } catch (err) {
      notifyApiError(err, "删除失败");
    } finally {
      setDeleteBusy(false);
    }
  }

  const canDeleteComment = (c: GanDaShiComment) =>
    !!(
      user &&
      (user.admin ||
        (c.createBy != null &&
          c.createBy !== "" &&
          String(c.createBy) === String(user.userId)))
    );

  const remainingReplies = Math.max(0, (root.replayCount ?? 0) - replies.length);
  const moreReplyLabel =
    remainingReplies > 0
      ? `展开更多回复（还有 ${remainingReplies} 条）`
      : "展开更多回复";

  return (
    <div className="flex flex-col gap-2">
      {/* 根评论 */}
      <div className="rounded-lg border p-3">
        <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            {root.createByName || "匿名"}
          </span>
          <span className="tabular-nums">{root.createTime}</span>
          {canDeleteComment(root) && (
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto h-6 w-6 text-muted-foreground hover:text-destructive"
              onClick={() => setDeletingId(root.id)}
              aria-label="删除"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          )}
        </div>
        <RichContent html={root.comment} className="prose-sm" />
        <div className="mt-2 flex items-center gap-4 text-xs">
          <button
            type="button"
            onClick={openReplyToRoot}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            回复
          </button>
          {root.replayCount > 0 && (
            <button
              type="button"
              onClick={toggleExpanded}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {expanded ? "收起回复" : `查看 ${root.replayCount} 条回复`}
            </button>
          )}
        </div>
      </div>

      {/* 子评论（正序游标，纯手动点击「展开更多回复」） */}
      {expanded && (
        <div className="ml-6 flex flex-col gap-2 border-l pl-4">
          {repliesLoading ? (
            <Skeleton className="h-16 w-full" />
          ) : replies.length === 0 && repliesError ? (
            <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
              <span>回复加载失败</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => {
                  setRepliesLoading(true);
                  fetchFirstReplies();
                }}
              >
                重试
              </Button>
            </div>
          ) : (
            <>
              {replies.map((r) => (
                <div key={r.id} className="rounded-md p-2">
                  <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {r.createByName || "匿名"}
                    </span>
                    {r.replayName && <span>回复 @{r.replayName}</span>}
                    <span className="tabular-nums">{r.createTime}</span>
                    {canDeleteComment(r) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="ml-auto h-6 w-6 text-muted-foreground hover:text-destructive"
                        onClick={() => setDeletingId(r.id)}
                        aria-label="删除"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                  <RichContent html={r.comment} className="prose-sm" />
                  <button
                    type="button"
                    onClick={() => openReplyToReply(r)}
                    className="mt-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    回复
                  </button>
                </div>
              ))}
              <LoadMoreTrigger
                auto={false}
                hasMore={repliesHasMore}
                loading={repliesLoadingMore}
                error={repliesError}
                onLoadMore={loadMoreReplies}
                label={moreReplyLabel}
                className="justify-start py-1"
              />
            </>
          )}
        </div>
      )}

      {/* 回复表单 */}
      {replyOpen && (
        <div className="ml-6 flex flex-col gap-2">
          {replayTarget && (
            <span className="text-xs text-muted-foreground">
              回复 @{replayTarget.name}
            </span>
          )}
          <RichTextEditor ref={editorRef} compact placeholder="写回复..." />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setReplyOpen(false);
                setReplayTarget(null);
              }}
            >
              取消
            </Button>
            <Button size="sm" onClick={submitReply} disabled={busy}>
              {busy ? "发布中…" : "回复"}
            </Button>
          </div>
        </div>
      )}

      {/* 删除确认 */}
      <AlertDialog
        open={deletingId !== null}
        onOpenChange={(o) => {
          if (!o && !deleteBusy) setDeletingId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除这条评论？</AlertDialogTitle>
            <AlertDialogDescription>此操作不可撤销。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteBusy}>取消</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteBusy}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              {deleteBusy ? "删除中…" : "删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

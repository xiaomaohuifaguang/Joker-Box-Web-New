"use client";

import { useCallback, useRef, useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { LoadMoreTrigger } from "@/components/LoadMoreTrigger";
import { UserAvatar } from "@/components/UserAvatar";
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
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/hooks/useUser";
import { notifyApiError } from "@/lib/api";
import {
  addComment,
  queryCommentCursor,
  removeComment,
} from "@/lib/api/ganDaShi";
import { cn } from "@/lib/utils";
import type { GanDaShiComment } from "@/types";
import { RichContent } from "./RichContent";
import { RichTextEditor, type RichTextEditorHandle } from "./RichTextEditor";

const REPLY_PAGE_SIZE = 10;

// 单条根评论 + 二级楼中楼回复（正序游标分页：纯手动点击「展开更多回复」向后追加）。
// 严格三层层级：1) 人与时间左右分离  2) 正文缩进对齐作视觉主角  3) 底部低调操作行。
export function CommentThread({
  comment: root,
  postId,
  canAddComment = false,
  canDeleteCommentPerm = false,
  onRootDeleted,
  onReplayCountDelta,
}: {
  comment: GanDaShiComment;
  postId: string;
  canAddComment?: boolean;
  canDeleteCommentPerm?: boolean;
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
      canDeleteCommentPerm &&
      user &&
      (user.admin ||
        (c.createBy != null &&
          c.createBy !== "" &&
          String(c.createBy) === String(user.userId)))
    );

  const rootAuthor = root.createByName || "匿名";
  const rootInitials = rootAuthor.slice(0, 2).toUpperCase();
  const remainingReplies = Math.max(0, (root.replayCount ?? 0) - replies.length);
  const moreReplyLabel =
    remainingReplies > 0
      ? `展开更多回复（还有 ${remainingReplies} 条）`
      : "展开更多回复";

  return (
    <article className="py-5">
      {/* 一级主评：人与时间左右分离 / 正文对齐缩进作视觉主角 / 功能行低调置于底部 */}
      <div className="group/comment">
        <div className="flex items-center gap-2.5">
          <UserAvatar
            userId={root.createBy}
            initials={rootInitials}
            className="size-8 shrink-0"
            fallbackClassName="text-xs font-medium"
          />
          <span className="min-w-0 truncate text-sm font-medium text-foreground">
            {rootAuthor}
          </span>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground/70 tabular-nums">
              {root.createTime}
            </span>
            {canDeleteComment(root) && (
              <Button
                variant="ghost"
                size="icon"
                className="size-6 rounded-full text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 sm:opacity-0 sm:group-hover/comment:opacity-100"
                onClick={() => setDeletingId(root.id)}
                aria-label="删除评论"
                title="删除评论"
              >
                <Trash2 className="size-3" />
              </Button>
            )}
          </div>
        </div>

        <div className="mt-1.5 pl-10">
          <RichContent
            html={root.comment}
            className="prose-sm text-foreground/92 prose-p:my-1"
          />
        </div>

        {(canAddComment || root.replayCount > 0) && (
          <div className="mt-2.5 flex items-center gap-4 pl-10 text-xs text-muted-foreground">
            {canAddComment && (
              <button
                type="button"
                onClick={openReplyToRoot}
                className="transition-colors hover:text-foreground"
              >
                回复
              </button>
            )}
            {root.replayCount > 0 && (
              <button
                type="button"
                onClick={toggleExpanded}
                className="inline-flex items-center gap-1 font-medium text-foreground/75 transition-colors hover:text-brand"
              >
                <span>
                  {expanded ? "收起回复" : `展开 ${root.replayCount} 条回复`}
                </span>
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform",
                    expanded && "rotate-180",
                  )}
                />
              </button>
            )}
          </div>
        )}
      </div>

      {/* 二级楼中楼（柔和浅底从属容器，明显弱于主评层级） */}
      {expanded && (
        <div className="mt-3 ml-10 divide-y divide-border/40 rounded-xl border border-border/45 bg-background/60 px-4 py-1">
          {repliesLoading ? (
            <div className="py-2.5">
              <Skeleton className="h-14 w-full rounded-lg" />
            </div>
          ) : replies.length === 0 && repliesError ? (
            <div className="flex items-center gap-2 py-2.5 text-xs text-muted-foreground">
              <span>回复加载失败</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 rounded-full px-2.5 text-xs"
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
              {replies.map((r) => {
                const replyAuthor = r.createByName || "匿名";
                const replyInitials = replyAuthor.slice(0, 2).toUpperCase();
                return (
                  <div key={r.id} className="group/reply py-3">
                    <div className="flex items-center gap-2">
                      <UserAvatar
                        userId={r.createBy}
                        initials={replyInitials}
                        className="size-6 shrink-0"
                        fallbackClassName="text-[10px]"
                      />
                      <span className="truncate text-xs font-medium text-foreground">
                        {replyAuthor}
                      </span>
                      {r.replayName && (
                        <span className="shrink-0 text-[11px] text-muted-foreground/80">
                          回复 @{r.replayName}
                        </span>
                      )}
                      <div className="ml-auto flex shrink-0 items-center gap-1">
                        <span className="text-[11px] text-muted-foreground/70 tabular-nums">
                          {r.createTime}
                        </span>
                        {canDeleteComment(r) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-5 rounded-full text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 sm:opacity-0 sm:group-hover/reply:opacity-100"
                            onClick={() => setDeletingId(r.id)}
                            aria-label="删除回复"
                            title="删除回复"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="mt-1 pl-8">
                      <RichContent
                        html={r.comment}
                        className="prose-sm text-[13px] text-foreground/88 prose-p:my-1"
                      />
                    </div>

                    {canAddComment && (
                      <div className="mt-1.5 pl-8">
                        <button
                          type="button"
                          onClick={() => openReplyToReply(r)}
                          className="text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                        >
                          回复
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {repliesHasMore || repliesError ? (
                <div className="py-1">
                  <LoadMoreTrigger
                    auto={false}
                    hasMore={repliesHasMore}
                    loading={repliesLoadingMore}
                    error={repliesError}
                    onLoadMore={loadMoreReplies}
                    label={moreReplyLabel}
                    className="justify-start py-1.5"
                  />
                </div>
              ) : null}
            </>
          )}
        </div>
      )}

      {/* 内嵌回复表单 */}
      {canAddComment && replyOpen && (
        <div className="mt-3 ml-10 space-y-2.5 rounded-xl border border-border/60 bg-background/70 p-3">
          {replayTarget && (
            <span className="block text-xs text-muted-foreground">
              回复 @{replayTarget.name}
            </span>
          )}
          <RichTextEditor ref={editorRef} compact placeholder="写下回复…" />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-full px-3 text-xs"
              onClick={() => {
                setReplyOpen(false);
                setReplayTarget(null);
              }}
            >
              取消
            </Button>
            <Button
              size="sm"
              className="h-7 rounded-full px-4 text-xs"
              onClick={submitReply}
              disabled={busy}
            >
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
    </article>
  );
}

"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Eye, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Container } from "@/components/Container";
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
import { useAccess } from "@/hooks/useAccess";
import { useUser } from "@/hooks/useUser";
import { notifyApiError } from "@/lib/api";
import { getPostInfo, removePost } from "@/lib/api/ganDaShi";
import { PERM } from "@/lib/permission-codes";
import { PERMISSION_SCOPE, type GanDaShiPost } from "@/types";
import { CommentSection } from "./CommentSection";
import { RichContent } from "./RichContent";

// 帖子详情（方案 A 布局 + 主题原生配色）：精装文章卡 + 清晰层次评论区。删帖（作者或 admin）。
export function PostDetail({
  postId,
  menuTitle,
  onBack,
}: {
  postId: number;
  menuTitle: string;
  onBack: () => void;
}) {
  const [post, setPost] = useState<GanDaShiPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { user } = useUser();
  const { hasPerm } = useAccess(PERMISSION_SCOPE.FRONT);
  const canDeletePostPerm = hasPerm(PERM.gandashi.post.delete);

  // postId 变化时回到加载态（render 期内条件 setState；effect 内不 sync setState）。
  const [prevPostId, setPrevPostId] = useState(postId);
  if (prevPostId !== postId) {
    setPrevPostId(postId);
    setLoading(true);
    setPost(null);
  }

  useEffect(() => {
    let cancelled = false;
    getPostInfo(postId)
      .then((p) => {
        if (!cancelled) setPost(p);
      })
      .catch(() => {
        if (!cancelled) toast.error("加载失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [postId]);

  async function confirmDelete() {
    if (!post) return;
    setDeleting(true);
    try {
      await removePost(post.id);
      toast.success("已删除");
      setDeleteOpen(false);
      onBack();
    } catch (err) {
      notifyApiError(err, "删除失败");
    } finally {
      setDeleting(false);
    }
  }

  const canDelete = !!(
    canDeletePostPerm &&
    post &&
    user &&
    (String(post.createBy) === String(user.userId) || user.admin)
  );
  const author = post?.createByName || post?.createUsername || "匿名";
  const initials = author.slice(0, 2).toUpperCase();

  return (
    <Container className="max-w-4xl flex-1 space-y-5 py-8 md:py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        返回 {menuTitle}
      </button>

      {loading ? (
        <Skeleton className="h-72 w-full rounded-2xl" />
      ) : post ? (
        <>
          <article className="overflow-hidden rounded-2xl border border-border/70 bg-surface shadow-xs">
            <header className="border-b border-border/55 px-6 py-6 sm:px-8">
              <h1 className="font-brand text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {post.title}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <UserAvatar
                  userId={post.createBy}
                  initials={initials}
                  className="size-7 shrink-0"
                  fallbackClassName="text-[10px]"
                />
                <span className="font-medium text-foreground">{author}</span>
                <span className="tabular-nums text-muted-foreground/75">
                  {post.createTime}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-background/80 px-2.5 py-0.5 tabular-nums ring-1 ring-border/50">
                  <Eye className="size-3 text-muted-foreground" />
                  {post.viewCount}
                </span>
                {canDelete && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="ml-auto size-7 rounded-full text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteOpen(true)}
                    aria-label="删帖"
                    title="删除帖子"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
            </header>

            <div className="px-6 py-6 sm:px-8">
              <RichContent html={post.content ?? ""} />
            </div>
          </article>

          <CommentSection postId={String(post.id)} />
        </>
      ) : (
        <div className="rounded-2xl border border-border/60 bg-surface/50 px-6 py-16 text-center text-sm text-muted-foreground">
          帖子不存在或已删除。
        </div>
      )}

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(o) => {
          if (!deleting) setDeleteOpen(o);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除这篇帖子？</AlertDialogTitle>
            <AlertDialogDescription>
              将删除「{post?.title}」，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>取消</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              {deleting ? "删除中…" : "删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Container>
  );
}

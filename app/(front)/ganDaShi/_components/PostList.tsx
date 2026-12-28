"use client";

import { useEffect, useState } from "react";
import { Eye, MessageSquare, Plus, RotateCcw, Search, X } from "lucide-react";
import { Container } from "@/components/Container";
import { LoadMoreTrigger } from "@/components/LoadMoreTrigger";
import { MenuIcon } from "@/components/menuIcons";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { usePostPage } from "@/hooks/usePostPage";

// 帖子列表（方案 A 布局 + 主题原生配色，无曜石深色）：
// 顶部横栏优先带入菜单图标/名称/描述；防抖搜索 + 游标分页（不展示接口不存在的评论总数）。
export function PostList({
  menuTitle,
  menuDesc,
  menuIcon,
  canAddPost = true,
  onOpen,
  onNew,
}: {
  menuTitle: string;
  menuDesc: string;
  menuIcon?: string;
  canAddPost?: boolean;
  onOpen: (id: number) => void;
  onNew: () => void;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { records, loading, loadingMore, hasMore, error, loadMore } =
    usePostPage({ search, size: 20, refreshKey });

  return (
    <Container className="max-w-5xl flex-1 space-y-5 py-8 md:py-10">
      {/* 主题原生顶部横栏 */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/70 bg-surface/85 px-6 py-5 shadow-xs">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
            {menuIcon ? (
              <MenuIcon name={menuIcon} className="size-5" />
            ) : (
              <MessageSquare className="size-5" />
            )}
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-brand text-2xl font-semibold tracking-tight text-foreground">
              {menuTitle}
            </h1>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {menuDesc}
            </p>
          </div>
        </div>

        {canAddPost && (
          <Button
            onClick={onNew}
            size="sm"
            className="shrink-0 rounded-full px-4 shadow-2xs"
          >
            <Plus className="size-4" />
            发布新帖
          </Button>
        )}
      </header>

      {/* 搜索条 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="搜索标题或摘要…"
            className="h-9 rounded-full border-border/70 bg-surface pr-8 pl-9 text-xs shadow-2xs"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="清空搜索"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setSearchInput("");
            setSearch("");
            setRefreshKey((k) => k + 1);
          }}
          className="h-8 rounded-full text-xs text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="size-3.5" />
          重置
        </Button>
      </div>

      {/* 帖子列表 */}
      <div className="grid gap-3">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-border/60 bg-surface/50 py-20 text-center text-sm text-muted-foreground">
            {error ? (
              <>
                <p>加载帖子失败，请稍后重试。</p>
                <Button
                  onClick={() => setRefreshKey((k) => k + 1)}
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                >
                  <RotateCcw className="size-3.5" />
                  重试
                </Button>
              </>
            ) : search ? (
              <p>没有找到匹配的帖子。</p>
            ) : canAddPost ? (
              <>
                <p>还没有帖子，来发第一篇。</p>
                <Button
                  onClick={onNew}
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                >
                  <Plus className="size-3.5" />
                  发布新帖
                </Button>
              </>
            ) : (
              <p>还没有帖子。</p>
            )}
          </div>
        ) : (
          records.map((post) => {
            const author = post.createByName || post.createUsername || "匿名";
            const initials = author.slice(0, 2).toUpperCase();
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpen(post.id)}
                className="group flex flex-col gap-2.5 rounded-2xl border border-border/70 bg-surface p-5 text-left shadow-xs transition-all hover:border-brand/45 hover:shadow-sm"
              >
                <h2 className="font-brand text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-brand">
                  {post.title}
                </h2>
                {post.digest && (
                  <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {post.digest}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs text-muted-foreground">
                  <UserAvatar
                    userId={post.createBy}
                    initials={initials}
                    className="size-6 shrink-0"
                    fallbackClassName="text-[10px]"
                  />
                  <span className="font-medium text-foreground">{author}</span>
                  <span className="tabular-nums text-muted-foreground/75">
                    {post.createTime}
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-background/80 px-2.5 py-0.5 tabular-nums ring-1 ring-border/50">
                    <Eye className="size-3 text-muted-foreground" />
                    {post.viewCount}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* 游标无限加载 + 手动兜底按钮 */}
      {records.length > 0 && (
        <LoadMoreTrigger
          hasMore={hasMore}
          loading={loadingMore}
          error={error}
          onLoadMore={loadMore}
          label="加载更多帖子"
          endLabel="已经到底啦"
          className="mt-2"
        />
      )}
    </Container>
  );
}

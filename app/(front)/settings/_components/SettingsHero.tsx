"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Mail } from "lucide-react";
import { toast } from "sonner";
import { JokerBoxMark } from "@/components/JokerBoxMark";
import { UserAvatar } from "@/components/UserAvatar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { useUser } from "@/hooks/useUser";
import { notifyApiError } from "@/lib/api";
import { uploadAvatar } from "@/lib/api/avatar";
import { cn } from "@/lib/utils";

const MAX_SIZE = 5 * 1024 * 1024;

const OBSIDIAN_SHEEN = {
  backgroundImage:
    "radial-gradient(120% 95% at 8% 0%, color-mix(in oklab, var(--brand) 20%, transparent), transparent 62%)",
};

// 个人设置曜石身份铭牌（方案 A）：
// 内聚头像点选/预览/上传（image/* 且 ≤5MB，成功后 uploadAvatar 广播 avatar_change 同步全站）。
export function SettingsHero() {
  const { user } = useUser();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const preview = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  if (!user) {
    return (
      <section
        className={cn(
          OBSIDIAN_INK_VARS,
          "relative overflow-hidden rounded-2xl border border-(--ink-line) bg-(--ink) p-6 shadow-lg",
        )}
        style={OBSIDIAN_SHEEN}
      >
        <div className="flex items-center gap-4">
          <Skeleton className="size-20 shrink-0 rounded-full bg-white/10" />
          <div className="space-y-2.5">
            <Skeleton className="h-6 w-36 rounded-lg bg-white/12" />
            <Skeleton className="h-3.5 w-24 rounded bg-white/8" />
            <Skeleton className="h-3.5 w-52 max-w-full rounded bg-white/8" />
          </div>
        </div>
      </section>
    );
  }

  const displayName = user.nickname || user.username;
  const initials = displayName.slice(0, 2).toUpperCase();

  function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = ""; // 允许重选同一文件
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("请选择图片文件");
      return;
    }
    if (f.size > MAX_SIZE) {
      toast.error("图片不能超过 5MB");
      return;
    }
    setFile(f);
  }

  async function handleConfirm() {
    if (!file) return;
    setUploading(true);
    try {
      await uploadAvatar(file);
      toast.success("头像已更新");
      setFile(null);
    } catch (err) {
      notifyApiError(err, "上传失败");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section
      className={cn(
        OBSIDIAN_INK_VARS,
        "relative overflow-hidden rounded-2xl border border-(--ink-line) bg-(--ink) p-6 text-(--ink-fg) shadow-lg",
      )}
      style={OBSIDIAN_SHEEN}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePick}
      />

      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            aria-label="更换头像"
            className="group relative shrink-0 rounded-full transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand) focus-visible:ring-offset-2 focus-visible:ring-offset-(--ink)"
          >
            {preview ? (
              <Avatar className="size-20 border-2 border-(--ink-brand) shadow-md">
                <AvatarImage src={preview} alt="新头像预览" />
                <AvatarFallback className="bg-white/10 text-lg font-semibold text-(--ink-fg)">
                  {initials}
                </AvatarFallback>
              </Avatar>
            ) : (
              <UserAvatar
                userId={user.userId}
                initials={initials}
                className="size-20 border-2 border-(--ink-brand)/55 bg-white/10 text-xl font-semibold text-(--ink-fg) shadow-md"
                fallbackClassName="bg-white/10 text-(--ink-fg)"
              />
            )}
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="size-5 text-white" />
            </span>
            {preview && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-medium whitespace-nowrap text-background shadow-sm">
                预览
              </span>
            )}
          </button>

          <div className="min-w-0">
            <h1 className="truncate font-brand text-2xl font-semibold tracking-tight text-(--ink-fg)">
              {displayName}
            </h1>
            <p className="mt-1 font-mono text-xs text-(--ink-muted)">
              @{user.username}
            </p>
            {user.mail && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-(--ink-muted)">
                <Mail className="size-3.5 shrink-0 text-(--ink-brand)" />
                <span className="truncate">{user.mail}</span>
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 sm:ml-auto">
          {file ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleConfirm}
                disabled={uploading}
                className="rounded-full bg-brand px-4 text-background hover:bg-brand/90"
              >
                {uploading ? "上传中…" : "确认上传"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setFile(null)}
                disabled={uploading}
                className="rounded-full border-white/18 bg-white/8 text-(--ink-fg) hover:bg-white/14 hover:text-(--ink-fg)"
              >
                取消
              </Button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/16 bg-white/8 px-3.5 text-xs font-medium text-(--ink-fg) transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand)/60"
            >
              <Camera className="size-3.5 text-(--ink-brand)" />
              更换头像
            </button>
          )}
        </div>
      </div>

      <JokerBoxMark
        variant="mono"
        className="pointer-events-none absolute -right-5 -bottom-6 size-32 text-white/[0.04]"
      />
    </section>
  );
}

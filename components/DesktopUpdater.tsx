"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import type { Update } from "@tauri-apps/plugin-updater";
import { JokerBoxMark } from "@/components/JokerBoxMark";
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
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { isTauri } from "@/lib/api/fetch";
import { cn } from "@/lib/utils";

// 桌面端自动更新（方案 A · 曜石精工；仅生产构建的 Tauri 环境生效）：
// 启动 3s 后静默拉取 Gitee releases 固定 tag「desktop」下的 latest.json，
// 有新版弹确认框 → 下载（进度 toast）→ 验签安装 → 重启生效。
export function DesktopUpdater() {
  const [update, setUpdate] = useState<Update | null>(null);
  const installing = useRef(false);
  // 点「立即更新」后 Update 对象挪到这里，弹窗关闭、下载进度走 toast。
  const updateRef = useRef<Update | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !isTauri()) return;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const { check } = await import("@tauri-apps/plugin-updater");
          const found = await check();
          if (found) setUpdate(found);
        } catch {
          // 静默：更新检查失败不影响正常使用
        }
      })();
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  async function handleUpdate() {
    const current = update;
    if (!current || installing.current) return;
    installing.current = true;
    updateRef.current = current;
    setUpdate(null); // 关闭弹窗，下载期间不遮挡应用
    let total = 0;
    let downloaded = 0;
    const toastId = toast.loading("正在下载更新…");
    try {
      await current.downloadAndInstall((event) => {
        if (event.event === "Started") {
          total = event.data.contentLength ?? 0;
        } else if (event.event === "Progress") {
          downloaded += event.data.chunkLength;
          if (total > 0) {
            const pct = Math.min(99, Math.round((downloaded / total) * 100));
            toast.loading(`正在下载更新… ${pct}%`, { id: toastId });
          }
        }
      });
    } catch {
      toast.error("更新失败，点击重试或下次启动时再试", { id: toastId });
      installing.current = false;
      setUpdate(updateRef.current); // 恢复弹窗以便重试
      return;
    }
    // Windows 上 downloadAndInstall 默认装完由 NSIS 安装器自动重启（restartAfterInstall），
    // 下面的提示和 relaunch 大概率走不到；relaunch 失败也不能误报「更新失败」。
    toast.success("更新已就绪，正在重启…", { id: toastId });
    try {
      const { relaunch } = await import("@tauri-apps/plugin-process");
      await relaunch();
    } catch {
      // 忽略：安装器会负责重启
    }
  }

  return (
    <AlertDialog
      open={!!update}
      onOpenChange={(open) => {
        // 点「以后再说」/空白处关闭：本次跳过，下次启动重新提示
        if (!open && !installing.current) setUpdate(null);
      }}
    >
      <AlertDialogContent
        className={cn(
          OBSIDIAN_INK_VARS,
          "gap-0 overflow-hidden rounded-2xl p-0 data-[size=default]:sm:max-w-[420px]",
        )}
      >
        <div
          className="flex items-center gap-3.5 border-b border-(--ink-line) bg-(--ink) px-5 py-4 text-left text-(--ink-fg)"
          style={{
            backgroundImage:
              "radial-gradient(120% 95% at 8% 0%, color-mix(in oklab, var(--brand) 16%, transparent), transparent 62%)",
          }}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/8">
            <JokerBoxMark className="size-5.5" />
          </span>
          <AlertDialogHeader className="block min-w-0 flex-1 space-y-0.5 text-left">
            <div className="flex items-center gap-2">
              <AlertDialogTitle className="text-base font-semibold text-(--ink-fg)">
                发现新版本
              </AlertDialogTitle>
              {update?.version && (
                <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-medium text-(--ink-brand)">
                  v{update.version}
                </span>
              )}
            </div>
            <p className="text-xs text-(--ink-muted)">Joker Box 桌面端更新</p>
          </AlertDialogHeader>
        </div>

        <div className="max-h-[45vh] overflow-y-auto bg-surface px-5 py-4">
          <AlertDialogDescription className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
            {update?.body || "包含功能更新与问题修复，建议立即更新。"}
          </AlertDialogDescription>
        </div>

        <AlertDialogFooter className="border-t border-border/60 bg-background/65 px-5 py-3">
          <AlertDialogCancel size="sm">以后再说</AlertDialogCancel>
          <AlertDialogAction size="sm" onClick={handleUpdate}>
            <Download className="size-3.5" />
            立即更新
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

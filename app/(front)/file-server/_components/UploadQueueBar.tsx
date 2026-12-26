"use client";

import { AlertCircle, CheckCircle2, Clock, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBytes } from "./fileMeta";

export interface UploadTask {
  id: string;
  name: string;
  size: number;
  status: "pending" | "uploading" | "done" | "error";
}

// 实际顺序上传队列条（随 uploadFiles 逐项更新状态；全部结束后可关闭）。
export function UploadQueueBar({
  tasks,
  onClose,
}: {
  tasks: UploadTask[];
  onClose: () => void;
}) {
  if (tasks.length === 0) return null;

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const errorCount = tasks.filter((t) => t.status === "error").length;
  const finished = tasks.every(
    (t) => t.status === "done" || t.status === "error",
  );

  return (
    <div className="border-t border-border/65 bg-surface px-4 py-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-medium text-foreground">
          {finished ? (
            errorCount > 0 ? (
              <AlertCircle className="size-3.5 text-warning" />
            ) : (
              <CheckCircle2 className="size-3.5 text-success" />
            )
          ) : (
            <Loader2 className="size-3.5 animate-spin text-brand" />
          )}
          <span>
            {finished
              ? errorCount > 0
                ? `上传完成：成功 ${doneCount}，失败 ${errorCount}`
                : `已上传 ${doneCount} 个文件`
              : `上传队列（${doneCount} / ${tasks.length} 完成）`}
          </span>
        </div>
        {finished && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="关闭上传队列"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div className="mt-2 grid max-h-28 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
        {tasks.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2.5 rounded-lg border border-border/60 bg-background/70 px-3 py-1.5"
          >
            {t.status === "done" ? (
              <CheckCircle2 className="size-3.5 shrink-0 text-success" />
            ) : t.status === "error" ? (
              <AlertCircle className="size-3.5 shrink-0 text-error" />
            ) : t.status === "uploading" ? (
              <Loader2 className="size-3.5 shrink-0 animate-spin text-brand" />
            ) : (
              <Clock className="size-3.5 shrink-0 text-muted-foreground" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate font-medium text-foreground" title={t.name}>
                  {t.name}
                </span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {formatBytes(t.size)}
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-border/60">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    t.status === "done"
                      ? "w-full bg-success"
                      : t.status === "error"
                        ? "w-full bg-error"
                        : t.status === "uploading"
                          ? "w-2/3 animate-pulse bg-brand"
                          : "w-0 bg-muted-foreground/30",
                  )}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

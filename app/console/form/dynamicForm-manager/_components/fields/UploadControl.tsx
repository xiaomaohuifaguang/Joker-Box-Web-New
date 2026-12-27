"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Download, Loader2, Paperclip, Trash2, UploadCloud } from "lucide-react";
import { notifyApiError } from "@/lib/api";
import { downloadDynamicFormFile, uploadDynamicFormFile } from "@/lib/api/dynamicFormFile";
import { cn } from "@/lib/utils";
import type { FileInfo } from "@/types";
import type { FieldControlProps } from "./registry";

// UPLOAD 控件：上传块（虚线点击/拖拽区，占满 span 宽）+ 附件网格（sm 起两列多排）。
// 值存 FileInfo（单）/ FileInfo[]（多，max 控数量）。类型/大小限制由后端接口统一控制。
export function UploadControl({ field, value, onChange, disabled }: FieldControlProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const max = field.max ?? 1;
  const files: FileInfo[] = Array.isArray(value)
    ? (value as FileInfo[])
    : value && typeof value === "object" && "id" in (value as FileInfo)
      ? [value as FileInfo]
      : [];
  const canAdd = files.length < max;

  async function uploadFiles(picked: File[]) {
    if (!picked.length) return;
    const room = max - files.length;
    const toUpload = picked.slice(0, room);
    if (picked.length > room) toast.error(`最多上传 ${max} 个文件`);
    if (!toUpload.length) return;
    setUploading(true);
    const uploaded: FileInfo[] = [];
    try {
      for (const f of toUpload) uploaded.push(await uploadDynamicFormFile(f));
    } catch (err) {
      notifyApiError(err, "上传失败");
    } finally {
      if (uploaded.length > 0) {
        const next = [...files, ...uploaded];
        onChange(max === 1 ? next[0] : next);
      }
      setUploading(false);
    }
  }

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    void uploadFiles(picked);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (disabled || !canAdd || uploading) return;
    void uploadFiles(Array.from(e.dataTransfer.files ?? []));
  }

  function remove(id: string) {
    const next = files.filter((f) => f.id !== id);
    onChange(max === 1 ? (next[0] ?? null) : next);
  }

  return (
    <div className="flex w-full flex-col gap-2.5">
      {/* 上传块 */}
      {!disabled && canAdd && (
        <>
          <input ref={inputRef} type="file" multiple={max > 1} className="hidden" onChange={onPick} />
          <button
            data-df-control="block"
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={cn(
              "flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border/80 bg-background/50 px-4 py-4 text-muted-foreground transition-colors",
              dragOver ? "border-brand bg-accent/50" : "hover:border-brand/55 hover:bg-accent/35",
              uploading && "pointer-events-none opacity-70",
            )}
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin text-brand" />
            ) : (
              <UploadCloud className="size-4 text-brand" />
            )}
            <span className="text-xs">
              {uploading
                ? "上传中…"
                : max > 1
                  ? `点击或拖拽上传文件（${files.length}/${max}）`
                  : "点击或拖拽上传文件"}
            </span>
          </button>
        </>
      )}

      {/* 只读空态 */}
      {disabled && files.length === 0 && (
        <div data-df-control="input" className="py-1.5 text-sm text-muted-foreground">
          暂无附件
        </div>
      )}

      {/* 附件网格：一列，sm 起两列多排 */}
      {files.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {files.map((f) => (
            <div
              key={f.id}
              className="flex min-w-0 items-center gap-2 rounded-lg border border-border/65 bg-background/70 px-3 py-2 text-xs"
            >
              <Paperclip className="size-3.5 shrink-0 text-brand" />
              <button
                type="button"
                title={`下载 ${f.filename || f.id}`}
                onClick={() =>
                  downloadDynamicFormFile(f.id, f.filename || f.id).catch(() => toast.error("下载失败"))
                }
                className="min-w-0 flex-1 truncate text-left font-medium text-foreground hover:text-brand hover:underline"
              >
                {f.filename || f.id}
              </button>
              <button
                type="button"
                aria-label={`下载 ${f.filename || f.id}`}
                onClick={() =>
                  downloadDynamicFormFile(f.id, f.filename || f.id).catch(() => toast.error("下载失败"))
                }
                className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <Download className="size-3.5" />
              </button>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => remove(f.id)}
                  className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-destructive"
                  aria-label="删除"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

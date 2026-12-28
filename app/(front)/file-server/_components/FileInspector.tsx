"use client";

import { Download, FolderOpen, Info, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FileItem } from "@/types";
import {
  formatBytes,
  formatMimeLabel,
  TypedFileBadge,
  type DirectoryStats,
} from "./fileMeta";

// 右侧文件属性检视栏（方案 C1）：
// 选中条目展示完整文件名、类型、真实时间与大小及快捷操作；未选中展示本目录真实体积构成。
export function FileInspector({
  selectedItem,
  currentName,
  stats,
  canRename = true,
  canDelete = true,
  onOpen,
  onDownload,
  onRename,
  onDelete,
}: {
  selectedItem: FileItem | null;
  currentName: string;
  stats: DirectoryStats;
  canRename?: boolean;
  canDelete?: boolean;
  onOpen: (item: FileItem) => void;
  onDownload: (item: FileItem) => void;
  onRename: (item: FileItem) => void;
  onDelete: (item: FileItem) => void;
}) {
  return (
    <aside className="hidden w-72 shrink-0 flex-col border-l border-border/70 bg-surface p-5 lg:flex">
      {selectedItem ? (
        <div className="flex flex-1 flex-col">
          <div className="flex flex-col items-center border-b border-border/55 pb-5 text-center">
            <TypedFileBadge item={selectedItem} size="lg" />
            <h2 className="mt-3 break-all text-sm font-semibold leading-snug text-foreground">
              {selectedItem.filename}
            </h2>
            <span className="mt-1.5 rounded-full bg-background px-2.5 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border/55">
              {formatMimeLabel(selectedItem)}
            </span>
          </div>

          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="shrink-0 text-muted-foreground">所在位置</dt>
              <dd className="truncate font-medium text-foreground">
                {currentName}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="shrink-0 text-muted-foreground">文件大小</dt>
              <dd className="font-mono text-foreground tabular-nums">
                {selectedItem.type === "folder"
                  ? "目录"
                  : formatBytes(selectedItem.size)}
              </dd>
            </div>
            {selectedItem.createTime && (
              <div className="flex justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">创建时间</dt>
                <dd className="font-mono text-[11px] text-foreground/85 tabular-nums">
                  {selectedItem.createTime.slice(0, 16)}
                </dd>
              </div>
            )}
            {selectedItem.updateTime && (
              <div className="flex justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">修改时间</dt>
                <dd className="font-mono text-[11px] text-foreground/85 tabular-nums">
                  {selectedItem.updateTime.slice(0, 16)}
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-auto space-y-2 pt-6">
            {selectedItem.type === "folder" ? (
              <Button
                type="button"
                size="sm"
                className="w-full rounded-lg"
                onClick={() => onOpen(selectedItem)}
              >
                <FolderOpen className="size-4" />
                打开文件夹
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                className="w-full rounded-lg"
                onClick={() => onDownload(selectedItem)}
              >
                <Download className="size-4" />
                下载文件
              </Button>
            )}
            {(canRename || canDelete) && (
              <div
                className={cn(
                  "grid gap-2",
                  canRename && canDelete ? "grid-cols-2" : "grid-cols-1",
                )}
              >
                {canRename && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-lg bg-background text-xs"
                    onClick={() => onRename(selectedItem)}
                  >
                    <Pencil className="size-3.5" />
                    重命名
                  </Button>
                )}
                {canDelete && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-lg bg-background text-xs text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                    onClick={() => onDelete(selectedItem)}
                  >
                    <Trash2 className="size-3.5" />
                    删除
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Info className="size-4 text-brand" />
            <span>当前目录概览</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
            单击任意文件或文件夹查看完整属性与快捷操作。
          </p>

          <div className="mt-5 rounded-xl border border-border/60 bg-background/60 p-3.5">
            <div className="text-[11px] text-muted-foreground">本目录合计体积</div>
            <div className="mt-1 font-brand text-xl font-semibold text-foreground tabular-nums">
              {formatBytes(stats.totalBytes)}
            </div>
            {stats.breakdown.length > 0 && (
              <>
                <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-border/50">
                  {stats.breakdown.map((seg) => (
                    <span
                      key={seg.key}
                      className={seg.barClass}
                      style={{ width: `${seg.ratio}%` }}
                    />
                  ))}
                </div>
                <ul className="mt-3 space-y-1.5 text-[11px]">
                  {stats.breakdown.map((seg) => (
                    <li key={seg.key} className="flex items-center gap-2">
                      <span
                        className={cn("size-2 shrink-0 rounded-full", seg.barClass)}
                      />
                      <span className="text-muted-foreground">{seg.label}</span>
                      <span className="ml-auto font-mono text-foreground tabular-nums">
                        {formatBytes(seg.bytes)}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

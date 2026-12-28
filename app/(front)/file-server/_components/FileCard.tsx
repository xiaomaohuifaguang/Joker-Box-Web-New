"use client";

import {
  ChevronRight,
  Download,
  FolderOpen,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";
import type { FileItem } from "@/types";
import { FileMenuItems } from "./FileMenuItems";
import { extOf, formatBytes, TypedFileBadge } from "./fileMeta";

// 横向宽卡（方案 C1）：
// 单击选中（联动右侧检视栏）；双击文件夹打开 / 双击文件下载；悬停或聚焦浮现快捷操作；右键出菜单。
export function FileCard({
  item,
  selected,
  canRename = true,
  canDelete = true,
  onSelect,
  onOpen,
  onRename,
  onDelete,
  onDownload,
}: {
  item: FileItem;
  selected: boolean;
  canRename?: boolean;
  canDelete?: boolean;
  onSelect: () => void;
  onOpen: () => void;
  onRename: () => void;
  onDelete: () => void;
  onDownload: () => void;
}) {
  const isFolder = item.type === "folder";

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          role="button"
          tabIndex={0}
          aria-pressed={selected}
          onClick={onSelect}
          onDoubleClick={isFolder ? onOpen : onDownload}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (isFolder) onOpen();
              else onDownload();
            } else if (e.key === " ") {
              e.preventDefault();
              onSelect();
            }
          }}
          className={cn(
            "group relative flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
            selected
              ? "border-brand/60 bg-brand/8 shadow-xs ring-1 ring-brand/25"
              : "border-border/70 bg-surface hover:border-brand/40",
          )}
        >
          <TypedFileBadge item={item} size="md" />
          <div className="min-w-0 flex-1">
            <div
              className="truncate text-[13px] font-medium text-foreground"
              title={item.filename}
            >
              {item.filename}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground tabular-nums">
              {isFolder ? (
                <span>{(item.updateTime ?? "").slice(0, 10) || "文件夹"}</span>
              ) : (
                <>
                  <span>{formatBytes(item.size)}</span>
                  <span className="rounded bg-background px-1 py-px font-mono text-[10px] ring-1 ring-border/55">
                    {extOf(item)}
                  </span>
                </>
              )}
            </div>
          </div>

          {isFolder && (
            <ChevronRight className="size-4 shrink-0 text-muted-foreground/45 transition-transform group-hover:translate-x-0.5 group-hover:opacity-0" />
          )}

          {/* 悬停/聚焦快捷操作（阻止冒泡避免触发选中或双击打开） */}
          <div
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            className="absolute right-2 flex items-center gap-0.5 rounded-lg border border-border/60 bg-background/95 p-0.5 opacity-0 shadow-2xs backdrop-blur-sm transition-opacity focus-within:opacity-100 group-hover:opacity-100"
          >
            <Button
              variant="ghost"
              size="icon"
              className="size-6 rounded-md"
              onClick={isFolder ? onOpen : onDownload}
              aria-label={isFolder ? "打开" : "下载"}
              title={isFolder ? "打开" : "下载"}
            >
              {isFolder ? (
                <FolderOpen className="size-3" />
              ) : (
                <Download className="size-3" />
              )}
            </Button>
            {canRename && (
              <Button
                variant="ghost"
                size="icon"
                className="size-6 rounded-md"
                onClick={onRename}
                aria-label="重命名"
                title="重命名"
              >
                <Pencil className="size-3" />
              </Button>
            )}
            {canDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="size-6 rounded-md text-muted-foreground hover:text-destructive"
                onClick={onDelete}
                aria-label="删除"
                title="删除"
              >
                <Trash2 className="size-3" />
              </Button>
            )}
          </div>
        </div>
      </ContextMenuTrigger>
      <FileMenuItems
        item={item}
        canRename={canRename}
        canDelete={canDelete}
        onOpen={onOpen}
        onRename={onRename}
        onDelete={onDelete}
        onDownload={onDownload}
      />
    </ContextMenu>
  );
}

"use client";

import { Download, FolderOpen, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { FileItem } from "@/types";
import { FileMenuItems } from "./FileMenuItems";
import { extOf, formatBytes, TypedFileBadge } from "./fileMeta";

// 列表视图行（方案 C1）：
// 单击选中联动检视栏；双击文件夹打开 / 双击文件下载；悬停显示操作；右键出菜单。
export function FileRow({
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
        <TableRow
          aria-selected={selected}
          onClick={onSelect}
          onDoubleClick={isFolder ? onOpen : onDownload}
          className={cn(
            "group cursor-pointer",
            selected && "bg-brand/8 hover:bg-brand/10",
          )}
        >
          <TableCell className="pl-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <TypedFileBadge item={item} size="sm" />
              <span
                className="truncate font-medium text-foreground"
                title={item.filename}
              >
                {item.filename}
              </span>
            </div>
          </TableCell>
          <TableCell className="text-xs text-muted-foreground">
            {extOf(item)}
          </TableCell>
          <TableCell className="text-xs text-muted-foreground tabular-nums">
            {isFolder ? "—" : formatBytes(item.size)}
          </TableCell>
          <TableCell className="text-xs text-muted-foreground tabular-nums">
            {(item.updateTime ?? "").slice(0, 16) || "—"}
          </TableCell>
          <TableCell className="pr-4 text-right">
            <div
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="inline-flex items-center justify-end gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100"
            >
              <Button
                variant="ghost"
                size="icon"
                className="size-7 rounded-md"
                onClick={isFolder ? onOpen : onDownload}
                aria-label={isFolder ? "打开" : "下载"}
                title={isFolder ? "打开" : "下载"}
              >
                {isFolder ? (
                  <FolderOpen className="size-3.5" />
                ) : (
                  <Download className="size-3.5" />
                )}
              </Button>
              {canRename && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 rounded-md"
                  onClick={onRename}
                  aria-label="重命名"
                  title="重命名"
                >
                  <Pencil className="size-3.5" />
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 rounded-md text-muted-foreground hover:text-destructive"
                  onClick={onDelete}
                  aria-label="删除"
                  title="删除"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          </TableCell>
        </TableRow>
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

import {
  File,
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileText,
  FileVideo,
  Folder,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { FileItem } from "@/types";

export type FileCategory =
  | "all"
  | "folder"
  | "image"
  | "doc"
  | "archive"
  | "media"
  | "other";

export const CATEGORY_OPTIONS: { id: FileCategory; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "folder", label: "文件夹" },
  { id: "image", label: "图片" },
  { id: "doc", label: "文档" },
  { id: "archive", label: "压缩包" },
  { id: "media", label: "音视频" },
  { id: "other", label: "其他" },
];

export interface DirectoryStats {
  folderCount: number;
  fileCount: number;
  totalBytes: number;
  breakdown: {
    key: Exclude<FileCategory, "all" | "folder">;
    label: string;
    bytes: number;
    ratio: number;
    barClass: string;
  }[];
}

// 格式化字节数（对 null/undefined 兜底为 0 B）。
export function formatBytes(n?: number | null): string {
  const bytes = n ?? 0;
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

// 提取简洁扩展名微签。
export function extOf(item: FileItem): string {
  if (item.type === "folder") return "目录";
  const name = item.filename ?? "";
  const idx = name.lastIndexOf(".");
  if (idx < 0 || idx === name.length - 1) return "文件";
  return name.slice(idx + 1).toUpperCase().slice(0, 6);
}

// 将 contentType 转成人类可读的中文类型描述。
export function formatMimeLabel(item: FileItem): string {
  if (item.type === "folder") return "文件夹";
  const ct = (item.contentType ?? "").toLowerCase();
  if (ct.startsWith("image/svg")) return "SVG 矢量图";
  if (ct.startsWith("image/")) return `${extOf(item)} 图片`;
  if (ct.includes("pdf")) return "PDF 文档";
  if (ct.includes("word")) return "Word 文档";
  if (ct.includes("excel") || ct.includes("spreadsheet")) return "Excel 表格";
  if (ct.includes("presentation") || ct.includes("powerpoint")) return "PPT 演示文稿";
  if (
    ct.includes("zip") ||
    ct.includes("compressed") ||
    ct.includes("tar") ||
    ct.includes("rar") ||
    ct.includes("7z")
  ) {
    return `${extOf(item)} 压缩包`;
  }
  if (ct.startsWith("video/")) return `${extOf(item)} 视频`;
  if (ct.startsWith("audio/")) return `${extOf(item)} 音频`;
  if (ct.includes("json")) return "JSON 数据";
  if (ct.includes("xml")) return "XML 文档";
  if (ct.startsWith("text/")) return "文本文件";
  return item.contentType || "通用文件";
}

export function getFileCategory(item: FileItem): Exclude<FileCategory, "all"> {
  if (item.type === "folder") return "folder";
  const ct = (item.contentType ?? "").toLowerCase();
  if (ct.startsWith("image/")) return "image";
  if (
    ct.includes("pdf") ||
    ct.includes("word") ||
    ct.includes("excel") ||
    ct.includes("spreadsheet") ||
    ct.includes("presentation") ||
    ct.includes("powerpoint") ||
    ct.startsWith("text/") ||
    ct.includes("json") ||
    ct.includes("xml")
  ) {
    return "doc";
  }
  if (
    ct.includes("zip") ||
    ct.includes("compressed") ||
    ct.includes("tar") ||
    ct.includes("rar") ||
    ct.includes("7z")
  ) {
    return "archive";
  }
  if (ct.startsWith("video/") || ct.startsWith("audio/")) return "media";
  return "other";
}

export function getCategoryCounts(
  items: FileItem[],
): Record<FileCategory, number> {
  const counts: Record<FileCategory, number> = {
    all: items.length,
    folder: 0,
    image: 0,
    doc: 0,
    archive: 0,
    media: 0,
    other: 0,
  };
  for (const item of items) {
    counts[getFileCategory(item)] += 1;
  }
  return counts;
}

export function getDirectoryStats(items: FileItem[]): DirectoryStats {
  let folderCount = 0;
  let fileCount = 0;
  let totalBytes = 0;
  const sums: Record<Exclude<FileCategory, "all" | "folder">, number> = {
    image: 0,
    doc: 0,
    archive: 0,
    media: 0,
    other: 0,
  };

  for (const item of items) {
    if (item.type === "folder") {
      folderCount += 1;
      continue;
    }
    fileCount += 1;
    const size = item.size ?? 0;
    totalBytes += size;
    const cat = getFileCategory(item);
    if (cat !== "folder") sums[cat] += size;
  }

  const meta: {
    key: Exclude<FileCategory, "all" | "folder">;
    label: string;
    barClass: string;
  }[] = [
    { key: "media", label: "音视频", barClass: "bg-brand-2" },
    { key: "archive", label: "压缩包", barClass: "bg-warning" },
    { key: "image", label: "图片", barClass: "bg-success" },
    { key: "doc", label: "文档", barClass: "bg-info" },
    { key: "other", label: "其他", barClass: "bg-muted-foreground/50" },
  ];

  const breakdown = meta
    .filter((m) => sums[m.key] > 0)
    .map((m) => ({
      ...m,
      bytes: sums[m.key],
      ratio:
        totalBytes > 0
          ? Math.max(4, Math.round((sums[m.key] / totalBytes) * 100))
          : 0,
    }));

  return { folderCount, fileCount, totalBytes, breakdown };
}

// 按文件类型映射主题语义色徽标（自动适配 11 套主题与深浅色）。
export function TypedFileBadge({
  item,
  size = "md",
  className,
}: {
  item: FileItem;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const boxCls =
    size === "sm"
      ? "size-8 rounded-lg"
      : size === "lg"
        ? "size-14 rounded-2xl"
        : "size-10 rounded-xl";
  const iconCls = size === "sm" ? "size-4" : size === "lg" ? "size-7" : "size-5";

  if (item.type === "folder") {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-brand/12 text-brand ring-1 ring-brand/22",
          boxCls,
          className,
        )}
      >
        <Folder className={cn(iconCls, "fill-brand/22")} />
      </span>
    );
  }

  const ct = (item.contentType ?? "").toLowerCase();
  if (ct.startsWith("image/")) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-success/12 text-success ring-1 ring-success/20",
          boxCls,
          className,
        )}
      >
        <FileImage className={iconCls} />
      </span>
    );
  }
  if (
    ct.includes("pdf") ||
    ct.includes("word") ||
    ct.includes("excel") ||
    ct.includes("spreadsheet") ||
    ct.includes("presentation") ||
    ct.includes("powerpoint")
  ) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-info/12 text-info ring-1 ring-info/20",
          boxCls,
          className,
        )}
      >
        <FileText className={iconCls} />
      </span>
    );
  }
  if (
    ct.includes("zip") ||
    ct.includes("compressed") ||
    ct.includes("tar") ||
    ct.includes("rar") ||
    ct.includes("7z")
  ) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-warning/14 text-warning ring-1 ring-warning/25",
          boxCls,
          className,
        )}
      >
        <FileArchive className={iconCls} />
      </span>
    );
  }
  if (ct.startsWith("video/")) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-brand-2/14 text-brand-2 ring-1 ring-brand-2/25",
          boxCls,
          className,
        )}
      >
        <FileVideo className={iconCls} />
      </span>
    );
  }
  if (ct.startsWith("audio/")) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-brand-2/12 text-brand-2 ring-1 ring-brand-2/20",
          boxCls,
          className,
        )}
      >
        <FileAudio className={iconCls} />
      </span>
    );
  }
  if (
    ct.includes("json") ||
    ct.includes("xml") ||
    ct.includes("javascript") ||
    ct.startsWith("text/")
  ) {
    return (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-info/10 text-info ring-1 ring-info/18",
          boxCls,
          className,
        )}
      >
        <FileCode2 className={iconCls} />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center bg-foreground/[0.06] text-muted-foreground ring-1 ring-border/60",
        boxCls,
        className,
      )}
    >
      <File className={iconCls} />
    </span>
  );
}

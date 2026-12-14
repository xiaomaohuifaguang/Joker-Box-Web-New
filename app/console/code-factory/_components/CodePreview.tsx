"use client";

import { useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import {
  Check,
  Copy,
  FileCode2,
  FileText,
  FolderOpen,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AiMarkdown } from "@/components/ai-chat/AiMarkdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import {
  SIDE_LABELS,
  getLanguageExtensions,
  isMarkdownNode,
  type IndexedTreeFile,
} from "./files";

interface CodePreviewProps {
  openFiles: IndexedTreeFile[];
  activePath: string;
  onSelectPath: (path: string) => void;
  onClosePath: (path: string) => void;
  onCloseAll: () => void;
  /** 存在 README 时提供一键打开快捷按钮 */
  readmePath?: string | null;
  onOpenFile: (path: string) => void;
}

// 右侧 IDE 预览区：
// 1) 仅展示已点击打开的标签页，支持单标签关闭（含中键关闭）与一键关闭全部；
// 2) 复制路径 / 复制代码放在标签栏下方的文件工具条，避免打开多文件时挤压标签布局。
export function CodePreview({
  openFiles,
  activePath,
  onSelectPath,
  onClosePath,
  onCloseAll,
  readmePath,
  onOpenFile,
}: CodePreviewProps) {
  const { scheme } = useTheme();
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);

  if (openFiles.length === 0) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center rounded-lg border bg-card p-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderOpen />
            </EmptyMedia>
            <EmptyTitle>未打开文件</EmptyTitle>
            <EmptyDescription>
              点击左侧目录树中的任意文件即可在此打开预览。
            </EmptyDescription>
          </EmptyHeader>
          {readmePath && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenFile(readmePath)}
            >
              <FileText className="size-3.5" />
              打开 README.md
            </Button>
          )}
        </Empty>
      </div>
    );
  }

  const active =
    openFiles.find((item) => item.key === activePath) ?? openFiles[0];
  const code = active.node.content ?? "";
  const isCodeCopied = copiedCodeKey === active.key;
  const isPathCopied = copiedPath === active.key;

  async function copyContent() {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeKey(active.key);
      setTimeout(() => {
        setCopiedCodeKey((cur) => (cur === active.key ? null : cur));
      }, 1500);
      toast.success("已复制代码");
    } catch {
      toast.error("复制失败");
    }
  }

  async function copyPath() {
    if (!active.node.path) return;
    try {
      await navigator.clipboard.writeText(active.node.path);
      setCopiedPath(active.key);
      setTimeout(() => {
        setCopiedPath((cur) => (cur === active.key ? null : cur));
      }, 1500);
      toast.success("已复制路径");
    } catch {
      toast.error("复制失败");
    }
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border bg-card">
      {/* Row 1：纯净可关闭标签栏 */}
      <div className="flex items-stretch border-b bg-muted/20">
        <div
          role="tablist"
          aria-label="已打开文件"
          className="flex min-w-0 flex-1 items-stretch overflow-x-auto"
        >
          {openFiles.map((item) => {
            const isActive = item.key === active.key;
            return (
              <div
                key={item.key}
                role="tab"
                tabIndex={0}
                aria-selected={isActive}
                title={item.node.path || item.node.name}
                onClick={() => onSelectPath(item.key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectPath(item.key);
                  }
                }}
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    onClosePath(item.key);
                  }
                }}
                className={cn(
                  "group flex shrink-0 cursor-pointer items-center gap-1.5 border-r border-b-2 px-3 py-2 text-xs transition-colors select-none",
                  isActive
                    ? "border-b-primary bg-background font-medium text-foreground"
                    : "border-b-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                {isMarkdownNode(item.node) ? (
                  <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                ) : (
                  <FileCode2 className="size-3.5 shrink-0 text-muted-foreground" />
                )}
                <span className="whitespace-nowrap font-mono">
                  {item.node.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClosePath(item.key);
                  }}
                  aria-label={`关闭 ${item.node.name}`}
                  title="关闭"
                  className={cn(
                    "ml-0.5 rounded p-0.5 text-muted-foreground transition-opacity hover:bg-accent hover:text-foreground",
                    isActive
                      ? "opacity-70 hover:opacity-100"
                      : "opacity-0 group-hover:opacity-70 hover:opacity-100",
                  )}
                >
                  <X className="size-3" />
                </button>
              </div>
            );
          })}
        </div>

        {openFiles.length > 1 && (
          <div className="flex shrink-0 items-center border-l px-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={onCloseAll}
              title="关闭全部标签"
            >
              关闭全部
            </Button>
          </div>
        )}
      </div>

      {/* Row 2：文件路径、语言标识与复制操作条（固定布局，不受上方打开标签数影响） */}
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/30 px-3 py-1.5 text-xs">
        <span
          title={active.node.path || active.node.name}
          className="min-w-0 flex-1 truncate font-mono text-muted-foreground"
        >
          {active.node.path || active.node.name}
        </span>

        <div className="flex shrink-0 items-center gap-1.5">
          <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
            {SIDE_LABELS[active.side]}
          </Badge>
          {active.node.language && (
            <Badge
              variant="outline"
              className="px-1.5 py-0 font-mono text-[10px] uppercase"
            >
              {active.node.language}
            </Badge>
          )}
          {active.node.path && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={copyPath}
            >
              {isPathCopied ? (
                <Check className="size-3.5" />
              ) : (
                <Copy className="size-3.5" />
              )}
              复制路径
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1 px-2.5 text-xs"
            onClick={copyContent}
          >
            {isCodeCopied ? (
              <Check className="size-3.5" />
            ) : (
              <Copy className="size-3.5" />
            )}
            {isCodeCopied ? "已复制" : "复制代码"}
          </Button>
        </div>
      </div>

      {/* Row 3：代码 / Markdown 预览主体 */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {isMarkdownNode(active.node) ? (
          <div className="h-full overflow-auto p-4">
            <AiMarkdown content={code} />
          </div>
        ) : (
          /* key 切文件时重挂载编辑器，语言扩展随文件类型切换。
             className=h-full 给外层容器定高——@uiw/react-codemirror 的 height 只作用于 .cm-editor，
             容器本身默认 height:auto，不定高会导致编辑器随内容撑高、内部滚动失效 */
          <CodeMirror
            key={active.key}
            className="h-full"
            value={code}
            readOnly
            extensions={getLanguageExtensions(active.node.language)}
            theme={scheme === "dark" ? "dark" : "light"}
            height="100%"
          />
        )}
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import type { CodeGenSide, GeneratedTreeNode } from "@/types";
import {
  collectDirKeys,
  flattenTreeFiles,
  getNodeKey,
  isMarkdownNode,
} from "./files";

interface FileTreeProps {
  backendTree: GeneratedTreeNode[];
  frontendTree: GeneratedTreeNode[];
  activeSide: CodeGenSide;
  onSideChange: (side: CodeGenSide) => void;
  openPaths: string[];
  activePath: string;
  onOpenFile: (path: string) => void;
}

// 独立目录树面板：支持后端 / 前端目录树切换、折叠/展开、一键全展/全折，点击文件在右侧按需打开标签页。
export function FileTree({
  backendTree,
  frontendTree,
  activeSide,
  onSideChange,
  openPaths,
  activePath,
  onOpenFile,
}: FileTreeProps) {
  const currentTree = activeSide === "backend" ? backendTree : frontendTree;
  const backendCount = useMemo(
    () => flattenTreeFiles(backendTree).length,
    [backendTree],
  );
  const frontendCount = useMemo(
    () => flattenTreeFiles(frontendTree).length,
    [frontendTree],
  );

  const allDirKeys = useMemo(
    () => [...collectDirKeys(backendTree), ...collectDirKeys(frontendTree)],
    [backendTree, frontendTree],
  );
  const currentDirKeys = useMemo(
    () => collectDirKeys(currentTree),
    [currentTree],
  );

  const openSet = useMemo(() => new Set(openPaths), [openPaths]);

  // 每次新生成结果时重置为全展开（render 期内条件重置，避免 effect 同步 setState）。
  const treeSig = `${backendTree.length}:${frontendTree.length}:${allDirKeys.join("|")}`;
  const [prevSig, setPrevSig] = useState(treeSig);
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(allDirKeys),
  );
  if (prevSig !== treeSig) {
    setPrevSig(treeSig);
    setExpanded(new Set(allDirKeys));
  }

  function toggleDir(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function expandCurrent() {
    setExpanded((prev) => {
      const next = new Set(prev);
      for (const k of currentDirKeys) next.add(k);
      return next;
    });
  }

  function collapseCurrent() {
    setExpanded((prev) => {
      const next = new Set(prev);
      for (const k of currentDirKeys) next.delete(k);
      return next;
    });
  }

  function renderNodes(nodes: GeneratedTreeNode[], depth: number) {
    return nodes.map((node) => {
      const key = getNodeKey(node);
      if (node.type === "dir") {
        const isOpen = expanded.has(key);
        const children = node.children ?? [];
        return (
          <div key={key}>
            <button
              type="button"
              onClick={() => toggleDir(key)}
              title={node.path || node.name}
              style={{ paddingLeft: `${depth * 12 + 6}px` }}
              className="flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {isOpen ? (
                <ChevronDown className="size-3.5 shrink-0" />
              ) : (
                <ChevronRight className="size-3.5 shrink-0" />
              )}
              {isOpen ? (
                <FolderOpen className="size-3.5 shrink-0 text-amber-500/80 dark:text-amber-400/80" />
              ) : (
                <Folder className="size-3.5 shrink-0 text-amber-500/80 dark:text-amber-400/80" />
              )}
              <span className="min-w-0 flex-1 truncate font-mono">
                {node.name}
              </span>
            </button>
            {isOpen && children.length > 0 && (
              <div>{renderNodes(children, depth + 1)}</div>
            )}
          </div>
        );
      }

      const active = key === activePath;
      const opened = openSet.has(key);
      return (
        <button
          key={key}
          type="button"
          onClick={() => onOpenFile(key)}
          title={node.path || node.name}
          style={{ paddingLeft: `${depth * 12 + 22}px` }}
          className={cn(
            "flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-xs transition-colors hover:bg-accent",
            active && "bg-accent font-medium text-accent-foreground",
          )}
        >
          {isMarkdownNode(node) ? (
            <FileText className="size-3.5 shrink-0 text-muted-foreground" />
          ) : (
            <FileCode2 className="size-3.5 shrink-0 text-muted-foreground" />
          )}
          <span className="min-w-0 flex-1 truncate font-mono">{node.name}</span>
          {opened && (
            <span
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                active ? "bg-primary" : "bg-muted-foreground/50",
              )}
              title="已在右侧打开"
            />
          )}
        </button>
      );
    });
  }

  return (
    <aside className="flex min-h-0 w-full shrink-0 flex-col overflow-hidden rounded-lg border bg-card lg:w-72">
      {/* 顶栏：前后端目录切换 + 一键展开/折叠 */}
      <div className="flex items-center justify-between gap-2 border-b px-2.5 py-2">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={activeSide}
          onValueChange={(v) => {
            if (v === "backend" || v === "frontend") onSideChange(v);
          }}
          aria-label="切换代码目录树"
        >
          <ToggleGroupItem
            value="backend"
            className="h-7 gap-1 px-2 text-xs tabular-nums"
          >
            后端
            <span className="text-[11px] text-muted-foreground">
              {backendCount}
            </span>
          </ToggleGroupItem>
          <ToggleGroupItem
            value="frontend"
            className="h-7 gap-1 px-2 text-xs tabular-nums"
          >
            前端
            <span className="text-[11px] text-muted-foreground">
              {frontendCount}
            </span>
          </ToggleGroupItem>
        </ToggleGroup>

        {currentDirKeys.length > 0 && (
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={expandCurrent}
              aria-label="全部展开"
              title="全部展开"
            >
              <ChevronsUpDown className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={collapseCurrent}
              aria-label="全部折叠"
              title="全部折叠"
            >
              <ChevronsDownUp className="size-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* 目录树内容 */}
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {currentTree.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 px-4 py-12 text-center text-xs text-muted-foreground">
            {activeSide === "frontend" ? (
              <>
                <p className="font-medium text-foreground/80">暂无前端代码</p>
                <p>可在「生成选项」中开启「包含前端模板」</p>
              </>
            ) : (
              <p>暂无生成文件</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {renderNodes(currentTree, 0)}
          </div>
        )}
      </div>
    </aside>
  );
}

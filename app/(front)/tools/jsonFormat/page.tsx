"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import type { EditorView } from "@uiw/react-codemirror";
import {
  AlertCircle,
  ArrowDownAZ,
  Check,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Download,
  FileCode2,
  Hash,
  LocateFixed,
  Maximize2,
  Minimize2,
  Quote,
  Search,
  Trash2,
  Upload,
  Wand2,
  WrapText,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Container } from "@/components/Container";
import { RequirePermission } from "@/components/RequirePermission";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useActiveMenu } from "@/hooks/useActiveMenu";
import { saveBlob } from "@/lib/api/fetch";
import { cn } from "@/lib/utils";
import { PERMISSION_SCOPE } from "@/types";
import { JsonEditorPane } from "./_components/JsonEditorPane";
import {
  JsonTree,
  countJsonTreeMatches,
  type TreeExpandControl,
} from "./_components/JsonTree";
import {
  DEFAULT_SAMPLE,
  INDENT_OPTIONS,
  JSON_SAMPLES,
  computeJsonStats,
  escapeToJsonString,
  formatBytes,
  parseJsonDetailed,
  serializeNodeValue,
  sortKeysDeep,
  tryRepairJson,
  unescapeJsonString,
  type IndentOption,
  type SelectedJsonNode,
} from "./_components/jsonUtils";

export default function JsonFormatPage() {
  return (
    <RequirePermission>
      <JsonFormat />
    </RequirePermission>
  );
}

// 方案 B · 浮岛工作坊：杂志感页头 + 独立操作胶囊 + 双独立浮岛分栏 + 独立 JSONPath 状态坞。
function JsonFormat() {
  const activeMenu = useActiveMenu(PERMISSION_SCOPE.FRONT);
  const menuTitle = activeMenu?.name?.trim() || "JSON 格式化";
  const menuDesc =
    activeMenu?.description?.trim() ||
    "格式化、压缩、键排序、转义处理、非严格片段修复与 JSONPath 结构检视。";

  const editorViewRef = useRef<EditorView | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [value, setValue] = useState(DEFAULT_SAMPLE);
  const [indent, setIndent] = useState<IndentOption>(2);
  const [wordWrap, setWordWrap] = useState(true);
  const [copied, setCopied] = useState(false);
  const [mobilePane, setMobilePane] = useState<"editor" | "tree">("editor");
  const [treeSearch, setTreeSearch] = useState("");
  const [expandControl, setExpandControl] = useState<TreeExpandControl>({
    mode: "auto",
    version: 0,
  });
  const [selectedNode, setSelectedNode] = useState<SelectedJsonNode | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const { parsed, hasValue, error } = useMemo(() => parseJsonDetailed(value), [value]);
  const stats = useMemo(() => computeJsonStats(value, parsed, hasValue), [value, parsed, hasValue]);
  const matchCount = useMemo(
    () => (hasValue && treeSearch.trim() ? countJsonTreeMatches(parsed, treeSearch) : 0),
    [hasValue, parsed, treeSearch],
  );
  const autoExpandDepth = stats.nodeCount > 250 ? 2 : 6;
  const activeSelection = hasValue ? selectedNode : null;

  function applyValue(next: string) {
    setValue(next);
    setSelectedNode(null);
  }

  function handleFormat(nextIndent: IndentOption = indent) {
    if (!hasValue) {
      toast.error("JSON 无效，无法格式化");
      return;
    }
    setValue(JSON.stringify(parsed, null, nextIndent));
    toast.success("已格式化");
  }

  function handleIndentChange(nextIndent: IndentOption) {
    setIndent(nextIndent);
    if (hasValue) {
      setValue(JSON.stringify(parsed, null, nextIndent));
    }
  }

  function handleMinify() {
    if (!hasValue) {
      toast.error("JSON 无效，无法压缩");
      return;
    }
    setValue(JSON.stringify(parsed));
    toast.success("已压缩");
  }

  function handleSortKeys() {
    if (!hasValue) {
      toast.error("JSON 无效，无法排序键名");
      return;
    }
    setValue(JSON.stringify(sortKeysDeep(parsed), null, indent));
    setSelectedNode(null);
    toast.success("已按键名排序");
  }

  function handleUnescape() {
    const result = unescapeJsonString(value, indent);
    if (result === null) {
      toast.info("未检测到可去转义的 JSON 字符串");
      return;
    }
    applyValue(result);
    toast.success("已去转义");
  }

  function handleEscape() {
    if (!value.trim()) {
      toast.info("内容为空");
      return;
    }
    applyValue(escapeToJsonString(value));
    toast.success("已转义为字符串");
  }

  function handleRepair() {
    const fixed = tryRepairJson(value, indent);
    if (fixed === null) {
      toast.error("未能自动修复，请根据行列提示检查语法");
      return;
    }
    applyValue(fixed);
    toast.success("已修复并格式化");
  }

  function handleJumpToError() {
    const view = editorViewRef.current;
    if (!view || error?.offset === null || error?.offset === undefined) return;
    const pos = Math.min(error.offset, view.state.doc.length);
    view.dispatch({
      selection: { anchor: pos },
      scrollIntoView: true,
    });
    view.focus();
  }

  async function handleCopyAll() {
    if (!value) {
      toast.info("内容为空");
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
      toast.success("已复制");
    } catch {
      toast.error("复制失败，请手动复制");
    }
  }

  async function handleDownload() {
    if (!value.trim()) {
      toast.info("内容为空，无法下载");
      return;
    }
    const blob = new Blob([value], { type: "application/json;charset=utf-8" });
    await saveBlob(blob, "formatted.json");
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    applyValue(text);
    toast.success(`已导入 ${file.name}`);
  }

  function triggerTreeExpand(mode: "all" | "none") {
    setExpandControl((prev) => ({ mode, version: prev.version + 1 }));
  }

  async function copySelected(kind: "path" | "value") {
    if (!activeSelection) return;
    const text =
      kind === "path"
        ? activeSelection.path
        : serializeNodeValue(activeSelection.value, indent);
    try {
      await navigator.clipboard.writeText(text);
      toast.success(kind === "path" ? `已复制路径 ${activeSelection.path}` : "已复制节点值");
    } catch {
      toast.error("复制失败，请手动复制");
    }
  }

  const editorIsland = (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/65 bg-surface shadow-sm">
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 text-xs">
        <span className="font-medium text-foreground">输入编辑器</span>
        {error ? (
          <span className="font-mono text-destructive">
            {error.line !== null
              ? `第 ${error.line} 行 第 ${error.column ?? 1} 列`
              : "语法错误"}
          </span>
        ) : (
          <span className="font-mono text-muted-foreground tabular-nums">
            {stats.lines} 行 · {formatBytes(stats.bytes)}
          </span>
        )}
      </div>

      <JsonEditorPane
        value={value}
        wordWrap={wordWrap}
        onChange={setValue}
        onEditorReady={(view) => {
          editorViewRef.current = view;
        }}
        onLoadSample={() => applyValue(DEFAULT_SAMPLE)}
      />

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-destructive/25 bg-destructive/6 px-4 py-2 text-xs text-destructive">
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
            <span className="min-w-0 break-all">{error.message}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {error.offset !== null && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleJumpToError}
                className="rounded-full border-destructive/30 bg-surface text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <LocateFixed className="size-3" />
                定位
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleRepair}
              className="rounded-full border-destructive/30 bg-surface text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Wand2 className="size-3" />
              修复
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  const treeIsland = (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/65 bg-surface shadow-sm">
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 text-xs">
        <span className="shrink-0 font-medium text-foreground">结构树</span>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
          <div className="relative flex w-full max-w-52 items-center">
            <Search className="pointer-events-none absolute left-2.5 size-3 text-muted-foreground" />
            <input
              type="text"
              value={treeSearch}
              onChange={(e) => setTreeSearch(e.target.value)}
              disabled={!hasValue}
              placeholder="筛选键或值…"
              aria-label="筛选结构树中的键或值"
              className="h-7 w-full rounded-full border border-border/65 bg-background/70 pr-7 pl-7 text-xs outline-none placeholder:text-muted-foreground/75 focus:border-brand disabled:opacity-50"
            />
            {treeSearch && (
              <button
                type="button"
                aria-label="清空筛选"
                onClick={() => setTreeSearch("")}
                className="absolute right-2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {treeSearch.trim() && hasValue && (
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
              {matchCount} 处
            </span>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                disabled={!hasValue}
                onClick={() => triggerTreeExpand("all")}
                aria-label="全部展开"
                className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
              >
                <ChevronsUpDown className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>全部展开</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                disabled={!hasValue}
                onClick={() => triggerTreeExpand("none")}
                aria-label="全部折叠"
                className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
              >
                <ChevronsDownUp className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>全部折叠</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-4">
        {error ? (
          <div className="flex flex-col items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle className="size-4 shrink-0" />
              无法构建结构树
            </div>
            <p className="font-mono text-xs text-destructive/90">{error.message}</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {error.offset !== null && (
                <Button type="button" variant="outline" size="xs" onClick={handleJumpToError}>
                  <LocateFixed className="size-3" />
                  定位到第 {error.line} 行
                </Button>
              )}
              <Button type="button" variant="outline" size="xs" onClick={handleRepair}>
                <Wand2 className="size-3" />
                尝试修复
              </Button>
            </div>
          </div>
        ) : hasValue ? (
          <JsonTree
            data={parsed}
            searchQuery={treeSearch}
            expandControl={expandControl}
            autoExpandDepth={autoExpandDepth}
            indent={indent}
            selectedPath={activeSelection?.path ?? null}
            onSelectNode={setSelectedNode}
          />
        ) : (
          <div className="py-12 text-center text-sm text-muted-foreground">
            在左侧输入合法 JSON 后，这里将生成可检视的结构树。
          </div>
        )}
      </div>
    </div>
  );

  return (
    <Container className="flex max-w-[1440px] flex-1 flex-col gap-3.5 py-5 md:py-6">
      {/* 杂志感页头 + 状态胶囊 */}
      <header className="flex flex-wrap items-end justify-between gap-4 px-1">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-brand text-3xl font-normal tracking-tight text-foreground">
              {menuTitle}
            </h1>
            {error ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/12 px-2.5 py-0.5 text-xs font-medium text-destructive">
                <span className="size-1.5 rounded-full bg-destructive" aria-hidden />
                语法有误
              </span>
            ) : hasValue ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-2.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-success/25">
                <span className="size-1.5 rounded-full bg-success" aria-hidden />
                JSON 有效 · {formatBytes(stats.bytes)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                等待输入
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{menuDesc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.txt,application/json,text/plain"
            onChange={handleImportFile}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-full bg-surface/90 shadow-2xs"
          >
            <Upload className="size-3.5" />
            导入
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownload}
            className="rounded-full bg-surface/90 shadow-2xs"
          >
            <Download className="size-3.5" />
            下载
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full bg-surface/90 shadow-2xs"
              >
                示例
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              {JSON_SAMPLES.map((sample) => (
                <DropdownMenuItem
                  key={sample.id}
                  onSelect={() => {
                    applyValue(sample.content);
                    toast.success(`已载入「${sample.label}」`);
                  }}
                >
                  {sample.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!value}
            onClick={() => {
              applyValue("");
              setTreeSearch("");
            }}
            className="rounded-full text-muted-foreground hover:text-foreground"
          >
            <Trash2 className="size-3.5" />
            清空
          </Button>
        </div>
      </header>

      {/* 独立浮岛操作胶囊 */}
      <div className="fx-enter flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/60 bg-surface/95 px-3 py-2 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleFormat()}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-medium text-background shadow-2xs transition-opacity hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Maximize2 className="size-3.5" />
            格式化
          </button>

          <div
            className="inline-flex items-center rounded-full bg-background/80 p-0.5 ring-1 ring-border/60"
            role="group"
            aria-label="缩进方式"
          >
            {INDENT_OPTIONS.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                aria-pressed={indent === opt.value}
                onClick={() => handleIndentChange(opt.value)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs transition-colors",
                  indent === opt.value
                    ? "bg-surface font-medium text-foreground shadow-2xs ring-1 ring-border/65"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleMinify}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground"
          >
            <Minimize2 className="size-3.5" />
            压缩
          </button>

          <button
            type="button"
            onClick={handleSortKeys}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground"
          >
            <ArrowDownAZ className="size-3.5" />
            键排序
          </button>

          <button
            type="button"
            onClick={handleUnescape}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground"
          >
            <FileCode2 className="size-3.5" />
            去转义
          </button>

          <button
            type="button"
            onClick={handleEscape}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground"
          >
            <Quote className="size-3.5" />
            转义
          </button>

          {error && (
            <button
              type="button"
              onClick={handleRepair}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-destructive/10 px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/18"
            >
              <Wand2 className="size-3.5" />
              修复
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-pressed={wordWrap}
                aria-label="切换自动换行"
                onClick={() => setWordWrap((w) => !w)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full transition-colors",
                  wordWrap
                    ? "bg-brand/14 text-foreground ring-1 ring-brand/25"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <WrapText className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{wordWrap ? "关闭自动换行" : "开启自动换行"}</TooltipContent>
          </Tooltip>

          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 bg-background/70 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-brand/45 hover:bg-surface"
          >
            {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
            {copied ? "已复制" : "复制"}
          </button>
        </div>
      </div>

      {/* 移动端视图切换 */}
      <div
        className="flex gap-1 rounded-full border border-border/60 bg-surface/90 p-1 shadow-2xs md:hidden"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "editor"}
          onClick={() => setMobilePane("editor")}
          className={cn(
            "flex-1 rounded-full py-1.5 text-xs font-medium transition-colors",
            mobilePane === "editor" ? "bg-brand text-background" : "text-muted-foreground",
          )}
        >
          输入编辑器
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "tree"}
          onClick={() => setMobilePane("tree")}
          className={cn(
            "flex-1 rounded-full py-1.5 text-xs font-medium transition-colors",
            mobilePane === "tree" ? "bg-brand text-background" : "text-muted-foreground",
          )}
        >
          结构树
        </button>
      </div>

      {/* 桌面端：双独立浮岛分栏 */}
      <div className="relative hidden min-h-[420px] flex-1 md:block">
        <div className="absolute inset-0">
          <ResizablePanelGroup orientation="horizontal">
            <ResizablePanel defaultSize="52%" minSize="28%" className="py-0.5 pr-1.5">
              {editorIsland}
            </ResizablePanel>
            <ResizableHandle className="w-1.5 bg-transparent after:bg-transparent hover:after:bg-brand/35" />
            <ResizablePanel defaultSize="48%" minSize="28%" className="py-0.5 pl-1.5">
              {treeIsland}
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </div>

      {/* 移动端：单栏切换 */}
      <div className="relative min-h-[380px] flex-1 md:hidden">
        <div className="absolute inset-0">
          {mobilePane === "editor" ? editorIsland : treeIsland}
        </div>
      </div>

      {/* 独立浮岛 JSONPath 状态坞 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/60 bg-surface/90 px-4 py-2.5 text-xs shadow-2xs">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {activeSelection ? (
            <>
              <span className="shrink-0 text-muted-foreground">JSONPath</span>
              <code className="min-w-0 truncate rounded-full bg-background/85 px-2.5 py-0.5 font-mono text-foreground ring-1 ring-border/60">
                {activeSelection.path}
              </code>
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                {activeSelection.type}
              </span>
              <button
                type="button"
                onClick={() => copySelected("path")}
                className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Hash className="size-3" />
                复制路径
              </button>
              <button
                type="button"
                onClick={() => copySelected("value")}
                className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Copy className="size-3" />
                复制值
              </button>
            </>
          ) : (
            <span className="text-muted-foreground">
              点击右侧结构树节点，在此固定显示 JSONPath 与快捷操作
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] text-muted-foreground tabular-nums">
          {hasValue && (
            <>
              <span>{stats.nodeCount} 节点</span>
              <span>深度 {stats.maxDepth}</span>
            </>
          )}
        </div>
      </div>
    </Container>
  );
}

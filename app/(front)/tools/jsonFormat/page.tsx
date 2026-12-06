"use client";

import { useMemo, useRef, useState, type ChangeEvent } from "react";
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
import { saveBlob } from "@/lib/api/fetch";
import { cn } from "@/lib/utils";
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
  const editorViewRef = useRef<EditorView | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    toast.success("已复制");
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
    await navigator.clipboard.writeText(text);
    toast.success(kind === "path" ? `已复制路径 ${activeSelection.path}` : "已复制节点值");
  }

  const editorSection = (
    <div className="flex h-full flex-col bg-surface">
      {/* 编辑器子栏 */}
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b bg-background/50 px-3 text-xs">
        <span className="font-medium text-muted-foreground">输入</span>
        <div className="flex items-center gap-2 font-mono">
          {error ? (
            <span className="text-destructive">
              {error.line !== null
                ? `第 ${error.line} 行 第 ${error.column ?? 1} 列有误`
                : "语法错误"}
            </span>
          ) : hasValue ? (
            <span className="text-success">JSON 有效</span>
          ) : (
            <span className="text-muted-foreground">等待输入</span>
          )}
        </div>
      </div>

      {/* CodeMirror 编辑器 */}
      <JsonEditorPane
        value={value}
        wordWrap={wordWrap}
        onChange={setValue}
        onEditorReady={(view) => {
          editorViewRef.current = view;
        }}
        onLoadSample={() => applyValue(DEFAULT_SAMPLE)}
      />

      {/* 错误定位与一键修复底条 */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-destructive/25 bg-destructive/6 px-3 py-2 text-xs text-destructive">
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
                className="border-destructive/30 bg-surface text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <LocateFixed className="size-3" />
                定位错误
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleRepair}
              className="border-destructive/30 bg-surface text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Wand2 className="size-3" />
              尝试修复
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  const treeSection = (
    <div className="flex h-full flex-col bg-surface">
      {/* 结构树子栏：搜索 + 展开/折叠 */}
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b bg-background/50 px-3 text-xs">
        <span className="shrink-0 font-medium text-muted-foreground">结构</span>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
          <div className="relative flex w-full max-w-52 items-center">
            <Search className="pointer-events-none absolute left-2 size-3 text-muted-foreground" />
            <input
              type="text"
              value={treeSearch}
              onChange={(e) => setTreeSearch(e.target.value)}
              disabled={!hasValue}
              placeholder="筛选键或值…"
              aria-label="筛选结构树中的键或值"
              className="h-6 w-full rounded border bg-surface pr-6 pl-6 text-xs text-foreground outline-none placeholder:text-muted-foreground/75 focus:border-brand disabled:opacity-50"
            />
            {treeSearch && (
              <button
                type="button"
                aria-label="清空筛选"
                onClick={() => setTreeSearch("")}
                className="absolute right-1.5 text-muted-foreground hover:text-foreground"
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
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                disabled={!hasValue}
                onClick={() => triggerTreeExpand("all")}
                aria-label="全部展开"
                className="text-muted-foreground hover:text-foreground"
              >
                <ChevronsUpDown className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>全部展开</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                disabled={!hasValue}
                onClick={() => triggerTreeExpand("none")}
                aria-label="全部折叠"
                className="text-muted-foreground hover:text-foreground"
              >
                <ChevronsDownUp className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>全部折叠</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* 结构树内容区 */}
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {error ? (
          <div className="flex flex-col items-start gap-2 rounded-md border border-destructive/25 bg-destructive/5 p-3.5 text-sm text-destructive">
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
                尝试修复格式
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
          <div className="py-10 text-center text-sm text-muted-foreground">
            在左侧输入合法 JSON 后，这里会展示可搜索、可复制路径的结构树。
          </div>
        )}
      </div>
    </div>
  );

  return (
    <RequirePermission>
      <Container className="flex flex-1 flex-col gap-4 py-6 md:py-8">
        {/* 页头：与全站前台页对齐、克制 */}
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-page-title font-semibold">JSON 格式化</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              格式化、压缩、键排序、转义处理、非严格片段修复与 JSONPath 结构检视。
            </p>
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
            >
              <Upload className="size-3.5" />
              导入
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleDownload}>
              <Download className="size-3.5" />
              下载
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" size="sm">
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
              className="text-muted-foreground hover:text-foreground"
            >
              <Trash2 className="size-3.5" />
              清空
            </Button>
          </div>
        </header>

        {/* 统一工作台外框：顶栏操作 + 可拖拽分栏 + 底部路径状态条 */}
        <div className="fx-enter flex flex-col overflow-hidden rounded-lg border bg-surface">
          {/* 顶部转换工具条 */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button type="button" size="sm" onClick={() => handleFormat()}>
                <Maximize2 className="size-3.5" />
                格式化
              </Button>

              <div
                className="inline-flex items-center rounded-md border bg-background p-0.5"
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
                      "fx-chip rounded-sm px-2 py-1 text-xs",
                      indent === opt.value
                        ? "bg-brand/14 font-medium text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <Button type="button" variant="outline" size="sm" onClick={handleMinify}>
                <Minimize2 className="size-3.5" />
                压缩
              </Button>

              <Button type="button" variant="outline" size="sm" onClick={handleSortKeys}>
                <ArrowDownAZ className="size-3.5" />
                键排序
              </Button>

              <span className="mx-0.5 hidden h-4 w-px bg-border sm:inline-block" />

              <Button type="button" variant="outline" size="sm" onClick={handleUnescape}>
                <FileCode2 className="size-3.5" />
                去转义
              </Button>

              <Button type="button" variant="outline" size="sm" onClick={handleEscape}>
                <Quote className="size-3.5" />
                转义
              </Button>

              {error && (
                <Button type="button" variant="outline" size="sm" onClick={handleRepair}>
                  <Wand2 className="size-3.5" />
                  修复
                </Button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant={wordWrap ? "secondary" : "ghost"}
                    size="icon-sm"
                    aria-pressed={wordWrap}
                    aria-label="切换自动换行"
                    onClick={() => setWordWrap((w) => !w)}
                  >
                    <WrapText className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{wordWrap ? "关闭自动换行" : "开启自动换行"}</TooltipContent>
              </Tooltip>

              <Button type="button" variant="outline" size="sm" onClick={handleCopyAll}>
                {copied ? <Check className="size-3.5 text-brand" /> : <Copy className="size-3.5" />}
                {copied ? "已复制" : "复制"}
              </Button>
            </div>
          </div>

          {/* 移动端视图切换 */}
          <div className="flex border-b bg-background/60 p-1 md:hidden" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mobilePane === "editor"}
              onClick={() => setMobilePane("editor")}
              className={cn(
                "flex-1 rounded-md py-1.5 text-xs font-medium",
                mobilePane === "editor"
                  ? "bg-surface text-foreground shadow-2xs"
                  : "text-muted-foreground",
              )}
            >
              输入
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobilePane === "tree"}
              onClick={() => setMobilePane("tree")}
              className={cn(
                "flex-1 rounded-md py-1.5 text-xs font-medium",
                mobilePane === "tree"
                  ? "bg-surface text-foreground shadow-2xs"
                  : "text-muted-foreground",
              )}
            >
              结构
            </button>
          </div>

          {/* 桌面端：可拖拽双栏工作区 */}
          <div className="hidden h-[calc(100vh-17.5rem)] min-h-[500px] md:block">
            <ResizablePanelGroup orientation="horizontal">
              <ResizablePanel defaultSize="52%" minSize="26%">
                {editorSection}
              </ResizablePanel>
              <ResizableHandle withHandle />
              <ResizablePanel defaultSize="48%" minSize="26%">
                {treeSection}
              </ResizablePanel>
            </ResizablePanelGroup>
          </div>

          {/* 移动端：单栏切换 */}
          <div className="h-[64vh] min-h-[420px] md:hidden">
            {mobilePane === "editor" ? editorSection : treeSection}
          </div>

          {/* 底部检视与状态栏：选中节点 JSONPath + 文档度量 */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-background/70 px-3 py-2 text-xs">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {activeSelection ? (
                <>
                  <span className="shrink-0 text-muted-foreground">路径</span>
                  <code className="min-w-0 truncate rounded bg-surface px-1.5 py-0.5 font-mono text-foreground ring-1 ring-border">
                    {activeSelection.path}
                  </code>
                  <span className="shrink-0 font-mono text-muted-foreground">
                    {activeSelection.type}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => copySelected("path")}
                    className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Hash className="size-3" />
                    复制路径
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => copySelected("value")}
                    className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="size-3" />
                    复制值
                  </Button>
                </>
              ) : (
                <span className="text-muted-foreground">
                  点击右侧任意节点查看 JSONPath 并快捷复制路径或值
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-3 font-mono text-muted-foreground tabular-nums">
              <span>{stats.lines} 行</span>
              <span>{formatBytes(stats.bytes)}</span>
              {hasValue && (
                <>
                  <span>{stats.nodeCount} 节点</span>
                  <span>深度 {stats.maxDepth}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </Container>
    </RequirePermission>
  );
}

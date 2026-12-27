"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";
import { Check, Copy, Database, Download, FileCode2, GitBranch, Layers } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { saveBlob } from "@/lib/api/fetch";
import { useIsDark } from "@/hooks/useIsDark";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

const readonlyJsonTheme = EditorView.theme({
  "&": {
    backgroundColor: "var(--surface)",
    color: "var(--foreground)",
    fontFamily: "var(--font-mono)",
    fontSize: "12.5px",
    height: "100%",
  },
  "&.cm-focused": {
    outline: "none",
  },
  ".cm-scroller": {
    fontFamily: "var(--font-mono)",
    lineHeight: "1.6",
  },
  ".cm-content": {
    padding: "12px 0",
  },
  ".cm-gutters": {
    backgroundColor: "var(--background)",
    color: "var(--muted-foreground)",
    borderRight: "1px solid var(--border)",
    paddingRight: "4px",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "color-mix(in oklab, var(--brand) 10%, var(--background))",
    color: "var(--foreground)",
  },
  ".cm-activeLine": {
    backgroundColor: "color-mix(in oklab, var(--foreground) 4%, transparent)",
  },
  ".cm-selectionBackground, ::selection": {
    backgroundColor: "color-mix(in oklab, var(--brand) 24%, transparent) !important",
  },
});

const JSON_EXTENSIONS = [json(), readonlyJsonTheme];

function sanitizeFilename(raw: unknown): string {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (!s) return "process";
  return s.replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 60) || "process";
}

// 「查看数据」弹窗（方案 D2）：曜石弹窗 + 摘要条 + 「完整请求体 | 仅 rawData」+ 只读 CodeMirror JSON + 复制/下载。
export function ProcessDataDialog({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** add/save 接口的完整请求体（buildPayload 产物） */
  data: Record<string, unknown>;
}) {
  const isDark = useIsDark();
  const [scope, setScope] = useState<"full" | "raw">("full");
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current != null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const rawData = useMemo(
    () => (data.rawData ?? {}) as { nodes?: unknown[]; edges?: unknown[] },
    [data.rawData],
  );
  const binding = data.globalFormBinding as { formId?: string; formVersion?: string } | undefined;
  const nodeCount = Array.isArray(rawData.nodes) ? rawData.nodes.length : 0;
  const edgeCount = Array.isArray(rawData.edges) ? rawData.edges.length : 0;
  const formBound = Boolean(binding?.formId && binding?.formVersion);

  // 仅弹窗打开时序列化与测算体积，避免画布拖节点时无意义序列化大 JSON。
  const jsonText = useMemo(
    () => (open ? JSON.stringify(scope === "full" ? data : rawData, null, 2) : ""),
    [open, scope, data, rawData],
  );
  const sizeLabel = useMemo(() => {
    if (!open) return "";
    const bytes = new Blob([jsonText]).size;
    return bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`;
  }, [open, jsonText]);

  function changeScope(next: "full" | "raw") {
    if (next === scope) return;
    setScope(next);
    setCopied(false);
    if (copyTimerRef.current != null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }

  function handleCopy() {
    navigator.clipboard
      .writeText(jsonText)
      .then(() => {
        setCopied(true);
        toast.success("已复制 JSON");
        if (copyTimerRef.current != null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => toast.error("复制失败"));
  }

  function handleDownload() {
    const filename = `${sanitizeFilename(data.processName)}-${scope === "full" ? "payload" : "rawData"}.json`;
    const blob = new Blob([jsonText], { type: "application/json;charset=utf-8" });
    void saveBlob(blob, filename).catch(() => toast.error("下载失败"));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ObsidianDialogContent
        icon={Database}
        title="流程接口数据"
        description={
          scope === "full" ? "保存接口实际提交的完整请求体 JSON" : "仅画布结构 rawData（nodes / edges）"
        }
        className="sm:max-w-4xl"
        bodyClassName="flex flex-col gap-3"
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="size-3.5" />
              下载 .json
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopy}>
              {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
              {copied ? "已复制" : "复制 JSON"}
            </Button>
            <Button size="sm" onClick={() => onOpenChange(false)}>
              关闭
            </Button>
          </div>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/75 bg-muted/35 px-3 py-2">
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Layers className="size-3.5 text-brand" />
              节点 <strong className="font-mono font-semibold text-foreground">{nodeCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <GitBranch className="size-3.5 text-brand" />
              连线 <strong className="font-mono font-semibold text-foreground">{edgeCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <FileCode2 className="size-3.5 text-brand" />
              表单{" "}
              <strong className="font-medium text-foreground">
                {formBound ? `已绑定 (${binding?.formVersion})` : "未绑定"}
              </strong>
            </span>
            {sizeLabel && (
              <span className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-foreground">
                {sizeLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-muted/75 p-0.5">
            <button
              type="button"
              onClick={() => changeScope("full")}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                scope === "full"
                  ? "bg-surface text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              完整请求体
            </button>
            <button
              type="button"
              onClick={() => changeScope("raw")}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                scope === "raw"
                  ? "bg-surface text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              仅 rawData
            </button>
          </div>
        </div>

        {/* 外层定高 h-[52vh] + className="h-full"——防止 @uiw/react-codemirror 随内容撑高导致内部滚动失效 */}
        <div className="h-[52vh] overflow-hidden rounded-xl border border-border/80 bg-surface">
          {open && (
            <CodeMirror
              key={`${scope}-${isDark ? "dark" : "light"}`}
              className="h-full"
              height="100%"
              value={jsonText}
              readOnly
              theme={isDark ? "dark" : "light"}
              extensions={JSON_EXTENSIONS}
              basicSetup={{
                lineNumbers: true,
                foldGutter: true,
                highlightActiveLine: true,
                highlightSelectionMatches: true,
                searchKeymap: true,
              }}
            />
          )}
        </div>
      </ObsidianDialogContent>
    </Dialog>
  );
}

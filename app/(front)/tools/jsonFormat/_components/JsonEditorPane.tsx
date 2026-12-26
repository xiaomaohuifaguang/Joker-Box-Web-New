"use client";

import { useMemo, useState, type DragEvent } from "react";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";
import { ClipboardPaste, FileJson, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/useTheme";

const editorSurfaceTheme = EditorView.theme({
  "&": {
    backgroundColor: "var(--surface)",
    color: "var(--foreground)",
    fontFamily: "var(--font-mono)",
    fontSize: "13px",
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
    caretColor: "var(--brand)",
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
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "var(--brand)",
  },
});

interface JsonEditorPaneProps {
  value: string;
  wordWrap: boolean;
  onChange: (next: string) => void;
  onEditorReady: (view: EditorView) => void;
  onLoadSample: () => void;
}

export function JsonEditorPane({
  value,
  wordWrap,
  onChange,
  onEditorReady,
  onLoadSample,
}: JsonEditorPaneProps) {
  const { scheme } = useTheme();
  const [dragging, setDragging] = useState(false);

  const extensions = useMemo(
    () =>
      wordWrap
        ? [json(), editorSurfaceTheme, EditorView.lineWrapping]
        : [json(), editorSurfaceTheme],
    [wordWrap],
  );

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!dragging) setDragging(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragging(false);
  }

  async function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const text = await file.text();
    onChange(text);
    toast.success(`已载入 ${file.name}`);
  }

  async function handlePasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.info("剪贴板为空");
        return;
      }
      onChange(text);
      toast.success("已从剪贴板粘贴");
    } catch {
      toast.error("无法读取剪贴板，请直接按 Ctrl+V 粘贴");
    }
  }

  return (
    <div
      className="relative min-h-0 flex-1 overflow-hidden"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <CodeMirror
        className="h-full"
        height="100%"
        value={value}
        onChange={onChange}
        onCreateEditor={(view) => onEditorReady(view)}
        extensions={extensions}
        theme={scheme === "dark" ? "dark" : "light"}
        basicSetup={{
          foldGutter: true,
          highlightActiveLine: true,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: false,
        }}
      />

      {/* 空态行动提示：不遮挡正常输入，给用户两个直接起点 */}
      {!value.trim() && !dragging && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="pointer-events-auto flex flex-col items-center gap-3 rounded-2xl border border-border/65 bg-surface/95 px-6 py-5 text-center shadow-xs">
            <p className="text-sm text-muted-foreground">
              直接粘贴 JSON、拖拽 .json 文件到此处，或从下方开始
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button type="button" size="sm" onClick={handlePasteClipboard}>
                <ClipboardPaste className="size-3.5" />
                粘贴剪贴板
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={onLoadSample}>
                <FileJson className="size-3.5" />
                载入示例
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 文件拖拽提示层 */}
      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-background/85 backdrop-blur-[2px]">
          <div className="flex items-center gap-2 rounded-2xl border border-dashed border-brand bg-surface px-4 py-3 text-sm font-medium text-foreground">
            <Upload className="size-4 text-brand" />
            松开以导入文件
          </div>
        </div>
      )}
    </div>
  );
}

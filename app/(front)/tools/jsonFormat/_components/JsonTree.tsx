"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Check, ChevronRight, Copy, Hash } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  formatCollapsedPreview,
  formatJsonPath,
  getValueType,
  serializeNodeValue,
  type IndentOption,
  type SelectedJsonNode,
} from "./jsonUtils";

export interface TreeExpandControl {
  mode: "auto" | "all" | "none";
  version: number;
}

interface JsonTreeProps {
  data: unknown;
  searchQuery: string;
  expandControl: TreeExpandControl;
  autoExpandDepth: number;
  indent: IndentOption;
  selectedPath: string | null;
  onSelectNode: (node: SelectedJsonNode) => void;
}

/** 统计搜索命中的节点数，便于在结构面板顶栏显示匹配计数。 */
export function countJsonTreeMatches(data: unknown, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;

  let count = 0;
  function walk(key: string | null, value: unknown) {
    const keyHit = key !== null && key.toLowerCase().includes(q);
    if (value === null || typeof value !== "object") {
      const valStr = value === null ? "null" : String(value);
      if (keyHit || valStr.toLowerCase().includes(q)) count++;
      return;
    }
    if (keyHit) count++;
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) walk(String(i), value[i]);
    } else {
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        walk(k, v);
      }
    }
  }

  walk(null, data);
  return count;
}

/** 判断节点及其子树是否包含搜索词，避免在渲染期反复扫子树。 */
function subtreeMatches(key: string | null, value: unknown, q: string): boolean {
  if (!q) return true;
  if (key !== null && key.toLowerCase().includes(q)) return true;
  if (value === null) return "null".includes(q);
  if (typeof value !== "object") return String(value).toLowerCase().includes(q);
  if (Array.isArray(value)) {
    return value.some((item, i) => subtreeMatches(String(i), item, q));
  }
  return Object.entries(value as Record<string, unknown>).some(([k, v]) =>
    subtreeMatches(k, v, q),
  );
}

/** 将命中片段高亮显示。 */
function HighlightText({ text, query }: { text: string; query: string }): ReactNode {
  if (!query) return text;
  const lower = text.toLowerCase();
  const idx = lower.indexOf(query);
  if (idx === -1) return text;

  const nodes: ReactNode[] = [];
  let cursor = 0;
  let pos = idx;
  let part = 0;
  while (pos !== -1) {
    if (pos > cursor) nodes.push(text.slice(cursor, pos));
    nodes.push(
      <mark
        key={part++}
        className="rounded-xs bg-brand/25 px-0.5 text-foreground"
      >
        {text.slice(pos, pos + query.length)}
      </mark>,
    );
    cursor = pos + query.length;
    pos = lower.indexOf(query, cursor);
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export function JsonTree({
  data,
  searchQuery,
  expandControl,
  autoExpandDepth,
  indent,
  selectedPath,
  onSelectNode,
}: JsonTreeProps) {
  const q = searchQuery.trim().toLowerCase();
  const hasAnyMatch = useMemo(() => subtreeMatches(null, data, q), [data, q]);

  if (q && !hasAnyMatch) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        未找到包含「{searchQuery.trim()}」的键或值
      </div>
    );
  }

  return (
    <div key={expandControl.version} className="font-mono text-[13px] leading-6">
      <JsonNode
        nodeKey={null}
        value={data}
        segments={[]}
        depth={0}
        query={q}
        expandMode={expandControl.mode}
        autoExpandDepth={autoExpandDepth}
        indent={indent}
        selectedPath={selectedPath}
        onSelectNode={onSelectNode}
      />
    </div>
  );
}

interface JsonNodeProps {
  nodeKey: string | null;
  value: unknown;
  segments: readonly (string | number)[];
  depth: number;
  query: string;
  expandMode: TreeExpandControl["mode"];
  autoExpandDepth: number;
  indent: IndentOption;
  selectedPath: string | null;
  onSelectNode: (node: SelectedJsonNode) => void;
}

function JsonNode({
  nodeKey,
  value,
  segments,
  depth,
  query,
  expandMode,
  autoExpandDepth,
  indent,
  selectedPath,
  onSelectNode,
}: JsonNodeProps) {
  const isBranch = value !== null && typeof value === "object";
  const initialOpen =
    expandMode === "all"
      ? true
      : expandMode === "none"
        ? depth === 0
        : depth < autoExpandDepth;

  const [manualOpen, setManualOpen] = useState<boolean>(initialOpen);
  const [copiedAction, setCopiedAction] = useState<"path" | "value" | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // 搜索态强制展开包含命中的祖先节点，清空搜索后回归手动状态。
  const isOpen = query ? true : manualOpen;
  const path = formatJsonPath(segments);
  const type = getValueType(value);
  const isSelected = selectedPath === path;

  function selectSelf() {
    onSelectNode({ path, key: nodeKey, value, type });
  }

  async function copyQuick(e: MouseEvent, kind: "path" | "value") {
    e.stopPropagation();
    const content = kind === "path" ? path : serializeNodeValue(value, indent);
    try {
      await navigator.clipboard.writeText(content);
      setCopiedAction(kind);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(
        () => setCopiedAction((prev) => (prev === kind ? null : prev)),
        1200,
      );
      toast.success(kind === "path" ? `已复制路径 ${path}` : "已复制节点值");
    } catch {
      toast.error("复制失败，请手动复制");
    }
  }

  if (!isBranch) {
    const displayValue =
      value === null
        ? "null"
        : typeof value === "string"
          ? `"${value}"`
          : String(value);

    const valueClass =
      value === null
        ? "italic text-muted-foreground"
        : typeof value === "string"
          ? "text-brand-2 break-all"
          : typeof value === "number"
            ? "text-brand"
            : "text-info";

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={selectSelf}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectSelf();
          }
        }}
        className={cn(
          "group flex items-start justify-between gap-2 rounded-sm py-0.5 pr-1.5 pl-4 transition-colors",
          isSelected ? "bg-brand/12" : "hover:bg-accent/60",
        )}
      >
        <div className="min-w-0 flex-1">
          {nodeKey !== null && (
            <>
              <span className="text-foreground">
                <HighlightText text={nodeKey} query={query} />
              </span>
              <span className="text-muted-foreground">: </span>
            </>
          )}
          <span className={valueClass}>
            <HighlightText text={displayValue} query={query} />
          </span>
        </div>

        <NodeQuickActions copiedAction={copiedAction} onCopy={copyQuick} />
      </div>
    );
  }

  const isArray = Array.isArray(value);
  const entries: [string | number, unknown][] = isArray
    ? value.map((item, idx) => [idx, item])
    : Object.entries(value as Record<string, unknown>);

  const selfKeyMatched = Boolean(query && nodeKey !== null && nodeKey.toLowerCase().includes(query));
  // 若自身键名命中搜索，展示其完整子节点；否则仅展示命中子树。
  const visibleEntries =
    query && !selfKeyMatched
      ? entries.filter(([childKey, childVal]) => subtreeMatches(String(childKey), childVal, query))
      : entries;

  const badgeText = isArray ? `Array(${entries.length})` : `Object(${entries.length})`;
  const preview = !isOpen ? formatCollapsedPreview(value) : "";

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={selectSelf}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectSelf();
          }
        }}
        className={cn(
          "group flex items-center justify-between gap-2 rounded-sm py-0.5 pr-1.5 pl-0.5 transition-colors",
          isSelected ? "bg-brand/12" : "hover:bg-accent/60",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <button
            type="button"
            aria-label={isOpen ? "折叠节点" : "展开节点"}
            aria-expanded={isOpen}
            onClick={(e) => {
              e.stopPropagation();
              setManualOpen((prev) => !prev);
            }}
            className="flex size-4 shrink-0 items-center justify-center rounded-xs text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ChevronRight
              className={cn("size-3 transition-transform", isOpen && "rotate-90")}
            />
          </button>

          <div className="min-w-0 truncate">
            {nodeKey !== null && (
              <>
                <span className="text-foreground">
                  <HighlightText text={nodeKey} query={query} />
                </span>
                <span className="text-muted-foreground">: </span>
              </>
            )}
            <span className="text-xs text-muted-foreground">{badgeText}</span>
            {preview && (
              <span className="ml-2 text-xs text-muted-foreground/75">{preview}</span>
            )}
          </div>
        </div>

        <NodeQuickActions copiedAction={copiedAction} onCopy={copyQuick} />
      </div>

      {isOpen && (
        <div className="ml-2.5 border-l border-border/75 pl-3">
          {visibleEntries.length === 0 ? (
            <div className="py-0.5 pl-4 text-xs text-muted-foreground">空</div>
          ) : (
            visibleEntries.map(([childKey, childVal]) => (
              <JsonNode
                key={String(childKey)}
                nodeKey={String(childKey)}
                value={childVal}
                segments={[...segments, childKey]}
                depth={depth + 1}
                query={selfKeyMatched ? "" : query}
                expandMode={expandMode}
                autoExpandDepth={autoExpandDepth}
                indent={indent}
                selectedPath={selectedPath}
                onSelectNode={onSelectNode}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function NodeQuickActions({
  copiedAction,
  onCopy,
}: {
  copiedAction: "path" | "value" | null;
  onCopy: (e: MouseEvent, kind: "path" | "value") => void;
}) {
  return (
    <span className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100">
      <button
        type="button"
        title="复制 JSONPath"
        aria-label="复制 JSONPath"
        onClick={(e) => onCopy(e, "path")}
        className="flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-surface hover:text-foreground"
      >
        {copiedAction === "path" ? (
          <Check className="size-3 text-success" />
        ) : (
          <Hash className="size-3" />
        )}
      </button>
      <button
        type="button"
        title="复制值"
        aria-label="复制值"
        onClick={(e) => onCopy(e, "value")}
        className="flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-surface hover:text-foreground"
      >
        {copiedAction === "value" ? (
          <Check className="size-3 text-success" />
        ) : (
          <Copy className="size-3" />
        )}
      </button>
    </span>
  );
}

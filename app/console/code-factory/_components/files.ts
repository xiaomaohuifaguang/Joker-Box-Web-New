import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { xml } from "@codemirror/lang-xml";
import type { Extension } from "@codemirror/state";
import type { CodeGenPreview, CodeGenSide, GeneratedTreeNode } from "@/types";

// 语言扩展静态实例：跨组件共享，避免渲染期重复构造。
const javaExt = java();
const xmlExt = xml();
const tsxExt = javascript({ typescript: true, jsx: true });
const jsonExt = json();

export const SIDE_LABELS: Record<CodeGenSide, string> = {
  backend: "后端",
  frontend: "前端",
};

/** 附带归属侧（后端/前端）的文件索引项，供已打开标签页快速检索。 */
export interface IndexedTreeFile {
  key: string;
  side: CodeGenSide;
  node: GeneratedTreeNode;
}

export function getNodeKey(node: GeneratedTreeNode): string {
  return node.path || `${node.type}:${node.name}`;
}

export function isMarkdownNode(node: GeneratedTreeNode): boolean {
  const lang = (node.language ?? "").toLowerCase();
  return (
    lang === "markdown" ||
    lang === "md" ||
    (node.name ?? "").toLowerCase().endsWith(".md")
  );
}

export function getLanguageExtensions(language?: string | null): Extension[] {
  switch ((language ?? "").toLowerCase()) {
    case "java":
      return [javaExt];
    case "xml":
      return [xmlExt];
    case "ts":
    case "tsx":
    case "js":
    case "jsx":
    case "typescript":
    case "javascript":
      return [tsxExt];
    case "json":
      return [jsonExt];
    default:
      return [];
  }
}

/** 深度优先拍平树中所有文件节点（保持目录树顺序）。 */
export function flattenTreeFiles(
  nodes: GeneratedTreeNode[],
): GeneratedTreeNode[] {
  const result: GeneratedTreeNode[] = [];
  const walk = (list: GeneratedTreeNode[]) => {
    for (const node of list) {
      if (node.type === "file") {
        result.push(node);
      } else if (node.children?.length) {
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return result;
}

/** 收集树中全部目录节点的唯一 key（用于默认全展开及一键展开）。 */
export function collectDirKeys(nodes: GeneratedTreeNode[]): string[] {
  const keys: string[] = [];
  const walk = (list: GeneratedTreeNode[]) => {
    for (const node of list) {
      if (node.type === "dir") {
        keys.push(getNodeKey(node));
        if (node.children?.length) walk(node.children);
      }
    }
  };
  walk(nodes);
  return keys;
}

/**
 * 归一化后端目录树：
 * - 若 backendTree 中已包含 markdown/README 文件，直接使用避免重复；
 * - 否则若顶层 preview.readme 非空，在根级末尾补一条 README.md 叶子节点。
 */
export function normalizeBackendTree(
  preview: CodeGenPreview,
): GeneratedTreeNode[] {
  const tree = [...(preview.backendTree ?? [])];
  const files = flattenTreeFiles(tree);
  const hasReadme = files.some((f) => isMarkdownNode(f));
  if (!hasReadme && preview.readme?.trim()) {
    tree.push({
      type: "file",
      name: "README.md",
      path: "README.md",
      language: "markdown",
      content: preview.readme,
    });
  }
  return tree;
}

/** 构建全量文件索引（涵盖后端与前端两棵目录树），便于按 path 查找打开中的标签页。 */
export function buildFileIndex(
  backendTree: GeneratedTreeNode[],
  frontendTree: GeneratedTreeNode[],
): Map<string, IndexedTreeFile> {
  const map = new Map<string, IndexedTreeFile>();
  for (const node of flattenTreeFiles(backendTree)) {
    const key = getNodeKey(node);
    map.set(key, { key, side: "backend", node });
  }
  for (const node of flattenTreeFiles(frontendTree)) {
    const key = getNodeKey(node);
    map.set(key, { key, side: "frontend", node });
  }
  return map;
}

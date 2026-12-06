export type IndentOption = 2 | 4 | "\t";

export type JsonValueType = "object" | "array" | "string" | "number" | "boolean" | "null";

export interface JsonErrorDetail {
  message: string;
  line: number | null;
  column: number | null;
  offset: number | null;
}

export interface JsonParseResult {
  parsed: unknown;
  hasValue: boolean;
  error: JsonErrorDetail | null;
}

export interface JsonStats {
  bytes: number;
  lines: number;
  nodeCount: number;
  maxDepth: number;
}

export interface SelectedJsonNode {
  path: string;
  key: string | null;
  value: unknown;
  type: JsonValueType;
}

export const INDENT_OPTIONS: readonly { label: string; value: IndentOption }[] = [
  { label: "2 空格", value: 2 },
  { label: "4 空格", value: 4 },
  { label: "Tab", value: "\t" },
];

export const JSON_SAMPLES: readonly { id: string; label: string; content: string }[] = [
  {
    id: "api",
    label: "接口响应",
    content: JSON.stringify(
      {
        code: 200,
        message: "ok",
        data: {
          service: "joker-box",
          version: "1.4.2",
          healthy: true,
          nodes: [
            { id: "node-a", region: "cn-shanghai", latencyMs: 18, primary: true },
            { id: "node-b", region: "cn-beijing", latencyMs: 31, primary: false },
          ],
          quota: { limit: 10000, used: 2480, resetAt: "2026-12-07T00:00:00Z" },
          deprecatedNote: null,
        },
      },
      null,
      2,
    ),
  },
  {
    id: "escaped",
    label: "转义日志",
    content:
      '"{\\"traceId\\":\\"tr-9f3a2c\\",\\"user\\":{\\"id\\":42,\\"roles\\":[\\"admin\\",\\"ops\\"]},\\"status\\":200}"',
  },
  {
    id: "broken",
    label: "待修复片段",
    content: `{
  // 常见日志/JS 对象片段：注释、单引号、无引号键、尾逗号
  name: 'Joker Box',
  env: 'prod',
  features: ['format', 'repair', 'jsonpath',],
  retry: 3,
}`,
  },
];

export const DEFAULT_SAMPLE = JSON_SAMPLES[0].content;

/** 将字节偏移量换算为 1-based 行号与列号。 */
function offsetToLineCol(text: string, offset: number): { line: number; column: number } {
  const safeOffset = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let lastNewline = -1;
  for (let i = 0; i < safeOffset; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lastNewline = i;
    }
  }
  return { line, column: safeOffset - lastNewline };
}

/** 将 1-based 行号与列号换算为字节偏移量。 */
function lineColToOffset(text: string, targetLine: number, targetCol: number): number {
  let line = 1;
  let i = 0;
  while (i < text.length && line < targetLine) {
    if (text.charCodeAt(i) === 10) line++;
    i++;
  }
  return Math.min(text.length, i + Math.max(0, targetCol - 1));
}

/** 解析 JSON 并在出错时提取行列与偏移位置（兼容 V8 / Safari / Firefox 报错格式）。 */
export function parseJsonDetailed(raw: string): JsonParseResult {
  if (!raw.trim()) {
    return { parsed: undefined, hasValue: false, error: null };
  }
  try {
    return { parsed: JSON.parse(raw) as unknown, hasValue: true, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    let line: number | null = null;
    let column: number | null = null;
    let offset: number | null = null;

    const lineColMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(message);
    if (lineColMatch) {
      line = Number(lineColMatch[1]);
      column = Number(lineColMatch[2]);
      offset = lineColToOffset(raw, line, column);
    }

    const posMatch = /position\s+(\d+)/i.exec(message);
    if (posMatch) {
      offset = Number(posMatch[1]);
      if (line === null || column === null) {
        const lc = offsetToLineCol(raw, offset);
        line = lc.line;
        column = lc.column;
      }
    }

    return {
      parsed: undefined,
      hasValue: false,
      error: { message, line, column, offset },
    };
  }
}

/** 递归按字典序排序对象键名，数组顺序保持不变。 */
export function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a.localeCompare(b),
    );
    const next: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      next[k] = sortKeysDeep(v);
    }
    return next;
  }
  return value;
}

/** 去转义：支持标准 JSON 字符串字面量（含多层转义）或日志里无外层引号的 `{\"a\":1}`。 */
export function unescapeJsonString(raw: string, indent: IndentOption): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 情况 1：外层带引号的 JSON 字符串，如 "{\"a\":1}"（支持连续剥离两层）
  let current: unknown = trimmed;
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      current = JSON.parse(trimmed);
      if (typeof current === "string") {
        const inner = current.trim();
        try {
          const parsedInner = JSON.parse(inner) as unknown;
          return typeof parsedInner === "string"
            ? parsedInner
            : JSON.stringify(parsedInner, null, indent);
        } catch {
          return current;
        }
      }
    } catch {
      // 落入情况 2
    }
  }

  // 情况 2：无外层引号的转义文本，如 {\"a\":1}
  if (trimmed.includes('\\"')) {
    const candidate = trimmed
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\r/g, "\r");
    try {
      const parsed = JSON.parse(candidate) as unknown;
      return JSON.stringify(parsed, null, indent);
    } catch {
      return candidate;
    }
  }

  return null;
}

/** 转义为 JSON 字符串字面量（有效 JSON 会先压缩再转义，便于放进配置或 curl）。 */
export function escapeToJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '""';
  try {
    const compact = JSON.stringify(JSON.parse(trimmed));
    return JSON.stringify(compact);
  } catch {
    return JSON.stringify(raw);
  }
}

/**
 * 尝试修复常见的非严格 JSON（JS 对象 / 日志拷贝）：
 * - 去除 // 行注释与 /* 块注释 *\/
 * - 单引号字符串转双引号
 * - 无引号对象键补双引号
 * - Python 风格 True / False / None 转标准字面量
 * - 移除对象与数组末尾多余逗号
 */
export function tryRepairJson(raw: string, indent: IndentOption): string | null {
  const src = raw.trim();
  if (!src) return null;

  // 第一遍扫描：按词法安全剥除注释，并将单引号字符串转为合法双引号字符串。
  let out = "";
  let i = 0;
  const len = src.length;

  while (i < len) {
    const ch = src[i];
    const next = src[i + 1];

    // 双引号字符串：原样保留（处理转义）
    if (ch === '"') {
      out += ch;
      i++;
      while (i < len) {
        const c = src[i];
        out += c;
        if (c === "\\" && i + 1 < len) {
          out += src[i + 1];
          i += 2;
          continue;
        }
        i++;
        if (c === '"') break;
      }
      continue;
    }

    // 单引号字符串：转为双引号并转义内部双引号
    if (ch === "'") {
      out += '"';
      i++;
      while (i < len) {
        const c = src[i];
        if (c === "\\" && i + 1 < len) {
          const esc = src[i + 1];
          out += esc === "'" ? "'" : `\\${esc}`;
          i += 2;
          continue;
        }
        if (c === '"') {
          out += '\\"';
          i++;
          continue;
        }
        i++;
        if (c === "'") break;
        out += c;
      }
      out += '"';
      continue;
    }

    // 行注释 //
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < len && src[i] !== "\n") i++;
      continue;
    }

    // 块注释 /* ... */
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < len && !(src[i] === "*" && src[i + 1] === "/")) i++;
      i += 2;
      continue;
    }

    out += ch;
    i++;
  }

  // 第二遍：仅在非字符串片段里做无引号键补全、Python 关键字替换与尾逗号清理。
  const segments = out.match(/"(?:\\.|[^"\\])*"|[^"]+/g);
  if (!segments) return null;

  const repaired = segments
    .map((seg) => {
      if (seg.startsWith('"')) return seg;
      return seg
        .replace(/([{,]\s*)([A-Za-z_$][\w$-]*)(\s*:)/g, '$1"$2"$3')
        .replace(/\bTrue\b/g, "true")
        .replace(/\bFalse\b/g, "false")
        .replace(/\bNone\b/g, "null")
        .replace(/,(\s*[}\]])/g, "$1");
    })
    .join("");

  try {
    const parsed = JSON.parse(repaired) as unknown;
    return JSON.stringify(parsed, null, indent);
  } catch {
    return null;
  }
}

export function getValueType(value: unknown): JsonValueType {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  const t = typeof value;
  if (t === "object") return "object";
  if (t === "string") return "string";
  if (t === "number") return "number";
  return "boolean";
}

/** 构造标准 JSONPath（如 $.data.nodes[0].region，特殊键名使用方括号）。 */
export function formatJsonPath(segments: readonly (string | number)[]): string {
  let path = "$";
  for (const seg of segments) {
    if (typeof seg === "number") {
      path += `[${seg}]`;
    } else if (/^[A-Za-z_$][\w$]*$/.test(seg)) {
      path += `.${seg}`;
    } else {
      path += `[${JSON.stringify(seg)}]`;
    }
  }
  return path;
}

/** 折叠态单行预览，不展开也能扫出结构轮廓。 */
export function formatCollapsedPreview(value: unknown): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const previewItems = value.slice(0, 3).map((item) => {
      if (item === null) return "null";
      if (typeof item === "string") {
        return item.length > 16 ? `"${item.slice(0, 16)}…"` : `"${item}"`;
      }
      if (typeof item === "object") return Array.isArray(item) ? "[…]" : "{…}";
      return String(item);
    });
    const suffix = value.length > 3 ? `, +${value.length - 3}` : "";
    return `[ ${previewItems.join(", ")}${suffix} ]`;
  }
  if (value !== null && typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>);
    if (keys.length === 0) return "{}";
    const head = keys.slice(0, 3).join(", ");
    const suffix = keys.length > 3 ? `, +${keys.length - 3}` : "";
    return `{ ${head}${suffix} }`;
  }
  return "";
}

/** 统计当前 JSON 字节数、行数、节点总数与最大嵌套深度。 */
export function computeJsonStats(raw: string, parsed: unknown, hasValue: boolean): JsonStats {
  const bytes = new TextEncoder().encode(raw).length;
  const lines = raw ? raw.split(/\r?\n/).length : 0;
  if (!hasValue) {
    return { bytes, lines, nodeCount: 0, maxDepth: 0 };
  }

  let nodeCount = 0;
  let maxDepth = 0;

  function walk(node: unknown, depth: number) {
    nodeCount++;
    if (depth > maxDepth) maxDepth = depth;
    if (Array.isArray(node)) {
      for (const item of node) walk(item, depth + 1);
    } else if (node !== null && typeof node === "object") {
      for (const val of Object.values(node as Record<string, unknown>)) {
        walk(val, depth + 1);
      }
    }
  }

  walk(parsed, 1);
  return { bytes, lines, nodeCount, maxDepth };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** 序列化单个节点的值供复制：字符串直接给文本，对象/数组给格式化 JSON。 */
export function serializeNodeValue(value: unknown, indent: IndentOption): string {
  if (typeof value === "string") return value;
  if (value === null || typeof value !== "object") return String(value);
  return JSON.stringify(value, null, indent);
}

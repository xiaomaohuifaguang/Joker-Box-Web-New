"use client";

import { useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

// Mermaid 图组件懒加载（mermaid 库很重，仅出现 mermaid 代码块时才拉取；模块级满足 static-components）。
const AiMermaid = dynamic(() => import("./AiMermaid").then((m) => ({ default: m.AiMermaid })), {
  ssr: false,
});

// 从 hast 节点递归提取纯文本（复制用原始码，非高亮后的标签）。
function extractText(node: unknown): string {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (typeof node === "object") {
    const el = node as { value?: string; children?: unknown };
    if (typeof el.value === "string") return el.value;
    if (el.children) return extractText(el.children);
  }
  return "";
}

// 从 <code className="language-xxx"> 提取语言名。
function extractLang(node: unknown): string {
  if (node == null || typeof node !== "object") return "";
  if (Array.isArray(node)) {
    for (const c of node) { const l = extractLang(c); if (l) return l; }
    return "";
  }
  const el = node as { tagName?: string; properties?: { className?: unknown }; children?: unknown };
  if (el.tagName === "code") {
    const cn = el.properties?.className;
    const cls = Array.isArray(cn) ? cn.join(" ") : typeof cn === "string" ? cn : "";
    const m = /language-([\w-]+)/.exec(cls);
    if (m) return m[1];
  }
  if (el.children) return extractLang(el.children);
  return "";
}

// 代码块卡：顶栏（语言标签 + 复制钮，hover 浮现 / 移动端常驻）+ 横向滚动代码区。
// 作为 react-markdown 的 pre 组件接入（children = 高亮后的 <code>，node = hast pre 节点）。
// allowMermaid=false（流式 pending 期）：mermaid 源码按普通代码卡渲染，避免每个 chunk
// 都让 AiMermaid 拿半截非法源码重渲染（错误卡闪烁 + 布局抖动）；落定后再分流成图。
export function AiCodeBlock({
  node,
  children,
  allowMermaid = true,
}: {
  node?: unknown;
  children?: ReactNode;
  /** mermaid 代码块是否分流成图；false 时按普通代码卡渲染（流式降级）。 */
  allowMermaid?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const lang = extractLang(node);
  const codeText = extractText(node);

  async function copy() {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast.success("已复制");
    } catch {
      toast.error("复制失败");
    }
  }

  // mermaid 代码块分流：渲成图而非代码卡（extractText 取的是原始图源，高亮 span 不影响 .value 拼接）。
  // 流式期 allowMermaid=false：fence 未闭合时半截图源是非法的，分流会让错误卡每 chunk 闪——按普通代码卡渲染。
  if (allowMermaid && lang === "mermaid") return <AiMermaid code={codeText} />;

  return (
    // max-w-full + overflow-hidden：block 容器会被 <pre> 里的超长行顶宽（min-w-0 对 block 无效），
    // 把卡片钳回父宽、长行交给内部 <pre> 的 overflow-x-auto 滚动，不向上传导撑破消息列。
    <div className="group/code relative mb-2.5 w-full max-w-full overflow-hidden rounded-2xl bg-surface/90 ring-1 ring-border/55">
      {/* 顶栏常驻：清晰展示语言名与胶囊复制钮。 */}
      <div className="flex items-center justify-between border-b border-border/40 px-4 py-1.5">
        <span className="text-[11px] font-medium text-muted-foreground">{lang || "code"}</span>
        <button
          type="button"
          onClick={copy}
          aria-label="复制代码"
          title="复制代码"
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground"
        >
          {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? "已复制" : "复制"}</span>
        </button>
      </div>
      {/* 代码区：横向滚动。pre 样式走 [data-ai-md] 作用域（清掉顶栏带来的圆角/边框重叠）。 */}
      <pre className="ai-md-pre overflow-x-auto p-4 text-xs">{children}</pre>
    </div>
  );
}

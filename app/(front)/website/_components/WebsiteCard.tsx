import { ExternalLink } from "lucide-react";
import type { Website } from "@/types";

// 从 url 提取域名用于展示。
function domainOf(url: string): string {
  try {
    return new URL(/^https?:\/\//.test(url) ? url : `https://${url}`).hostname;
  } catch {
    return url;
  }
}

// 单个网站卡片：首字母标识 + 标题/简介/域名。
// 配色约定：文字一律 foreground，brand 只做底色和边框——text-brand 叠淡底在
// golden/sunset 等浅色主题对比度不足 4.5。
export function WebsiteCard({ site }: { site: Website }) {
  const domain = domainOf(site.url);
  // Array.from 按码点取，避免把 emoji 等代理对切成半个字符
  const initial = Array.from(site.title.trim() || domain)[0]?.toUpperCase();

  return (
    <a
      href={site.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex gap-3 rounded-lg border bg-card p-4 outline-none transition-[border-color,box-shadow] duration-200 ease-in-out hover:border-brand hover:shadow-sm focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand/12 font-display text-section font-semibold text-foreground transition-colors duration-200 ease-in-out group-hover:bg-brand/25 group-focus-visible:bg-brand/25"
      >
        {initial}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate font-medium text-foreground">
            {site.title}
          </span>
          {/* 触屏没有 hover，常显；键盘聚焦时同样显示 */}
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-200 ease-in-out group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100" />
        </span>
        {site.description && (
          <span className="line-clamp-2 text-sm text-muted-foreground">
            {site.description}
          </span>
        )}
        <span className="mt-auto truncate pt-1 text-xs text-muted-foreground">
          {domain}
        </span>
      </span>
    </a>
  );
}

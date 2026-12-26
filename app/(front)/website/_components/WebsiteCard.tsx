"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Website } from "@/types";

// 从 url 提取域名用于展示。
function domainOf(url: string): string {
  try {
    return new URL(/^https?:\/\//.test(url) ? url : `https://${url}`).hostname;
  } catch {
    return url;
  }
}

const MONOGRAM_TINTS = [
  "bg-brand/14 ring-brand/22",
  "bg-info/12 ring-info/22",
  "bg-success/12 ring-success/22",
  "bg-warning/14 ring-warning/25",
  "bg-brand-2/14 ring-brand-2/24",
] as const;

function tintIndex(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % MONOGRAM_TINTS.length;
}

interface WebsiteCardProps {
  site: Website;
  showGroupBadge?: boolean;
}

// 单个网站卡片：主题安全首字徽标 + 悬浮复制/外链 + 标题/简介 + 域名/分组徽章。
// 配色约定：首字文字固定 foreground，语义色只做淡底和细环——text-brand 叠淡底在
// golden/sunset 等浅色主题对比度不足 4.5。
export function WebsiteCard({
  site,
  showGroupBadge = false,
}: WebsiteCardProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const domain = domainOf(site.url);
  // Array.from 按码点取，避免把 emoji 等代理对切成半个字符
  const initial = Array.from(site.title.trim() || domain)[0]?.toUpperCase() ?? "?";
  const tint = MONOGRAM_TINTS[tintIndex(site.groupName || site.title)];

  async function handleCopy(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(site.url);
      toast.success("已复制链接");
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1400);
    } catch {
      toast.error("复制失败，请手动复制");
    }
  }

  return (
    <a
      href={site.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex flex-col gap-3 rounded-2xl border border-border/60 bg-surface/90 p-4 shadow-2xs outline-none transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:border-brand/45 hover:bg-surface hover:shadow-md focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          aria-hidden
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl font-brand text-lg font-semibold text-foreground ring-1 transition-transform duration-200 group-hover:scale-[1.03]",
            tint,
          )}
        >
          {initial}
        </span>
        {/* 触屏没有 hover，常显；键盘聚焦时同样显示 */}
        <div className="flex items-center gap-0.5 opacity-0 transition-opacity duration-200 ease-in-out focus-within:opacity-100 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
          <button
            type="button"
            onClick={handleCopy}
            title={copied ? "已复制链接" : "复制链接"}
            aria-label={copied ? "已复制链接" : `复制 ${site.title} 链接`}
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <Check className="size-3.5 text-success" aria-hidden />
            ) : (
              <Copy className="size-3.5" aria-hidden />
            )}
          </button>
          <span
            aria-hidden
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground"
          >
            <ExternalLink className="size-3.5" />
          </span>
        </div>
      </div>

      <div className="min-w-0 space-y-1">
        <div className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-brand">
          {site.title}
        </div>
        {site.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {site.description}
          </p>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground/80">
        <span className="truncate font-mono">{domain}</span>
        {showGroupBadge && site.groupName && (
          <span className="max-w-28 shrink-0 truncate rounded-full bg-background/80 px-2 py-0.5 text-[10px] ring-1 ring-border/45">
            {site.groupName}
          </span>
        )}
      </div>
    </a>
  );
}

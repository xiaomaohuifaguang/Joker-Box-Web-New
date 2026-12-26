import { JokerBoxMark } from "@/components/JokerBoxMark";
import { cn } from "@/lib/utils";

// 品牌 logo 标记：承载新品牌图形（大王小丑帽 + 礼盒）。
// 前台 Header / 后台 Sidebar / 认证页顶栏 / 页脚共用；bare=true 去掉底座卡片（如页脚紧凑场景）。
// 保留 data-slot="logo-mark" 以复用主题文件（joker/midnight）与 motion.css 的悬停微动效。
export function LogoMark({
  className,
  bare = false,
}: {
  className?: string;
  bare?: boolean;
}) {
  return (
    <span
      data-slot="logo-mark"
      className={cn(
        bare
          ? "inline-flex size-7 shrink-0 items-center justify-center"
          : "inline-flex size-7 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.85)] border border-border/65 bg-surface/90 p-[3px] shadow-2xs",
        className,
      )}
      aria-hidden="true"
    >
      <JokerBoxMark className="size-full" />
    </span>
  );
}

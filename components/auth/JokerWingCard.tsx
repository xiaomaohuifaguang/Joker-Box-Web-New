"use client";

import { useId } from "react";
import { JokerBoxMark } from "@/components/JokerBoxMark";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { cn } from "@/lib/utils";

interface JokerWingCardProps {
  side: "left" | "right";
  /** 输密码或手动点击时向主牌后方收拢 */
  tucked?: boolean;
  /** 提交成功时向外舒展 */
  success?: boolean;
  onToggle?: () => void;
  className?: string;
}

/**
 * 护卫在曜石主牌两侧的菱格曜石护牌（方案 B · 曜石牌匣）：
 * - 复用 OBSIDIAN_INK_VARS，随 11 套主题自动派生专属墨色金属背纹
 * - 密码聚焦自动收拢，点击可手动展开/收起
 */
export function JokerWingCard({
  side,
  tucked = false,
  success = false,
  onToggle,
  className,
}: JokerWingCardProps) {
  const patternId = useId().replace(/:/g, "");
  const isLeft = side === "left";

  const motionClass = success
    ? isLeft
      ? "-translate-x-5 -translate-y-[52%] -rotate-12 opacity-100"
      : "translate-x-5 -translate-y-[52%] rotate-12 opacity-100"
    : tucked
      ? isLeft
        ? "translate-x-[76px] -translate-y-1/2 -rotate-2 opacity-65"
        : "-translate-x-[76px] -translate-y-1/2 rotate-2 opacity-65"
      : isLeft
        ? "translate-x-0 -translate-y-[48%] -rotate-9 opacity-95 hover:-translate-x-2"
        : "translate-x-0 -translate-y-[48%] rotate-9 opacity-95 hover:translate-x-2";

  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={onToggle}
      aria-label={tucked ? "展开护牌" : "收拢护牌"}
      className={cn(
        OBSIDIAN_INK_VARS,
        "hidden md:block absolute top-1/2 h-[310px] w-[200px] cursor-pointer overflow-hidden rounded-2xl border border-(--ink-line) bg-(--ink) p-2.5 shadow-[0_20px_44px_-22px_rgb(0_0_0/0.75)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        isLeft ? "-left-[110px]" : "-right-[110px]",
        motionClass,
        className,
      )}
    >
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl border border-white/12 bg-white/[0.02]">
        <svg
          viewBox="0 0 180 280"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <pattern
              id={patternId}
              width="16"
              height="27.71"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M8 0 L16 13.855 L8 27.71 L0 13.855 Z"
                stroke="var(--ink-brand)"
                strokeOpacity="0.22"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>
          <rect width="180" height="280" fill={`url(#${patternId})`} />
          <polygon
            points="90,82 132,140 90,198 48,140"
            fill="var(--ink)"
            fillOpacity="0.92"
            stroke="var(--ink-brand)"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
        </svg>
        <div
          aria-hidden="true"
          className="relative z-10 flex flex-col items-center gap-1.5"
        >
          <JokerBoxMark variant="mono" className="size-7 text-(--ink-brand)" />
          <span className="size-1 rotate-45 bg-(--ink-brand)/80" />
          <JokerBoxMark
            variant="mono"
            className="size-7 rotate-180 text-(--ink-brand)"
          />
        </div>
      </div>
    </button>
  );
}

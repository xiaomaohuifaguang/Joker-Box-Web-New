"use client";

import { useId } from "react";
import { JokerBoxMark } from "@/components/JokerBoxMark";
import { cn } from "@/lib/utils";

const JOKER_LETTERS = ["J", "O", "K", "E", "R"] as const;

function WingCornerIndex({ inverted = false }: { inverted?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute flex flex-col items-center leading-none select-none",
        inverted ? "right-3 bottom-3 rotate-180" : "top-3 left-3",
      )}
    >
      <div className="font-brand flex flex-col items-center gap-[2px] text-[9px] font-semibold tracking-[0.04em] text-brand/85">
        {JOKER_LETTERS.map((ch) => (
          <span key={ch}>{ch}</span>
        ))}
      </div>
      <span className="mt-1 h-1.5 w-1.5 rotate-45 bg-brand-2/85" />
    </div>
  );
}

interface JokerWingCardProps {
  /** 是否翻转至牌背（密码输入「扣牌保密」或点击翻牌） */
  faceDown?: boolean;
  /** 点击护牌手动翻面/摊牌 */
  onToggle?: () => void;
  /** 外翼衬牌（仅展示精致牌背，营造整副叠牌厚度） */
  backOnly?: boolean;
  className?: string;
}

/**
 * 护卫在主表单牌两侧的实体 3D 百搭护牌：
 * - 正面：双线精雕牌框 + 竖排 JOKER 边角 + 居中大王小丑帽（严守无花色规则）
 * - 背面：180° 镜像对称菱格牌背 + 双头对称小丑帽徽章
 */
export function JokerWingCard({
  faceDown = false,
  onToggle,
  backOnly = false,
  className,
}: JokerWingCardProps) {
  const patternId = useId();

  const cardBackFace = (
    <div className="auth-wing-face h-full w-full overflow-hidden rounded-[14px] border border-brand/38 bg-surface p-2">
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[8px] border border-brand/42 bg-[color-mix(in_oklab,var(--brand)_11%,var(--background))]">
        <svg
          viewBox="0 0 210 300"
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
                stroke="var(--brand)"
                strokeOpacity="0.24"
                strokeWidth="0.85"
              />
              <circle cx="8" cy="13.855" r="1.1" fill="var(--brand)" fillOpacity="0.3" />
            </pattern>
          </defs>
          <rect width="210" height="300" fill={`url(#${patternId})`} />
          <rect
            x="8"
            y="8"
            width="194"
            height="284"
            rx="4"
            stroke="var(--brand)"
            strokeOpacity="0.44"
            strokeWidth="1"
          />
          <polygon
            points="105,76 154,150 105,224 56,150"
            fill="var(--surface)"
            fillOpacity="0.93"
            stroke="var(--brand)"
            strokeOpacity="0.52"
            strokeWidth="1.1"
          />
          <polygon
            points="105,86 146,150 105,214 64,150"
            stroke="var(--brand)"
            strokeOpacity="0.26"
            strokeWidth="0.85"
          />
        </svg>

        <div aria-hidden="true" className="relative z-10 flex flex-col items-center gap-1.5">
          <JokerBoxMark variant="mono" className="size-8 text-brand" />
          <span className="h-1.5 w-1.5 rotate-45 bg-brand-2" />
          <JokerBoxMark variant="mono" className="size-8 rotate-180 text-brand" />
        </div>
      </div>

      <div className="auth-card-foil pointer-events-none absolute inset-0 rounded-[14px]" />
    </div>
  );

  if (backOnly) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "auth-wing-tilt pointer-events-none aspect-[5/7] w-[206px] rounded-[14px] lg:w-[224px]",
          className,
        )}
      >
        {cardBackFace}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      tabIndex={-1}
      aria-label={faceDown ? "摊开护牌至正面" : "扣合护牌至背面"}
      className={cn(
        "auth-wing-tilt block aspect-[5/7] w-[214px] cursor-pointer rounded-[14px] text-left focus-visible:outline-none lg:w-[234px]",
        className,
      )}
    >
      <div
        data-facedown={faceDown ? "true" : "false"}
        className="auth-wing-flipper relative h-full w-full"
      >
        {/* 正面：百搭牌面 */}
        <div className="auth-wing-face absolute inset-0 overflow-hidden rounded-[14px] border border-brand/34 bg-surface">
          <svg
            viewBox="0 0 220 308"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <rect
              x="10"
              y="10"
              width="200"
              height="288"
              rx="6"
              stroke="var(--brand)"
              strokeOpacity="0.2"
              strokeWidth="0.9"
            />
            <rect
              x="26"
              y="22"
              width="168"
              height="264"
              rx="4"
              stroke="var(--brand)"
              strokeOpacity="0.34"
              strokeWidth="0.9"
            />
            <path
              d="M26 32 L36 22 M194 32 L184 22 M26 276 L36 286 M194 276 L184 286"
              stroke="var(--brand)"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <circle
              cx="110"
              cy="154"
              r="58"
              stroke="var(--brand)"
              strokeOpacity="0.15"
              strokeWidth="0.85"
            />
            <polygon
              points="110,74 170,154 110,234 50,154"
              stroke="var(--brand)"
              strokeOpacity="0.2"
              strokeWidth="0.85"
            />
            <polygon
              points="110,46 113.5,50.5 110,55 106.5,50.5"
              fill="var(--brand)"
              fillOpacity="0.42"
            />
            <polygon
              points="110,253 113.5,257.5 110,262 106.5,257.5"
              fill="var(--brand)"
              fillOpacity="0.42"
            />
          </svg>

          <WingCornerIndex />
          <WingCornerIndex inverted />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <JokerBoxMark className="h-[88px] w-[88px] lg:h-[98px] lg:w-[98px]" />
          </div>

          <div className="auth-card-foil pointer-events-none absolute inset-0 rounded-[14px]" />
        </div>

        {/* 背面：扣牌保密面 */}
        <div className="auth-wing-back absolute inset-0">{cardBackFace}</div>
      </div>
    </button>
  );
}

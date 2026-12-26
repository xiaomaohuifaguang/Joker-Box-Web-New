import { useId, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export interface JokerBoxMarkProps {
  /** color: 全彩多主题鎏金王冠匣（默认） / mono: 单色 currentColor / micro: 16–24px 加粗简化单色 */
  variant?: "color" | "mono" | "micro";
  className?: string;
  style?: CSSProperties;
}

const CREST = {
  boxLeft: "M 52 148 L 122 176 L 122 232 L 62 204 C 55 201 52 195 52 188 Z",
  boxRight: "M 204 148 L 134 176 L 134 232 L 194 204 C 201 201 204 195 204 188 Z",
  lidLeft: "M 36 132 L 56 122 L 123 152 L 103 162 Z",
  lidRight: "M 220 132 L 200 122 L 133 152 L 153 162 Z",
  center: "M 128 142 L 106 132 C 102 98 110 64 128 38 C 146 64 154 98 150 132 Z",
  wingLeft:
    "M 96 126 L 62 111 C 56 96 47 88 34 88 C 48 58 80 55 100 84 C 98 98 97 112 96 126 Z",
  wingRight:
    "M 160 126 L 194 111 C 200 96 209 88 222 88 C 208 58 176 55 156 84 C 158 98 159 112 160 126 Z",
  starTop:
    "M 128 4 Q 132 18 146 21 Q 132 24 128 38 Q 124 24 110 21 Q 124 18 128 4 Z",
  starLeft:
    "M 22 72 Q 26 83 37 87 Q 26 91 22 102 Q 18 91 7 87 Q 18 83 22 72 Z",
  starRight:
    "M 234 72 Q 238 83 249 87 Q 238 91 234 102 Q 230 91 219 87 Q 230 83 234 72 Z",
};

const CREST_MICRO = {
  boxLeft: "M 52 153 L 121 180 L 121 236 L 62 208 C 55 205 52 199 52 192 Z",
  boxRight: "M 204 153 L 135 180 L 135 236 L 194 208 C 201 205 204 199 204 192 Z",
  lidLeft: "M 34 130 L 56 119 L 122 149 L 101 160 Z",
  lidRight: "M 222 130 L 200 119 L 134 149 L 155 160 Z",
  center: "M 128 139 L 105 129 C 101 97 109 65 128 40 C 147 65 155 97 151 129 Z",
  wingLeft:
    "M 95 124 L 60 109 C 54 95 45 87 33 87 C 47 57 80 54 100 83 C 98 97 96 110 95 124 Z",
  wingRight:
    "M 161 124 L 196 109 C 202 95 211 87 223 87 C 209 57 176 54 156 83 C 158 97 160 110 161 124 Z",
  starTop: "M 128 4 L 145 21 L 128 38 L 111 21 Z",
  starLeft: "M 23 73 L 36 86 L 23 99 L 10 86 Z",
  starRight: "M 233 73 L 246 86 L 233 99 L 220 86 Z",
};

// 品牌主图形：鎏金王冠匣（Royal Deck Crest，无花色）。
// 不加 "use client"：React 19 Server Component 可直接调用 useId()，保证 Footer 等服务端组件直接渲染，
// 同时为同页多实例隔离 linearGradient ID。
export function JokerBoxMark({
  variant = "color",
  className,
  style,
}: JokerBoxMarkProps) {
  const uid = useId().replace(/:/g, "");

  if (variant === "mono") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        fill="currentColor"
        aria-hidden="true"
        className={cn("shrink-0", className)}
        style={style}
      >
        <path d={CREST.boxLeft} />
        <path d={CREST.boxRight} />
        <path d={CREST.lidLeft} />
        <path d={CREST.lidRight} />
        <path d={CREST.center} />
        <path d={CREST.wingLeft} />
        <path d={CREST.wingRight} />
        <path d={CREST.starLeft} />
        <path d={CREST.starRight} />
        <path d={CREST.starTop} />
      </svg>
    );
  }

  if (variant === "micro") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        fill="currentColor"
        aria-hidden="true"
        className={cn("shrink-0", className)}
        style={style}
      >
        <path d={CREST_MICRO.boxLeft} />
        <path d={CREST_MICRO.boxRight} />
        <path d={CREST_MICRO.lidLeft} />
        <path d={CREST_MICRO.lidRight} />
        <path d={CREST_MICRO.center} />
        <path d={CREST_MICRO.wingLeft} />
        <path d={CREST_MICRO.wingRight} />
        <path d={CREST_MICRO.starLeft} />
        <path d={CREST_MICRO.starRight} />
        <path d={CREST_MICRO.starTop} />
      </svg>
    );
  }

  const boxLeftId = `${uid}-box-left`;
  const boxRightId = `${uid}-box-right`;
  const lidId = `${uid}-lid`;
  const plumeId = `${uid}-plume`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
      style={style}
    >
      <defs>
        <linearGradient
          id={boxLeftId}
          x1="52"
          y1="148"
          x2="122"
          y2="232"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--jokerbox-box-left-start, #D7A73C)" />
          <stop offset="100%" stopColor="var(--jokerbox-box-left-end, #9A6F1C)" />
        </linearGradient>
        <linearGradient
          id={boxRightId}
          x1="134"
          y1="148"
          x2="204"
          y2="232"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--jokerbox-box-right-start, #FFF0BC)" />
          <stop offset="100%" stopColor="var(--jokerbox-box-right-end, #D7A73C)" />
        </linearGradient>
        <linearGradient
          id={lidId}
          x1="36"
          y1="122"
          x2="220"
          y2="162"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--jokerbox-lid-start, #FFF0BC)" />
          <stop offset="100%" stopColor="var(--jokerbox-lid-end, #D7A73C)" />
        </linearGradient>
        <linearGradient
          id={plumeId}
          x1="128"
          y1="38"
          x2="128"
          y2="142"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--jokerbox-plume-start, #FFF0BC)" />
          <stop offset="100%" stopColor="var(--jokerbox-plume-end, #D7A73C)" />
        </linearGradient>
      </defs>

      <path d={CREST.boxLeft} fill={`url(#${boxLeftId})`} />
      <path d={CREST.boxRight} fill={`url(#${boxRightId})`} />
      <path d={CREST.lidLeft} fill={`url(#${lidId})`} />
      <path d={CREST.lidRight} fill={`url(#${lidId})`} />
      <path d={CREST.center} fill={`url(#${plumeId})`} />
      <path d={CREST.wingLeft} fill={`url(#${plumeId})`} />
      <path d={CREST.wingRight} fill={`url(#${plumeId})`} />
      <path d={CREST.starLeft} fill="var(--jokerbox-star-side, #F4D484)" />
      <path d={CREST.starRight} fill="var(--jokerbox-star-side, #F4D484)" />
      <path d={CREST.starTop} fill="var(--jokerbox-star-top, #E5483F)" />
    </svg>
  );
}

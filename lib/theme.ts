// 主题管理：两个独立维度。
// - scheme（明暗）：通过 <html> 的 .dark 类控制，存 localStorage `theme`。
// - preset（预设）：通过 <html data-theme="..."> 控制，存 localStorage `theme-preset`。
// 每个预设各自定义 light/dark 的颜色 token + 字体；首屏内联脚本同时套上两者防闪烁。
// 预设与 CSS 的对应关系：PRESETS[].id === app/styles/themes/<id>.css 的 data-theme 值（契约见 app/styles/README.md）。

export type Scheme = "light" | "dark";
export type Preset =
  | "joker"
  | "ocean"
  | "sunset"
  | "forest"
  | "minimal"
  | "golden"
  | "arctic"
  | "rose"
  | "tech"
  | "botanical"
  | "midnight";

export interface ThemePreviewColors {
  bg: string;
  brand: string;
  brand2: string;
}

export interface PresetMeta {
  id: Preset;
  name: string;
  /** 切换器里的固定主色（也是自定义主题未填 preview 时的回退基准） */
  swatch: string;
  /** 主题一句话气质描述（可选；未来新增自定义主题可省略） */
  tagline?: string;
  /** 是否内置专属微动效 */
  hasMotion?: boolean;
  /** 深浅色三段预览色板（可选；精确取自 app/styles/themes/<id>.css） */
  preview?: Record<Scheme, ThemePreviewColors>;
}

// 预设元信息：id 对应 CSS data-theme。tagline/hasMotion/preview 均可选，自定义主题只填 id/name/swatch 即可正常显示。
export const PRESETS: PresetMeta[] = [
  {
    id: "joker",
    name: "Joker",
    swatch: "#d9b44a",
    tagline: "绒面绿 · 牌桌金红",
    hasMotion: true,
    preview: {
      light: {
        bg: "oklch(96.7% 0.006 138)",
        brand: "oklch(54.2% 0.105 86)",
        brand2: "oklch(53.3% 0.165 28)",
      },
      dark: {
        bg: "oklch(24.9% 0.03 169)",
        brand: "oklch(78.3% 0.13 90)",
        brand2: "oklch(69.1% 0.159 27)",
      },
    },
  },
  {
    id: "ocean",
    name: "深海",
    swatch: "#2d8b8b",
    tagline: "深海青 · 沉稳专业",
    preview: {
      light: {
        bg: "oklch(97.5% 0.0184 137.8)",
        brand: "oklch(52% 0.09 195)",
        brand2: "oklch(38% 0.05 260)",
      },
      dark: {
        bg: "oklch(18% 0.025 260)",
        brand: "oklch(72% 0.10 195)",
        brand2: "oklch(78% 0.05 199)",
      },
    },
  },
  {
    id: "sunset",
    name: "日落大道",
    swatch: "#e76f51",
    tagline: "暖沙橙 · 温暖活力",
    preview: {
      light: {
        bg: "oklch(96.5% 0.012 80)",
        brand: "oklch(58% 0.16 35)",
        brand2: "oklch(45% 0.05 226)",
      },
      dark: {
        bg: "oklch(20% 0.02 226)",
        brand: "oklch(70% 0.16 35)",
        brand2: "oklch(70% 0.06 226)",
      },
    },
  },
  {
    id: "forest",
    name: "森林",
    swatch: "#2d4a2b",
    tagline: "林荫绿 · 静谧自然",
    preview: {
      light: {
        bg: "oklch(98.2% 0.0041 91.4)",
        brand: "oklch(44% 0.085 143)",
        brand2: "oklch(52% 0.07 120)",
      },
      dark: {
        bg: "oklch(19% 0.02 143)",
        brand: "oklch(68% 0.11 143)",
        brand2: "oklch(72% 0.06 118)",
      },
    },
  },
  {
    id: "minimal",
    name: "极简",
    swatch: "#36454f",
    tagline: "石板灰 · 建筑极简",
    preview: {
      light: {
        bg: "oklch(100% 0 0)",
        brand: "oklch(38.1% 0.0258 237.5)",
        brand2: "oklch(52% 0.03 248)",
      },
      dark: {
        bg: "oklch(20% 0.015 240)",
        brand: "oklch(88% 0.005 248)",
        brand2: "oklch(65% 0.03 248)",
      },
    },
  },
  {
    id: "golden",
    name: "流金",
    swatch: "#f4a900",
    tagline: "暖琥珀 · 陶土流金",
    preview: {
      light: {
        bg: "oklch(96.5% 0.015 85)",
        brand: "oklch(62% 0.15 72)",
        brand2: "oklch(56% 0.12 18)",
      },
      dark: {
        bg: "oklch(20% 0.015 55)",
        brand: "oklch(76% 0.15 76)",
        brand2: "oklch(66% 0.12 18)",
      },
    },
  },
  {
    id: "arctic",
    name: "冰霜",
    swatch: "#4a6fa5",
    tagline: "冰钢蓝 · 清冽精准",
    preview: {
      light: {
        bg: "oklch(98% 0.006 252)",
        brand: "oklch(53.8% 0.0952 257.8)",
        brand2: "oklch(42% 0.09 258)",
      },
      dark: {
        bg: "oklch(19% 0.025 258)",
        brand: "oklch(68% 0.10 258)",
        brand2: "oklch(72% 0.06 255)",
      },
    },
  },
  {
    id: "rose",
    name: "玫瑰",
    swatch: "#5d2e46",
    tagline: "灰玫瑰 · 柔和典雅",
    preview: {
      light: {
        bg: "oklch(96% 0.015 64)",
        brand: "oklch(44% 0.10 349)",
        brand2: "oklch(56% 0.09 36)",
      },
      dark: {
        bg: "oklch(19% 0.02 349)",
        brand: "oklch(72% 0.09 349)",
        brand2: "oklch(70% 0.08 36)",
      },
    },
  },
  {
    id: "tech",
    name: "科技",
    swatch: "#0066ff",
    tagline: "锐电蓝 · 高能极客",
    preview: {
      light: {
        bg: "oklch(98.5% 0.004 261)",
        brand: "oklch(56.3% 0.2408 260.8)",
        brand2: "oklch(62% 0.11 210)",
      },
      dark: {
        bg: "oklch(16% 0.015 261)",
        brand: "oklch(66% 0.22 261)",
        brand2: "oklch(85% 0.13 195)",
      },
    },
  },
  {
    id: "botanical",
    name: "花园",
    swatch: "#4a7c59",
    tagline: "蕨叶绿 · 奶油有机",
    preview: {
      light: {
        bg: "oklch(96.4% 0.0082 91.5)",
        brand: "oklch(48% 0.085 153)",
        brand2: "oklch(54.5% 0.1517 35.5)",
      },
      dark: {
        bg: "oklch(19% 0.018 150)",
        brand: "oklch(68% 0.10 153)",
        brand2: "oklch(66% 0.15 35)",
      },
    },
  },
  {
    id: "midnight",
    name: "星河",
    swatch: "#4a4e8f",
    tagline: "深邃紫 · 星辉失重",
    hasMotion: true,
    preview: {
      light: {
        bg: "oklch(97% 0.008 302)",
        brand: "oklch(45.3% 0.105 278.7)",
        brand2: "oklch(56% 0.08 303)",
      },
      dark: {
        bg: "oklch(20% 0.04 300)",
        brand: "oklch(64% 0.13 280)",
        brand2: "oklch(72% 0.08 303)",
      },
    },
  },
];

const SCHEME_KEY = "theme";
const PRESET_KEY = "theme-preset";
const THEME_EVENT = "theme_change";

function emitChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(THEME_EVENT));
}

// --- scheme（明暗）---
export function getScheme(): Scheme {
  if (typeof window === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setScheme(scheme: Scheme): void {
  if (typeof window === "undefined") return;
  document.documentElement.classList.toggle("dark", scheme === "dark");
  window.localStorage.setItem(SCHEME_KEY, scheme);
  emitChange();
}

export function toggleScheme(): void {
  setScheme(getScheme() === "dark" ? "light" : "dark");
}

// --- preset（预设）---
// 废弃 id（老 localStorage 里的 panshi/hongtai/cyberpunk 等）校验不过 -> 回退默认 joker。
const VALID_PRESETS: readonly Preset[] = PRESETS.map((p) => p.id);

export function getPreset(): Preset {
  if (typeof window === "undefined") return "joker";
  const v = document.documentElement.getAttribute("data-theme");
  return VALID_PRESETS.includes(v as Preset) ? (v as Preset) : "joker";
}

export function setPreset(preset: Preset): void {
  if (typeof window === "undefined") return;
  document.documentElement.setAttribute("data-theme", preset);
  window.localStorage.setItem(PRESET_KEY, preset);
  emitChange();
}

// 订阅（scheme 或 preset 变化都触发）。供 useSyncExternalStore 使用。
export function onThemeChange(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(THEME_EVENT, handler);
  window.addEventListener("storage", handler); // 跨标签页
  return () => {
    window.removeEventListener(THEME_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

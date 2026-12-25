// 曜石凭卡（方案 D）墨色变量：浅色主题由 foreground 压暗、深色主题由 background 压暗，
// 11 套主题与未来自定义主题均自动派生出专属墨色金属质感。
export const OBSIDIAN_INK_VARS = [
  "[--ink:color-mix(in_oklab,var(--foreground)_88%,black)]",
  "dark:[--ink:color-mix(in_oklab,var(--background)_52%,black)]",
  "[--ink-fg:color-mix(in_oklab,white_94%,var(--brand))]",
  "[--ink-muted:color-mix(in_oklab,white_58%,var(--ink))]",
  "[--ink-line:color-mix(in_oklab,white_12%,var(--ink))]",
  "[--ink-brand:color-mix(in_oklab,var(--brand)_68%,white)]",
].join(" ");

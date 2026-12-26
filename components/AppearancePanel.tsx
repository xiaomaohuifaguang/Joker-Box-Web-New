"use client";

import { useState } from "react";
import { Check, Moon, Sparkles, Sun } from "lucide-react";
import { JokerBoxMark } from "@/components/JokerBoxMark";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { useFrontLayout } from "@/hooks/useFrontLayout";
import { useMounted } from "@/hooks/useMounted";
import { useTheme } from "@/hooks/useTheme";
import {
  PRESETS,
  type Preset,
  type PresetMeta,
  type Scheme,
  type ThemePreviewColors,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

function resolvePreview(meta: PresetMeta, scheme: Scheme): ThemePreviewColors {
  return (
    meta.preview?.[scheme] ?? {
      bg: "var(--background)",
      brand: meta.swatch,
      brand2: meta.swatch,
    }
  );
}

function LayoutWireIcon({ mode }: { mode: "top" | "side" }) {
  if (mode === "top") {
    return (
      <span
        aria-hidden="true"
        className="flex h-5 w-8 flex-col overflow-hidden rounded-[4px] border border-current/25 bg-current/5 p-[2px]"
      >
        <span className="h-[4px] w-full rounded-[1.5px] bg-current/60" />
        <span className="mt-[2px] flex-1 rounded-[1.5px] bg-current/15" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-5 w-8 overflow-hidden rounded-[4px] border border-current/25 bg-current/5 p-[2px]"
    >
      <span className="h-full w-[8px] rounded-[1.5px] bg-current/60" />
      <span className="ml-[2px] flex-1 rounded-[1.5px] bg-current/15" />
    </span>
  );
}

// 外观设置面板（曜石调色工作台）：曜石实时预览台 + 布局线框（仅前台）+ 双色宝石球矩阵。
// 桌面在 AppearanceMenu 浮层里，移动端内联进抽屉菜单。
export function AppearancePanel({
  showLayout = false,
  framed = true,
  className,
}: {
  showLayout?: boolean;
  /** 是否自带卡片外框；桌面 PopoverContent 已提供单层外框时传 false 避免双层边框 */
  framed?: boolean;
  className?: string;
}) {
  const mounted = useMounted();
  const { scheme, toggleScheme, preset, setPreset } = useTheme();
  const { layout, toggleLayout } = useFrontLayout();
  const [hoverId, setHoverId] = useState<Preset | null>(null);

  const currentScheme = mounted ? scheme : "light";
  const currentPreset = mounted ? preset : "joker";
  const currentLayout = mounted ? layout : "side";

  const displayMeta =
    PRESETS.find((t) => t.id === (hoverId ?? currentPreset)) ?? PRESETS[0];
  const displayColors = resolvePreview(displayMeta, currentScheme);
  const displayTagline = displayMeta.tagline ?? "自定义主题";

  return (
    <div
      className={cn(
        OBSIDIAN_INK_VARS,
        "w-full",
        framed &&
          "overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-lg",
        className,
      )}
    >
      {/* 曜石实时预览台 */}
      <div
        className="border-b border-(--ink-line) bg-(--ink) p-3.5 text-(--ink-fg)"
        style={{
          backgroundImage:
            "radial-gradient(120% 95% at 10% 0%, color-mix(in oklab, var(--brand) 18%, transparent), transparent 62%)",
        }}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/6">
              <JokerBoxMark className="size-5.5" />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-(--ink-fg)">
                <span>{displayMeta.name}</span>
                {displayMeta.hasMotion && (
                  <Sparkles className="size-3 shrink-0 text-(--ink-brand)" />
                )}
              </p>
              <p className="truncate text-[11px] text-(--ink-muted)">
                {displayTagline}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleScheme}
            aria-label={currentScheme === "dark" ? "切换到浅色模式" : "切换到深色模式"}
            title={currentScheme === "dark" ? "切换到浅色模式" : "切换到深色模式"}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/14 bg-white/8 text-(--ink-fg) transition-colors hover:bg-white/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand)/55"
          >
            {currentScheme === "dark" ? (
              <Sun className="size-3.5" />
            ) : (
              <Moon className="size-3.5" />
            )}
          </button>
        </div>

        {/* 三段实时色板条 */}
        <div className="mt-3 flex h-2 overflow-hidden rounded-full border border-white/15">
          <span
            className="flex-[1.3] transition-colors duration-200"
            style={{ backgroundColor: displayColors.bg }}
          />
          <span
            className="flex-1 transition-colors duration-200"
            style={{ backgroundColor: displayColors.brand }}
          />
          <span
            className="flex-[0.75] transition-colors duration-200"
            style={{ backgroundColor: displayColors.brand2 }}
          />
        </div>
      </div>

      {/* 下半区实底 bg-surface，避免 midnight 暗色 Popover 底部星云渐变透染宝石色板球 */}
      <div className="bg-surface">
        {/* 前台导航布局线框（后台/认证页不渲染） */}
        {showLayout && (
        <div className="p-3.5 pb-2">
          <div className="grid grid-cols-2 gap-2">
            {(["top", "side"] as const).map((l) => {
              const active = currentLayout === l;
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (currentLayout !== l) toggleLayout();
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg border py-1.5 text-xs transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-brand/45 bg-brand/10 font-medium text-foreground"
                      : "border-border/70 bg-background/60 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <LayoutWireIcon mode={l} />
                  <span>{l === "top" ? "无界顶栏" : "精工侧栏"}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 双色宝石球矩阵 */}
      <div
        className={cn("px-3.5 pb-3.5", !showLayout && "pt-3")}
        onMouseLeave={() => setHoverId(null)}
      >
        <div className="grid grid-cols-6 gap-2 py-1.5">
          {PRESETS.map((p) => {
            const colors = resolvePreview(p, currentScheme);
            const active = currentPreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                title={p.name}
                aria-label={p.name}
                aria-pressed={active}
                onMouseEnter={() => setHoverId(p.id)}
                onFocus={() => setHoverId(p.id)}
                onClick={() => {
                  setPreset(p.id);
                  setHoverId(null);
                }}
                className={cn(
                  "relative mx-auto flex size-8 items-center justify-center rounded-full border p-[2px] transition-transform duration-150 outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-brand ring-2 ring-brand/40 ring-offset-2 ring-offset-surface"
                    : "border-border/80",
                )}
                style={{ backgroundColor: colors.bg }}
              >
                <span
                  aria-hidden="true"
                  className="size-full rounded-full"
                  style={{
                    background: `linear-gradient(135deg, ${colors.brand} 0%, ${colors.brand} 52%, ${colors.brand2} 52%, ${colors.brand2} 100%)`,
                  }}
                />
                {active && (
                  <span className="absolute -right-0.5 -bottom-0.5 flex size-3.5 items-center justify-center rounded-full border border-surface bg-brand text-background">
                    <Check className="size-2" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-1.5 truncate text-center text-[11px] text-muted-foreground">
          {hoverId ? "预览" : "当前"}：
          <strong className="font-medium text-foreground">
            {displayMeta.name}
          </strong>{" "}
          · {displayTagline}
        </p>
      </div>
      </div>
    </div>
  );
}

import { JokerBoxMark } from "@/components/JokerBoxMark";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { cn } from "@/lib/utils";

// 路由级加载态（曜石细环胶囊）：供 app / (front) / console 三处 loading.tsx 复用。
// Server Component（不含 "use client"）。
export function RouteLoading({
  label = "正在加载…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        OBSIDIAN_INK_VARS,
        "flex min-h-[60vh] flex-1 items-center justify-center px-6 py-16",
        className,
      )}
    >
      <div
        className="inline-flex items-center gap-3.5 rounded-full border border-(--ink-line) bg-(--ink) px-4 py-2.5 text-(--ink-fg) shadow-lg"
        style={{
          backgroundImage:
            "radial-gradient(120% 100% at 15% 0%, color-mix(in oklab, var(--brand) 16%, transparent), transparent 65%)",
        }}
      >
        <span className="relative flex size-8 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-white/12 border-t-(--ink-brand) motion-safe:animate-spin"
          />
          <JokerBoxMark className="size-4.5" />
        </span>
        <span className="pr-1 text-xs font-medium tracking-wide text-(--ink-fg)">
          {label}
        </span>
      </div>
    </div>
  );
}

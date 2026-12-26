"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Home } from "lucide-react";
import { AppearanceMenu } from "@/components/AppearanceMenu";
import { JokerBoxMark } from "@/components/JokerBoxMark";
import { LogoMark } from "@/components/LogoMark";
import { JokerWingCard } from "@/components/auth/JokerWingCard";
import { Button } from "@/components/ui/button";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { cn } from "@/lib/utils";

interface AuthShellProps {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  children: ReactNode;
  /** 密码输入时两翼曜石护牌自动向主牌后方收拢 */
  cardFaceDown?: boolean;
  /** 报错次数计数，触发主牌轻颤与边光警示 */
  errorCount?: number;
  /** 提交成功时护牌舒展、主牌轻浮 */
  success?: boolean;
}

/**
 * 方案 B：曜石牌匣（Obsidian Deck Card）。
 * - 极净径向淡光舞台 + 顶栏（Logo + 首页 + 外观切换）
 * - 中央双材质曜石主牌（上段曜石金属头含登录/注册切换，下段温润表单面）
 * - 左右两张菱格曜石护牌，聚焦密码自动收拢，点击可手动展开/收起
 */
export function AuthShell({
  mode,
  title,
  subtitle,
  children,
  cardFaceDown = false,
  errorCount = 0,
  success = false,
}: AuthShellProps) {
  const mainCardRef = useRef<HTMLDivElement>(null);
  const tapRef = useRef<HTMLDivElement>(null);

  // 手动点击护牌覆盖：密码聚焦态变化时自动交回控制权（无 effect setState）
  const [manualOverride, setManualOverride] = useState<{
    forFaceDown: boolean;
    value: boolean;
  } | null>(null);

  const isTucked =
    manualOverride && manualOverride.forFaceDown === cardFaceDown
      ? manualOverride.value
      : cardFaceDown;

  function handleToggleWings() {
    setManualOverride({ forFaceDown: cardFaceDown, value: !isTucked });
  }

  // 报错轻颤 + 主牌边光瞬闪（纯 DOM 动画，零额外 React 重渲染）
  useEffect(() => {
    if (errorCount <= 0) return;
    const tapEl = tapRef.current;
    const cardEl = mainCardRef.current;
    if (!tapEl || !cardEl) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    tapEl.classList.remove("auth-card-tap");
    void tapEl.offsetWidth;
    tapEl.classList.add("auth-card-tap");
    cardEl.classList.add("auth-card-error-ring");

    const timer = window.setTimeout(() => {
      tapEl.classList.remove("auth-card-tap");
      cardEl.classList.remove("auth-card-error-ring");
    }, 420);

    return () => window.clearTimeout(timer);
  }, [errorCount]);

  return (
    <main
      className={cn(
        OBSIDIAN_INK_VARS,
        "relative flex min-h-screen flex-col overflow-hidden bg-background",
      )}
      style={{
        backgroundImage:
          "radial-gradient(60% 45% at 50% 42%, color-mix(in oklab, var(--brand) 7%, transparent), transparent 72%)",
      }}
    >
      {/* 顶部栏（Logo + 首页 + 外观切换） */}
      <header className="relative z-20 flex items-center justify-between px-6 pt-6 sm:px-10 lg:px-12">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <LogoMark className="size-8" />
          <span className="font-brand text-lg font-semibold tracking-tight text-foreground">
            Joker Box
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="text-muted-foreground"
          >
            <Link href="/">
              <Home className="size-3.5" />
              <span className="hidden sm:inline">首页</span>
            </Link>
          </Button>
          <AppearanceMenu className="rounded-full" />
        </div>
      </header>

      {/* 中央曜石牌匣 + 两翼护牌 */}
      <section className="relative z-10 flex flex-1 items-center justify-center px-5 py-8">
        <div className="auth-deck-enter w-full max-w-[436px]">
          <div ref={tapRef} className="relative">
            <JokerWingCard
              side="left"
              tucked={isTucked}
              success={success}
              onToggle={handleToggleWings}
            />
            <JokerWingCard
              side="right"
              tucked={isTucked}
              success={success}
              onToggle={handleToggleWings}
            />

            <div
              ref={mainCardRef}
              className={cn(
                "relative z-10 overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-2xl transition-transform duration-300 dark:border-white/10",
                success && "-translate-y-1.5 scale-[1.01]",
              )}
            >
              {/* 曜石金属头部 */}
              <div
                className="border-b border-(--ink-line) bg-(--ink) px-7 py-5 text-(--ink-fg)"
                style={{
                  backgroundImage:
                    "radial-gradient(110% 90% at 10% 0%, color-mix(in oklab, var(--brand) 18%, transparent), transparent 62%)",
                }}
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/14 bg-white/8">
                    <JokerBoxMark className="size-7" />
                  </span>
                  <div className="min-w-0">
                    <h1 className="font-brand text-xl font-semibold tracking-tight text-(--ink-fg)">
                      {title}
                    </h1>
                    <p className="mt-0.5 truncate text-xs text-(--ink-muted)">
                      {subtitle}
                    </p>
                  </div>
                </div>

                <nav
                  aria-label="切换登录或注册"
                  className="mt-4 grid grid-cols-2 rounded-lg border border-white/12 bg-white/[0.04] p-0.5"
                >
                  <Link
                    href="/login"
                    aria-current={mode === "login" ? "page" : undefined}
                    className={cn(
                      "rounded-md py-1.5 text-center text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand)/55",
                      mode === "login"
                        ? "bg-white/14 text-(--ink-fg) ring-1 ring-(color:--ink-brand)/40"
                        : "text-(--ink-muted) hover:text-(--ink-fg)",
                    )}
                  >
                    登录
                  </Link>
                  <Link
                    href="/register"
                    aria-current={mode === "register" ? "page" : undefined}
                    className={cn(
                      "rounded-md py-1.5 text-center text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand)/55",
                      mode === "register"
                        ? "bg-white/14 text-(--ink-fg) ring-1 ring-(color:--ink-brand)/40"
                        : "text-(--ink-muted) hover:text-(--ink-fg)",
                    )}
                  >
                    注册
                  </Link>
                </nav>
              </div>

              {/* 温润表单区 */}
              <div className="px-7 py-6">{children}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 底部标语 */}
      <footer className="relative z-20 flex items-center justify-center px-6 pb-7">
        <p className="text-xs tracking-[0.18em] text-muted-foreground">
          ALL IN 是种智慧
        </p>
      </footer>
    </main>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Home } from "lucide-react";
import { AppearanceMenu } from "@/components/AppearanceMenu";
import { JesterHat } from "@/components/JesterHat";
import { LogoMark } from "@/components/LogoMark";
import { Button } from "@/components/ui/button";
import { JokerWingCard } from "@/components/auth/JokerWingCard";
import { cn } from "@/lib/utils";

const JOKER_LETTERS = ["J", "O", "K", "E", "R"] as const;

function MainCardCornerIndex({ inverted = false }: { inverted?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute hidden flex-col items-center leading-none select-none sm:flex",
        inverted ? "right-3.5 bottom-3.5 rotate-180" : "top-3.5 left-3.5",
      )}
    >
      <div className="font-brand flex flex-col items-center gap-[2px] text-[9px] font-semibold tracking-[0.04em] text-brand/45">
        {JOKER_LETTERS.map((ch) => (
          <span key={ch}>{ch}</span>
        ))}
      </div>
      <span className="mt-1 h-1 w-1 rotate-45 bg-brand-2/65" />
    </div>
  );
}

interface AuthShellProps {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  children: ReactNode;
  /** 密码输入时两翼手牌自动「收拢扣牌」 */
  cardFaceDown?: boolean;
  /** 报错次数计数，触发主牌轻颤与边光警示 */
  errorCount?: number;
  /** 提交成功时的「ALL IN 摊牌」反馈 */
  success?: boolean;
}

/**
 * 方案 A：全屏牌桌 · 牌面即入口。
 * - 全屏绒面牌桌 + 鼠标台灯织纹提亮 + 底层超大字标反向视差 + 桌缘金轨
 * - 中央收藏级实体主牌承载表单（双细线牌框、1.5px 金属折边追光、打字锁平）
 * - 左右 4 张活手牌扇面护航（随鼠标呼吸视差、输密码自动收拢扣牌、点开明文重新摊牌）
 * - 底部仅保留「ALL IN 是一种智慧」牌桌铭牌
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
  const tableRef = useRef<HTMLElement>(null);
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

  // 全屏单 RAF 阻尼指针物理循环（写 CSS 变量，收敛自动停帧）
  useEffect(() => {
    const table = tableRef.current;
    if (!table) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const current = {
      nx: 0,
      ny: 0,
      lampX: window.innerWidth * 0.5,
      lampY: window.innerHeight * 0.46,
      lampO: 0,
      cardMx: 220,
      cardMy: 160,
      rimO: 0.25,
      foilO: 0.22,
    };

    const target = { ...current };

    let rafId = 0;
    let running = false;

    const clamp = (v: number, min: number, max: number) =>
      Math.max(min, Math.min(max, v));

    const applyVars = () => {
      const cardRx = -current.ny * 2.6;
      const cardRy = current.nx * 3.1;
      const wingRx = -current.ny * 8.5;
      const wingRy = current.nx * 9.5;
      const wingShiftX = current.nx * 14;
      const wingShiftY = current.ny * 9;
      const wmX = -current.nx * 10;
      const wmY = -current.ny * 7;
      const shadowX = -current.nx * 16;
      const shadowY = 20 - current.ny * 10;
      const foilX = 50 + current.nx * 44;
      const foilY = 50 + current.ny * 44;

      table.style.setProperty("--lamp-x", `${current.lampX.toFixed(1)}px`);
      table.style.setProperty("--lamp-y", `${current.lampY.toFixed(1)}px`);
      table.style.setProperty("--lamp-o", current.lampO.toFixed(3));
      table.style.setProperty("--wm-x", `${wmX.toFixed(2)}px`);
      table.style.setProperty("--wm-y", `${wmY.toFixed(2)}px`);
      table.style.setProperty("--card-rx", `${cardRx.toFixed(2)}deg`);
      table.style.setProperty("--card-ry", `${cardRy.toFixed(2)}deg`);
      table.style.setProperty("--card-mx", `${current.cardMx.toFixed(1)}px`);
      table.style.setProperty("--card-my", `${current.cardMy.toFixed(1)}px`);
      table.style.setProperty("--card-rim-o", current.rimO.toFixed(3));
      table.style.setProperty("--wing-shift-x", `${wingShiftX.toFixed(2)}px`);
      table.style.setProperty("--wing-shift-y", `${wingShiftY.toFixed(2)}px`);
      table.style.setProperty("--wing-rx", `${wingRx.toFixed(2)}deg`);
      table.style.setProperty("--wing-ry", `${wingRy.toFixed(2)}deg`);
      table.style.setProperty("--foil-x", `${foilX.toFixed(1)}%`);
      table.style.setProperty("--foil-y", `${foilY.toFixed(1)}%`);
      table.style.setProperty("--foil-o", current.foilO.toFixed(3));
      table.style.setProperty("--shadow-x-off", `${shadowX.toFixed(2)}px`);
      table.style.setProperty("--shadow-y-off", `${shadowY.toFixed(2)}px`);
    };

    const tick = () => {
      current.nx += (target.nx - current.nx) * 0.1;
      current.ny += (target.ny - current.ny) * 0.1;
      current.lampX += (target.lampX - current.lampX) * 0.16;
      current.lampY += (target.lampY - current.lampY) * 0.16;
      current.lampO += (target.lampO - current.lampO) * 0.12;
      current.cardMx += (target.cardMx - current.cardMx) * 0.2;
      current.cardMy += (target.cardMy - current.cardMy) * 0.2;
      current.rimO += (target.rimO - current.rimO) * 0.14;
      current.foilO += (target.foilO - current.foilO) * 0.12;

      applyVars();

      const settled =
        Math.abs(target.nx - current.nx) < 0.001 &&
        Math.abs(target.ny - current.ny) < 0.001 &&
        Math.abs(target.lampX - current.lampX) < 0.25 &&
        Math.abs(target.lampY - current.lampY) < 0.25 &&
        Math.abs(target.lampO - current.lampO) < 0.002 &&
        Math.abs(target.cardMx - current.cardMx) < 0.25 &&
        Math.abs(target.cardMy - current.cardMy) < 0.25 &&
        Math.abs(target.rimO - current.rimO) < 0.002 &&
        Math.abs(target.foilO - current.foilO) < 0.002;

      if (settled) {
        running = false;
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (running) return;
      running = true;
      rafId = window.requestAnimationFrame(tick);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const tableRect = table.getBoundingClientRect();
      if (tableRect.width === 0 || tableRect.height === 0) return;

      target.lampX = e.clientX - tableRect.left;
      target.lampY = e.clientY - tableRect.top;
      target.lampO = 1;

      const cx = tableRect.left + tableRect.width / 2;
      const cy = tableRect.top + tableRect.height / 2;
      target.nx = clamp((e.clientX - cx) / (tableRect.width * 0.45), -1, 1);
      target.ny = clamp((e.clientY - cy) / (tableRect.height * 0.45), -1, 1);
      target.foilO = 0.68;

      const cardEl = mainCardRef.current;
      if (cardEl) {
        const cr = cardEl.getBoundingClientRect();
        target.cardMx = e.clientX - cr.left;
        target.cardMy = e.clientY - cr.top;
        target.rimO = 0.92;
      }

      ensureLoop();
    };

    const handleReset = () => {
      target.nx = 0;
      target.ny = 0;
      target.lampO = 0;
      target.rimO = 0.25;
      target.foilO = 0.22;
      ensureLoop();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handleReset);
    window.addEventListener("blur", handleReset);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handleReset);
      window.removeEventListener("blur", handleReset);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <main
      ref={tableRef}
      className="auth-table felt-pattern relative flex min-h-screen flex-col overflow-hidden bg-background"
    >
      {/* 桌缘柔和暗角 */}
      <div className="auth-table-vignette pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* 鼠标处台灯光晕（精准照亮绒面菱格织纹） */}
      <div className="auth-table-lamp pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* 底层巨幅字标压纹（随指针缓慢反向视差） */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
      >
        <span className="auth-table-watermark font-brand whitespace-nowrap text-[clamp(5.5rem,17vw,15rem)] font-semibold tracking-[0.06em] text-brand/[0.042] dark:text-brand/[0.055]">
          JOKER BOX
        </span>
      </div>

      {/* 牌桌内嵌金轨边框 + 四角微刻折角 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3.5 rounded-sm border border-brand/14 sm:inset-5 lg:inset-7"
      >
        <span className="absolute -top-px -left-px h-3.5 w-3.5 border-t border-l border-brand/45" />
        <span className="absolute -top-px -right-px h-3.5 w-3.5 border-t border-r border-brand/45" />
        <span className="absolute -bottom-px -left-px h-3.5 w-3.5 border-b border-l border-brand/45" />
        <span className="absolute -right-px -bottom-px h-3.5 w-3.5 border-r border-b border-brand/45" />
      </div>

      {/* 顶部荷官栏（Logo + 首页 + 外观切换） */}
      <header className="relative z-20 flex items-center justify-between px-7 pt-6 sm:px-10 sm:pt-8 lg:px-12 lg:pt-10">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 focus-visible:outline-none"
        >
          <LogoMark className="h-8 w-6.5" />
          <span className="font-brand text-lg font-semibold tracking-tight text-foreground">
            Joker Box
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
            <Link href="/">
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">首页</span>
            </Link>
          </Button>
          <AppearanceMenu />
        </div>
      </header>

      {/* 牌桌中央：收藏级主牌表单 + 两翼动态手牌扇面 */}
      <section className="relative z-10 flex flex-1 items-center justify-center px-5 py-6 sm:px-8 sm:py-8">
        <div className="auth-deck-enter w-full max-w-[440px]">
          <div
            ref={tapRef}
            data-tucked={isTucked ? "true" : "false"}
            data-success={success ? "true" : "false"}
            className="auth-deck-stage relative"
          >
            {/* 牌叠投射阴影 */}
            <div
              aria-hidden="true"
              className="auth-deck-shadow pointer-events-none absolute inset-x-4 top-6 -bottom-2 rounded-[22px]"
            />

            {/* 外翼左衬牌（lg+ 展示完整 5 牌扇面） */}
            <div className="auth-wing-slot auth-wing-left-outer hidden lg:block">
              <JokerWingCard backOnly />
            </div>

            {/* 外翼右衬牌（lg+） */}
            <div className="auth-wing-slot auth-wing-right-outer hidden lg:block">
              <JokerWingCard backOnly />
            </div>

            {/* 内翼左百搭护牌（md+，密码聚焦自动收拢翻背，可点击把玩） */}
            <div className="auth-wing-slot auth-wing-left-inner hidden md:block">
              <JokerWingCard faceDown={isTucked} onToggle={handleToggleWings} />
            </div>

            {/* 内翼右百搭护牌（md+，密码聚焦自动收拢翻背，可点击把玩） */}
            <div className="auth-wing-slot auth-wing-right-inner hidden md:block">
              <JokerWingCard faceDown={isTucked} onToggle={handleToggleWings} />
            </div>

            {/* ===== 中央实体收藏级主牌（表单即牌面） ===== */}
            <div
              ref={mainCardRef}
              data-success={success ? "true" : "false"}
              className="auth-main-card relative z-10 overflow-hidden rounded-[16px] border border-brand/30 bg-surface px-7 py-7 sm:px-10 sm:py-8"
            >
              {/* 1.5px 金属折边追光 */}
              <div
                aria-hidden="true"
                className="auth-card-rim-glow pointer-events-none absolute inset-0 rounded-[16px]"
              />

              {/* 内嵌双细线精雕牌框 + 四角斜刻 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2.5 rounded-[10px] border border-brand/16"
              >
                <span className="absolute -top-px -left-px h-2.5 w-2.5 border-t border-l border-brand/45" />
                <span className="absolute -top-px -right-px h-2.5 w-2.5 border-t border-r border-brand/45" />
                <span className="absolute -bottom-px -left-px h-2.5 w-2.5 border-b border-l border-brand/45" />
                <span className="absolute -right-px -bottom-px h-2.5 w-2.5 border-r border-b border-brand/45" />
              </div>

              {/* 牌角竖排 JOKER 印记（左上 & 右下倒置，静谧留白不干扰录入） */}
              <MainCardCornerIndex />
              <MainCardCornerIndex inverted />

              {/* 牌面内容区 */}
              <div className="relative z-10">
                {/* 顶部压印徽章 + 标题 */}
                <div className="flex flex-col items-center text-center">
                  <div
                    aria-hidden="true"
                    className="flex h-12 w-12 items-center justify-center rounded-full border border-brand/30 bg-background/75 shadow-2xs"
                  >
                    <JesterHat className="h-7 w-7 text-brand" />
                  </div>
                  <h1 className="mt-3.5 text-2xl font-semibold tracking-tight text-foreground">
                    {title}
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
                </div>

                {/* 登录 / 注册 切牌分段切换 */}
                <nav
                  aria-label="切换登录或注册"
                  className="mt-5 grid grid-cols-2 rounded-lg border border-border/80 bg-background/70 p-1"
                >
                  <Link
                    href="/login"
                    aria-current={mode === "login" ? "page" : undefined}
                    className={cn(
                      "rounded-md py-1.5 text-center text-sm font-medium transition-all",
                      mode === "login"
                        ? "border border-brand/25 bg-surface text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    登录
                  </Link>
                  <Link
                    href="/register"
                    aria-current={mode === "register" ? "page" : undefined}
                    className={cn(
                      "rounded-md py-1.5 text-center text-sm font-medium transition-all",
                      mode === "register"
                        ? "border border-brand/25 bg-surface text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    注册
                  </Link>
                </nav>

                {/* 表单插槽 */}
                <div className="mt-6">{children}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 底部牌桌铭牌：仅一句 ALL IN 是一种智慧 */}
      <footer className="relative z-20 flex items-center justify-center px-6 pb-6 sm:pb-8 lg:pb-10">
        <div className="flex items-center gap-3.5 text-muted-foreground">
          <span aria-hidden="true" className="h-px w-8 bg-brand/35 sm:w-12" />
          <p className="text-xs tracking-[0.18em] sm:text-[13px]">
            ALL IN 是一种智慧
          </p>
          <span aria-hidden="true" className="h-px w-8 bg-brand/35 sm:w-12" />
        </div>
      </footer>
    </main>
  );
}

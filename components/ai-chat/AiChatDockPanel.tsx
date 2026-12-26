"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import {
  BotMessageSquare,
  Maximize2,
  PanelRight,
  PictureInPicture2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useSidebar } from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  AI_AUTO_COLLAPSE_SIDEBAR_BREAKPOINT,
  AI_CHAT_ROUTE,
  AI_PANEL_MIN_WIDTH,
  useAiChatContext,
} from "./AiChatProvider";
import { AiChatWorkspace } from "./AiChatWorkspace";

// 面板顶部轻量标题栏：标识 + 停靠/悬浮切换（宽屏） + 全屏打开（策略 A：有 /chat 权限才显） + 关闭。
function PanelChromeBar({
  showModeToggle,
  variant = "airy",
}: {
  showModeToggle: boolean;
  variant?: "airy" | "crafted";
}) {
  const ctx = useAiChatContext();
  const router = useRouter();
  if (!ctx) return null;

  const isDock = ctx.mode === "dock";

  return (
    <div
      className={cn(
        "flex h-12 shrink-0 items-center justify-between gap-2 border-b px-3",
        variant === "crafted"
          ? "border-border/70 bg-surface/60"
          : "border-border/40 bg-transparent",
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <BotMessageSquare className="h-4 w-4 shrink-0 text-brand" />
        <span className="truncate text-sm font-medium">AI 助手</span>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        {showModeToggle && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={ctx.toggleMode}
                aria-label={isDock ? "切换为悬浮面板" : "停靠并挤压页面"}
              >
                {isDock ? (
                  <PictureInPicture2 className="h-3.5 w-3.5" />
                ) : (
                  <PanelRight className="h-3.5 w-3.5" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {isDock ? "切换为悬浮面板" : "停靠并挤压页面"}
            </TooltipContent>
          </Tooltip>
        )}

        {ctx.canAccessFullChat && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => {
                  ctx.closePanel();
                  router.push(AI_CHAT_ROUTE);
                }}
                aria-label="在全屏页打开"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>在全屏页打开</TooltipContent>
          </Tooltip>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={ctx.closePanel}
              aria-label="关闭 AI 助手"
            >
              <X className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>关闭 (Ctrl+.)</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}

// 面板左边缘拖拽调宽手柄：宽热区 + 品牌色高亮线 + 双击复位默认宽度。
// 使用 setPointerCapture 防止高速拖动或经过 iframe/画布时丢焦。
function ResizeHandle() {
  const ctx = useAiChatContext();
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const latestWidthRef = useRef<number>(ctx?.effectiveWidth ?? AI_PANEL_MIN_WIDTH);

  useEffect(() => {
    if (!ctx?.dragging) return;
    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    return () => {
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
    };
  }, [ctx?.dragging]);

  if (!ctx) return null;

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!ctx || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startWidth: ctx.effectiveWidth };
    latestWidthRef.current = ctx.effectiveWidth;
    ctx.setDragging(true);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!ctx || !dragRef.current) return;
    const delta = dragRef.current.startX - e.clientX;
    const next = Math.min(
      Math.max(dragRef.current.startWidth + delta, AI_PANEL_MIN_WIDTH),
      ctx.maxAllowedWidth,
    );
    latestWidthRef.current = next;
    ctx.setWidth(next, false);
  }

  function finishDrag(e: PointerEvent<HTMLDivElement>) {
    if (!ctx || !dragRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    ctx.setWidth(latestWidthRef.current, true);
    ctx.setDragging(false);
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="拖拽调整 AI 助手宽度，双击复位"
      title="拖拽调整宽度（双击复位）"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onDoubleClick={ctx.resetWidth}
      className="group/resize absolute inset-y-0 -left-1 z-30 flex w-2 cursor-col-resize items-center justify-center touch-none"
    >
      <div
        className={cn(
          "h-full w-0.5 transition-colors",
          ctx.dragging
            ? "bg-brand"
            : "bg-transparent group-hover/resize:bg-brand/70",
        )}
      />
    </div>
  );
}

// 右侧 AI 助手面板宿主：
// - 窄屏 (< 1024px)：退化为 Sheet 抽屉；
// - 宽屏悬浮态 (float)：无遮罩固定右侧浮层（可拖拽调宽）；
// - 宽屏停靠态 (dock)：作为 Flex 右侧兄弟节点挤压主区（front-top 用 sticky h-svh 随页面滚动吸顶；shell 用 h-svh）。
// 在独立全屏页 /chat 时自动隐藏，不与主工作台冲突。
export function AiChatDockPanel({
  variant = "front-side",
}: {
  variant?: "front-top" | "front-side" | "console";
}) {
  const ctx = useAiChatContext();
  if (!ctx || ctx.isChatRoute) return null;

  const { open, mode, canDock, effectiveWidth, dragging, openPanel, closePanel } =
    ctx;
  const isConsole = variant === "console";
  const barVariant = isConsole ? "crafted" : "airy";

  // 窄屏：自动退化为抽屉
  if (!canDock) {
    return (
      <Sheet open={open} onOpenChange={(v) => (v ? openPanel() : closePanel())}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
        >
          <SheetTitle className="sr-only">AI 助手</SheetTitle>
          <PanelChromeBar showModeToggle={false} variant={barVariant} />
          <AiChatWorkspace />
        </SheetContent>
      </Sheet>
    );
  }

  // 宽屏无遮罩悬浮面板
  if (mode === "float") {
    if (!open) return null;
    return (
      <aside
        aria-label="AI 助手"
        style={{ width: effectiveWidth }}
        className={cn(
          "fixed top-0 right-0 z-50 flex h-svh flex-col border-l shadow-2xl",
          isConsole
            ? "border-border/80 bg-surface"
            : "border-border/50 bg-surface/90 backdrop-blur-xl",
        )}
      >
        <ResizeHandle />
        <div className="flex h-full w-full flex-col overflow-hidden">
          <PanelChromeBar showModeToggle variant={barVariant} />
          <AiChatWorkspace />
        </div>
      </aside>
    );
  }

  // 宽屏停靠挤压面板
  return (
    <aside
      aria-label="AI 助手"
      aria-hidden={!open}
      style={{ width: open ? effectiveWidth : 0 }}
      className={cn(
        "relative shrink-0",
        variant === "front-top"
          ? "self-start sticky top-0 z-30 h-svh bg-surface/85 backdrop-blur-xl"
          : isConsole
            ? "z-20 h-svh bg-transparent"
            : "z-20 h-svh bg-surface/85 backdrop-blur-xl",
        open
          ? isConsole
            ? "py-2 pr-2"
            : "border-l border-border/50"
          : "pointer-events-none overflow-hidden border-l-0 p-0",
        dragging ? "transition-none" : "transition-[width] duration-200 ease-out",
      )}
    >
      {open && (
        <>
          <ResizeHandle />
          <div
            className={cn(
              "flex h-full w-full flex-col overflow-hidden",
              isConsole &&
                "rounded-[calc(var(--radius)*1.4)] border border-border/80 bg-surface shadow-xs",
            )}
          >
            <PanelChromeBar showModeToggle variant={barVariant} />
            <AiChatWorkspace />
          </div>
        </>
      )}
    </aside>
  );
}

// 窄桌面 (< 1440px) 打开右侧挤压停靠面板时，自动把左侧 Sidebar 收成图标模式给主区腾空间；
// 用户后续仍可随时手动展开左栏。必须放在 SidebarProvider 内。
export function AiSidebarAutoCollapse() {
  const ctx = useAiChatContext();
  const sidebar = useSidebar();
  const prevDockRef = useRef(false);
  const dockActive = ctx?.dockActive ?? false;

  useEffect(() => {
    const justDocked = dockActive && !prevDockRef.current;
    prevDockRef.current = dockActive;
    if (
      justDocked &&
      window.innerWidth < AI_AUTO_COLLAPSE_SIDEBAR_BREAKPOINT &&
      sidebar.open
    ) {
      sidebar.setOpen(false);
    }
  }, [dockActive, sidebar]);

  return null;
}

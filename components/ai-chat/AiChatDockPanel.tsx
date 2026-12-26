"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import {
  History,
  Maximize2,
  PanelRight,
  PictureInPicture2,
  SquarePen,
  X,
} from "lucide-react";
import { JokerBoxMark } from "@/components/JokerBoxMark";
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

// 方案 B 单层极简通透顶栏：合并原双层顶栏，释放垂直阅读高度。
// 左：品牌标识 + 标题；右：新建 / 历史 / 停靠悬浮切换 / 全屏打开（有 /chat 权限才显） / 关闭。
function PanelChromeBar({
  showModeToggle,
  showSessions,
  onNewSession,
  onToggleSessions,
}: {
  showModeToggle: boolean;
  showSessions: boolean;
  onNewSession: () => void;
  onToggleSessions: () => void;
}) {
  const ctx = useAiChatContext();
  const router = useRouter();
  if (!ctx) return null;

  const isDock = ctx.mode === "dock";
  const iconBtnClass =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground";

  return (
    <header className="flex h-11 shrink-0 items-center justify-between gap-2 px-3.5">
      <div className="flex min-w-0 items-center gap-2">
        <JokerBoxMark className="size-4.5" />
        <span className="truncate font-brand text-sm text-foreground">AI 助手</span>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className={iconBtnClass}
              onClick={onNewSession}
              aria-label="新建会话"
            >
              <SquarePen className="h-3.5 w-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>新建会话</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className={cn(
                iconBtnClass,
                showSessions && "bg-brand/15 text-foreground hover:bg-brand/20",
              )}
              onClick={onToggleSessions}
              aria-label="历史会话"
              aria-pressed={showSessions}
            >
              <History className="h-3.5 w-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>历史会话</TooltipContent>
        </Tooltip>

        {showModeToggle && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className={iconBtnClass}
                onClick={ctx.toggleMode}
                aria-label={isDock ? "切换为悬浮面板" : "停靠并挤压页面"}
              >
                {isDock ? (
                  <PictureInPicture2 className="h-3.5 w-3.5" />
                ) : (
                  <PanelRight className="h-3.5 w-3.5" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent>
              {isDock ? "切换为悬浮面板" : "停靠并挤压页面"}
            </TooltipContent>
          </Tooltip>
        )}

        {ctx.canAccessFullChat && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className={iconBtnClass}
                onClick={() => {
                  ctx.closePanel();
                  router.push(AI_CHAT_ROUTE);
                }}
                aria-label="在全屏页打开"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>在全屏页打开</TooltipContent>
          </Tooltip>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className={iconBtnClass}
              onClick={ctx.closePanel}
              aria-label="关闭 AI 助手"
            >
              <X className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>关闭 (Ctrl+.)</TooltipContent>
        </Tooltip>
      </div>
    </header>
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
      className="group/resize absolute inset-y-2 -left-1 z-30 flex w-2 cursor-col-resize touch-none items-center justify-center"
    >
      <div
        className={cn(
          "h-full w-0.5 rounded-full transition-colors",
          ctx.dragging
            ? "bg-brand"
            : "bg-transparent group-hover/resize:bg-brand/70",
        )}
      />
    </div>
  );
}

// 右侧 AI 助手面板宿主（方案 B 浮岛书斋）：
// - 窄屏 (< 1024px)：退化为毛玻璃 Sheet 抽屉；
// - 宽屏悬浮态 (float)：无遮罩圆角浮岛（fixed top-2 right-2 bottom-2，可拖拽调宽）；
// - 宽屏停靠态 (dock)：Flex 右侧兄弟节点挤压主区，留呼吸边距展示圆角浮岛（front-top 用 sticky h-svh）。
// 在独立全屏页 /chat 时自动隐藏，不与主工作台冲突。
export function AiChatDockPanel({
  variant = "front-side",
}: {
  variant?: "front-top" | "front-side" | "console";
}) {
  const ctx = useAiChatContext();
  const [showSessions, setShowSessions] = useState(false);

  if (!ctx || ctx.isChatRoute) return null;

  const { chat, open, mode, canDock, effectiveWidth, dragging, openPanel, closePanel } =
    ctx;
  const isConsole = variant === "console";

  const handleNewSession = () => {
    chat.newSession();
    setShowSessions(false);
  };
  const handleToggleSessions = () => setShowSessions((s) => !s);
  const handleCloseSessions = () => setShowSessions(false);

  const shellContent = (showModeToggle: boolean) => (
    <>
      <PanelChromeBar
        showModeToggle={showModeToggle}
        showSessions={showSessions}
        onNewSession={handleNewSession}
        onToggleSessions={handleToggleSessions}
      />
      <AiChatWorkspace
        showSessions={showSessions}
        onCloseSessions={handleCloseSessions}
      />
    </>
  );

  // 窄屏：自动退化为毛玻璃抽屉
  if (!canDock) {
    return (
      <Sheet open={open} onOpenChange={(v) => (v ? openPanel() : closePanel())}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="flex w-full flex-col gap-0 border-l border-border/55 bg-surface/95 p-0 backdrop-blur-xl sm:max-w-md"
        >
          <SheetTitle className="sr-only">AI 助手</SheetTitle>
          {shellContent(false)}
        </SheetContent>
      </Sheet>
    );
  }

  // 宽屏无遮罩悬浮浮岛
  if (mode === "float") {
    if (!open) return null;
    return (
      <aside
        aria-label="AI 助手"
        style={{ width: effectiveWidth }}
        className={cn(
          "fixed top-2 right-2 bottom-2 z-50 flex h-[calc(100svh-1rem)] max-w-[calc(100vw-1rem)] flex-col rounded-2xl border shadow-2xl",
          isConsole
            ? "border-border/75 bg-surface/95 backdrop-blur-xl"
            : "border-border/60 bg-surface/92 backdrop-blur-xl",
        )}
      >
        <ResizeHandle />
        <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl">
          {shellContent(true)}
        </div>
      </aside>
    );
  }

  // 宽屏停靠挤压浮岛
  return (
    <aside
      aria-label="AI 助手"
      aria-hidden={!open}
      style={{ width: open ? effectiveWidth : 0 }}
      className={cn(
        "relative shrink-0 bg-transparent",
        variant === "front-top"
          ? "sticky top-0 z-30 h-svh self-start"
          : "z-20 h-svh",
        open ? "py-2 pr-2" : "pointer-events-none overflow-hidden p-0",
        dragging ? "transition-none" : "transition-[width] duration-200 ease-out",
      )}
    >
      {open && (
        <>
          <ResizeHandle />
          <div
            className={cn(
              "flex h-full w-full flex-col overflow-hidden rounded-2xl border",
              isConsole
                ? "border-border/75 bg-surface shadow-xs"
                : "border-border/55 bg-surface/88 shadow-sm backdrop-blur-xl",
            )}
          >
            {shellContent(true)}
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

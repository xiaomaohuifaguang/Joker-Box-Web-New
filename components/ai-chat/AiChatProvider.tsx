"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { readLastChatSessionId, useAiChat } from "@/hooks/useAiChat";
import { useAuth } from "@/hooks/useAuth";
import { useAccess } from "@/hooks/useAccess";
import { useMounted } from "@/hooks/useMounted";
import { hasRouteAccess } from "@/lib/nav-match";
import { PERMISSION_SCOPE } from "@/types";

export type AiPanelMode = "dock" | "float";

export const AI_PANEL_MIN_WIDTH = 340;
export const AI_PANEL_DEFAULT_WIDTH = 420;
export const AI_PANEL_MAX_WIDTH = 720;
export const AI_PANEL_MIN_MAIN_WIDTH = 520;
export const AI_DOCK_BREAKPOINT = 1024;
export const AI_AUTO_COLLAPSE_SIDEBAR_BREAKPOINT = 1440;
export const AI_CHAT_ROUTE = "/chat";

const MODE_STORAGE_KEY = "ai-chat-panel-mode";
const WIDTH_STORAGE_KEY = "ai-chat-panel-width";

function readStoredMode(): AiPanelMode {
  try {
    return localStorage.getItem(MODE_STORAGE_KEY) === "float" ? "float" : "dock";
  } catch {
    return "dock";
  }
}

function readStoredWidth(): number {
  try {
    const raw = Number(localStorage.getItem(WIDTH_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= AI_PANEL_MIN_WIDTH) {
      return Math.min(raw, AI_PANEL_MAX_WIDTH);
    }
  } catch {
    // 忽略存储读取失败
  }
  return AI_PANEL_DEFAULT_WIDTH;
}

export interface AiChatContextValue {
  chat: ReturnType<typeof useAiChat>;
  /** 右侧面板（停靠/悬浮/抽屉）是否打开 */
  open: boolean;
  /** 桌面面板形态：dock=右侧挤压停靠 / float=无遮罩悬浮 */
  mode: AiPanelMode;
  /** 用户设置的偏好宽度（持久化值） */
  width: number;
  /** 经当前视口动态钳制后的实际渲染宽度 */
  effectiveWidth: number;
  /** 当前视口允许拖拽的最大宽度 */
  maxAllowedWidth: number;
  /** 视口是否满足桌面停靠/悬浮阈值（>= 1024px） */
  canDock: boolean;
  /** 当前是否处于独立全屏对话页 /chat */
  isChatRoute: boolean;
  /** 当前是否处于桌面挤压停靠展开态（用于同步 --ai-panel-w 与自动折叠左栏） */
  dockActive: boolean;
  /** 正在拖拽调整面板宽度（禁用过渡动画与页面文字选中） */
  dragging: boolean;
  setDragging: (v: boolean) => void;
  openPanel: () => void;
  closePanel: () => void;
  togglePanel: () => void;
  setMode: (mode: AiPanelMode) => void;
  toggleMode: () => void;
  setWidth: (width: number, persist?: boolean) => void;
  resetWidth: () => void;
}

const AiChatContext = createContext<AiChatContextValue | null>(null);

// 根级 AI 会话与面板状态容器（挂在 app/layout.tsx）。
// 未登录或首帧挂载前不挂载内部会话状态机，零多余请求、登出自动清空内存并中止流。
export function AiChatProvider({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  const { authenticated } = useAuth();

  if (!mounted || !authenticated) {
    return (
      <AiChatContext.Provider value={null}>{children}</AiChatContext.Provider>
    );
  }

  return <AiChatAccessGuard>{children}</AiChatAccessGuard>;
}

// 伴随面板与右侧触发器统一跟随 /chat（FRONT 路由权限）显隐：无权限时不挂载状态机与快捷键。
function AiChatAccessGuard({ children }: { children: ReactNode }) {
  const { routes: frontRoutes } = useAccess(PERMISSION_SCOPE.FRONT);

  if (!hasRouteAccess(frontRoutes, AI_CHAT_ROUTE)) {
    return (
      <AiChatContext.Provider value={null}>{children}</AiChatContext.Provider>
    );
  }

  return <AiChatAuthedProvider>{children}</AiChatAuthedProvider>;
}

function AiChatAuthedProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const chat = useAiChat();

  const [open, setOpen] = useState(false);
  const [mode, setModeState] = useState<AiPanelMode>(readStoredMode);
  const [width, setWidthState] = useState<number>(readStoredWidth);
  const [dragging, setDragging] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(
    () => window.innerWidth,
  );

  // 监听视口尺寸变化，实时计算停靠能力与动态最大宽度。
  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isChatRoute = pathname === AI_CHAT_ROUTE;
  const canDock = viewportWidth >= AI_DOCK_BREAKPOINT;
  const maxAllowedWidth = Math.max(
    AI_PANEL_MIN_WIDTH,
    Math.min(AI_PANEL_MAX_WIDTH, viewportWidth - AI_PANEL_MIN_MAIN_WIDTH),
  );
  const effectiveWidth = Math.min(
    Math.max(width, AI_PANEL_MIN_WIDTH),
    maxAllowedWidth,
  );
  const dockActive = open && !isChatRoute && canDock && mode === "dock";

  // 同步根 CSS 变量 --ai-panel-w，供 SystemPromptBanner 等 fixed 元素避让右侧挤压面板。
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--ai-panel-w", dockActive ? `${effectiveWidth}px` : "0px");
    return () => {
      root.style.setProperty("--ai-panel-w", "0px");
    };
  }, [dockActive, effectiveWidth]);

  // 卸载（如刷新/退出登录）时仅本地 detach 断开 SSE，严禁调 chat/stop，保证后台任务持续生成。
  const detachRef = useRef(chat.detach);
  useEffect(() => {
    detachRef.current = chat.detach;
  }, [chat.detach]);
  useEffect(() => {
    return () => {
      detachRef.current();
    };
  }, []);

  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const restorePanelSessionIfNeeded = useCallback(() => {
    if (isChatRoute || chat.sessionId) return;
    const savedSid = readLastChatSessionId();
    if (savedSid) {
      chat.selectSession(savedSid, undefined, { silentOnRestore: true });
    }
  }, [isChatRoute, chat]);

  const openPanel = useCallback(() => {
    chat.init();
    restorePanelSessionIfNeeded();
    setOpen(true);
  }, [chat, restorePanelSessionIfNeeded]);

  const closePanel = useCallback(() => {
    setOpen(false);
  }, []);

  const togglePanel = useCallback(() => {
    if (!openRef.current) {
      chat.init();
      restorePanelSessionIfNeeded();
    }
    setOpen((prev) => !prev);
  }, [chat, restorePanelSessionIfNeeded]);

  const setMode = useCallback((next: AiPanelMode) => {
    setModeState(next);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      // 忽略隐私模式写入失败
    }
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: AiPanelMode = prev === "dock" ? "float" : "dock";
      try {
        localStorage.setItem(MODE_STORAGE_KEY, next);
      } catch {
        // 忽略
      }
      return next;
    });
  }, []);

  const setWidth = useCallback((next: number, persist = false) => {
    const clamped = Math.round(
      Math.min(Math.max(next, AI_PANEL_MIN_WIDTH), AI_PANEL_MAX_WIDTH),
    );
    setWidthState(clamped);
    if (persist) {
      try {
        localStorage.setItem(WIDTH_STORAGE_KEY, String(clamped));
      } catch {
        // 忽略
      }
    }
  }, []);

  const resetWidth = useCallback(() => {
    setWidth(AI_PANEL_DEFAULT_WIDTH, true);
  }, [setWidth]);

  // 全局快捷键：Ctrl/Cmd + . 快速开关右侧 AI 面板（/chat 全屏页下禁用）。
  useEffect(() => {
    if (isChatRoute) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key === ".") {
        e.preventDefault();
        togglePanel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isChatRoute, togglePanel]);

  return (
    <AiChatContext.Provider
      value={{
        chat,
        open,
        mode,
        width,
        effectiveWidth,
        maxAllowedWidth,
        canDock,
        isChatRoute,
        dockActive,
        dragging,
        setDragging,
        openPanel,
        closePanel,
        togglePanel,
        setMode,
        toggleMode,
        setWidth,
        resetWidth,
      }}
    >
      {children}
    </AiChatContext.Provider>
  );
}

export function useAiChatContext(): AiChatContextValue | null {
  return useContext(AiChatContext);
}

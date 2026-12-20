"use client";

import { useEffect, useState } from "react";
import { PanelLeft, SquarePen } from "lucide-react";
import { AiChatHeader } from "@/components/ai-chat/AiChatHeader";
import { AiChatInput } from "@/components/ai-chat/AiChatInput";
import { AiChatMessages } from "@/components/ai-chat/AiChatMessages";
import { useAiChatContext } from "@/components/ai-chat/AiChatProvider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ChatSessionSidebar } from "./ChatSessionSidebar";

// 独立全屏 AI 对话页主体（复用根级 AiChatProvider 会话与消息流）：
// - 桌面端：左侧可折叠历史会话栏 + 右侧居中宽屏对话区（max-w-3xl）；
// - 移动端：左侧会话栏收入抽屉，顶栏一键唤出。
export function ChatFullPage() {
  const ctx = useAiChatContext();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSessionsOpen, setMobileSessionsOpen] = useState(false);

  // 进入全屏页时确保模型与会话已初始化（initedRef 保证只初始化一次）。
  const init = ctx?.chat.init;
  useEffect(() => {
    init?.();
  }, [init]);

  if (!ctx) return null;
  const { chat } = ctx;
  const vision =
    chat.models.find((m) => m.id === chat.modelId)?.vision ?? false;
  const activeSession = chat.sessions.find(
    (s) => s.sessionId === chat.sessionId,
  );
  const displayTitle = activeSession?.title || chat.sessionTitle || "新对话";

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-background">
      {/* 桌面端：左侧可折叠会话栏 */}
      <aside
        aria-label="历史会话"
        className={cn(
          "hidden h-full shrink-0 overflow-hidden transition-[width] duration-200 ease-out md:block",
          sidebarOpen ? "w-64 border-r lg:w-72" : "w-0 border-r-0",
        )}
      >
        {sidebarOpen && (
          <ChatSessionSidebar
            sessions={chat.sessions}
            activeId={chat.sessionId}
            search={chat.sessionSearch}
            loading={chat.loadingSessions}
            loadingMore={chat.loadingMoreSessions}
            hasMore={chat.sessionsHasMore}
            error={chat.sessionsError}
            onSelect={chat.selectSession}
            onNewSession={chat.newSession}
            onSearch={chat.searchSessions}
            onRefresh={chat.refreshSessions}
            onLoadMore={chat.loadMoreSessions}
          />
        )}
      </aside>

      {/* 移动端：左侧抽屉会话栏 */}
      <Sheet open={mobileSessionsOpen} onOpenChange={setMobileSessionsOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 gap-0 p-0"
        >
          <SheetTitle className="sr-only">历史会话</SheetTitle>
          <ChatSessionSidebar
            sessions={chat.sessions}
            activeId={chat.sessionId}
            search={chat.sessionSearch}
            loading={chat.loadingSessions}
            loadingMore={chat.loadingMoreSessions}
            hasMore={chat.sessionsHasMore}
            error={chat.sessionsError}
            onSelect={(sid, title) => {
              chat.selectSession(sid, title);
              setMobileSessionsOpen(false);
            }}
            onNewSession={() => {
              chat.newSession();
              setMobileSessionsOpen(false);
            }}
            onSearch={chat.searchSessions}
            onRefresh={chat.refreshSessions}
            onLoadMore={chat.loadMoreSessions}
          />
        </SheetContent>
      </Sheet>

      {/* 主对话工作区 */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-1.5">
            {/* 桌面折叠钮 */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="hidden h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground md:inline-flex"
                  onClick={() => setSidebarOpen((o) => !o)}
                  aria-label={sidebarOpen ? "收起会话列表" : "展开会话列表"}
                >
                  <PanelLeft className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {sidebarOpen ? "收起会话列表" : "展开会话列表"}
              </TooltipContent>
            </Tooltip>

            {/* 移动抽屉钮 */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground md:hidden"
              onClick={() => setMobileSessionsOpen(true)}
              aria-label="打开会话列表"
            >
              <PanelLeft className="h-4 w-4" />
            </Button>

            {/* 左侧栏折叠时或移动端：顶栏补一个快捷新建会话按钮 */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground",
                    sidebarOpen && "md:hidden",
                  )}
                  onClick={chat.newSession}
                  aria-label="新建会话"
                >
                  <SquarePen className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>新建会话</TooltipContent>
            </Tooltip>

            <span
              className="hidden truncate text-sm font-medium text-foreground/90 lg:inline"
              title={displayTitle}
            >
              {displayTitle}
            </span>
          </div>

          <AiChatHeader
            channels={chat.channels}
            modelId={chat.modelId}
            onModelChange={chat.setModelId}
            loadingModels={chat.loadingModels}
            onRefreshModels={chat.refreshModels}
            stream={chat.stream}
            onStreamChange={chat.setStream}
            showNewSession={false}
            showSessionsToggle={false}
            className="min-w-0 max-w-md flex-1 justify-end border-b-0 p-0"
          />
        </div>

        <AiChatMessages
          centered
          sessionKey={chat.sessionId}
          messages={chat.messages}
          loading={chat.loadingMessages}
          streaming={chat.streaming}
          hasOlder={chat.hasOlderMessages}
          loadingOlder={chat.loadingOlderMessages}
          olderError={chat.olderMessagesError}
          onLoadOlder={chat.loadOlderMessages}
          onRetry={chat.retry}
        />
        <AiChatInput
          centered
          streaming={chat.streaming}
          disabled={!chat.modelId || chat.loadingMessages}
          vision={vision}
          onSend={chat.send}
          onStop={chat.stop}
        />
      </section>
    </div>
  );
}

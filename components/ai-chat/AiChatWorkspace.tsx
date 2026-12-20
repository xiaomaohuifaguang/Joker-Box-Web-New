"use client";

import { useState } from "react";
import { useAiChatContext } from "./AiChatProvider";
import { AiChatHeader } from "./AiChatHeader";
import { AiChatInput } from "./AiChatInput";
import { AiChatMessages } from "./AiChatMessages";
import { AiChatSessionList } from "./AiChatSessionList";

// 纯 AI 对话工作区（模型工具条 + 会话历史 / 消息流 + 输入框）。
// 不关心外部容器形态，供右侧停靠面板、悬浮面板与移动端抽屉复用。
export function AiChatWorkspace() {
  const ctx = useAiChatContext();
  const [showSessions, setShowSessions] = useState(false);

  if (!ctx) return null;
  const { chat } = ctx;
  const vision =
    chat.models.find((m) => m.id === chat.modelId)?.vision ?? false;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AiChatHeader
        channels={chat.channels}
        modelId={chat.modelId}
        onModelChange={chat.setModelId}
        loadingModels={chat.loadingModels}
        onRefreshModels={chat.refreshModels}
        stream={chat.stream}
        onStreamChange={chat.setStream}
        onNewSession={() => {
          chat.newSession();
          setShowSessions(false);
        }}
        onToggleSessions={() => setShowSessions((s) => !s)}
        sessionsActive={showSessions}
      />
      {showSessions ? (
        <AiChatSessionList
          sessions={chat.sessions}
          activeId={chat.sessionId}
          search={chat.sessionSearch}
          loading={chat.loadingSessions}
          loadingMore={chat.loadingMoreSessions}
          hasMore={chat.sessionsHasMore}
          error={chat.sessionsError}
          onSelect={(sid, title) => {
            chat.selectSession(sid, title);
            setShowSessions(false);
          }}
          onSearch={chat.searchSessions}
          onRefresh={chat.refreshSessions}
          onLoadMore={chat.loadMoreSessions}
        />
      ) : (
        <>
          <AiChatMessages
            sessionKey={chat.sessionId}
            messages={chat.messages}
            loading={chat.loadingMessages}
            streaming={chat.streaming || chat.stopping}
            hasOlder={chat.hasOlderMessages}
            loadingOlder={chat.loadingOlderMessages}
            olderError={chat.olderMessagesError}
            onLoadOlder={chat.loadOlderMessages}
            onRetry={chat.retry}
          />
          <AiChatInput
            streaming={chat.streaming}
            stopping={chat.stopping}
            disabled={!chat.modelId || chat.loadingMessages}
            vision={vision}
            onSend={chat.send}
            onStop={chat.stop}
          />
        </>
      )}
    </div>
  );
}

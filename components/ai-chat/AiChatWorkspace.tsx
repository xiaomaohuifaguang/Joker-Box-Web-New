"use client";

import { useState } from "react";
import { useAiChatContext } from "./AiChatProvider";
import { AiChatInput } from "./AiChatInput";
import { AiChatMessages } from "./AiChatMessages";
import { AiChatSessionList } from "./AiChatSessionList";

// 纯 AI 对话工作区（方案 B：模型与流式下沉进浮岛作曲坞，新建/历史由宿主单层顶栏控制）。
// 不关心外部容器形态，供右侧停靠面板、悬浮面板与移动端抽屉复用。
export function AiChatWorkspace({
  showSessions,
  onCloseSessions,
}: {
  showSessions: boolean;
  onCloseSessions: () => void;
}) {
  const ctx = useAiChatContext();
  const [prefill, setPrefill] = useState<{ text: string; seq: number } | null>(null);

  if (!ctx) return null;
  const { chat } = ctx;
  const vision =
    chat.models.find((m) => m.id === chat.modelId)?.vision ?? false;

  if (showSessions) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AiChatSessionList
          sessions={chat.sessions}
          activeId={chat.sessionId}
          search={chat.sessionSearch}
          loading={chat.loadingSessions}
          loadingMore={chat.loadingMoreSessions}
          hasMore={chat.sessionsHasMore}
          error={chat.sessionsError}
          onBack={onCloseSessions}
          onSelect={(sid, title) => {
            chat.selectSession(sid, title);
            onCloseSessions();
          }}
          onSearch={chat.searchSessions}
          onRefresh={chat.refreshSessions}
          onLoadMore={chat.loadMoreSessions}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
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
        onPickStarter={(text) =>
          setPrefill((prev) => ({ text, seq: (prev?.seq ?? 0) + 1 }))
        }
      />
      <AiChatInput
        streaming={chat.streaming}
        stopping={chat.stopping}
        disabled={!chat.modelId || chat.loadingMessages}
        vision={vision}
        channels={chat.channels}
        modelId={chat.modelId}
        onModelChange={chat.setModelId}
        loadingModels={chat.loadingModels}
        onRefreshModels={chat.refreshModels}
        stream={chat.stream}
        onStreamChange={chat.setStream}
        prefill={prefill}
        onSend={chat.send}
        onStop={chat.stop}
      />
    </div>
  );
}

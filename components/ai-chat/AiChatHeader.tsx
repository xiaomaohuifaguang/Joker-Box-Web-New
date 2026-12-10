"use client";

import { History, RefreshCw, SquarePen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { ChatChannel } from "@/types";

// 抽屉顶栏：模型选择 + 刷新模型 + 流式开关 + 新建会话（主操作，带文字） + 历史会话（激活态高亮）。
export function AiChatHeader({
  channels,
  modelId,
  onModelChange,
  loadingModels,
  onRefreshModels,
  stream,
  onStreamChange,
  onNewSession,
  onToggleSessions,
  sessionsActive,
}: {
  channels: ChatChannel[];
  modelId: string;
  onModelChange: (id: string) => void;
  loadingModels: boolean;
  onRefreshModels: () => void;
  stream: boolean;
  onStreamChange: (v: boolean) => void;
  onNewSession: () => void;
  onToggleSessions: () => void;
  /** 会话列表是否打开（历史钮高亮）。 */
  sessionsActive: boolean;
}) {
  const selectedModelName = channels
    .flatMap((channel) => channel.models ?? [])
    .find((model) => model.id === modelId)?.name;

  return (
    <div className="flex items-center gap-2 border-b py-3 pl-4 pr-12">
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <Select value={modelId} onValueChange={onModelChange}>
          <SelectTrigger
            title={selectedModelName}
            className="h-8 w-full min-w-0 flex-1 overflow-hidden text-sm *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate"
          >
            <SelectValue placeholder="选择模型" />
          </SelectTrigger>
          <SelectContent position="popper" className="max-w-[calc(100vw-2rem)]">
            {channels.map((channel) => (
              <SelectGroup key={channel.id}>
                <SelectLabel>{channel.name || `渠道 ${channel.id}`}</SelectLabel>
                {(channel.models ?? []).map((model) => (
                  <SelectItem key={model.id} value={model.id}>
                    {model.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
          onClick={onRefreshModels}
          disabled={loadingModels}
          aria-label="刷新模型列表"
          title="刷新模型列表"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loadingModels && "animate-spin")} />
        </Button>
      </div>
      <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
        <Switch
          size="sm"
          checked={stream}
          onCheckedChange={onStreamChange}
          aria-label="流式输出"
        />
        流式
      </label>
      {/* 新建会话：主操作，描边带文字更醒目。 */}
      <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 text-xs" onClick={onNewSession}>
        <SquarePen className="h-3.5 w-3.5" />
        新会话
      </Button>
      {/* 历史会话：悬停底色 + 列表打开时高亮（激活态）。 */}
      <Button
        variant="ghost"
        size="icon"
        className={cn("h-8 w-8 shrink-0", sessionsActive && "bg-accent text-accent-foreground")}
        onClick={onToggleSessions}
        aria-label="历史会话"
        title="历史会话"
      >
        <History className="h-4 w-4" />
      </Button>
    </div>
  );
}

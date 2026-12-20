"use client";

import { BotMessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useAiChatContext } from "./AiChatProvider";

// 顶栏 AI 助手开关钮（前后台顶栏共用）。
// 未登录或在独立全屏页 /chat 时不渲染；面板展开时高亮显示。
export function AiChatTrigger({ className }: { className?: string }) {
  const ctx = useAiChatContext();
  if (!ctx || ctx.isChatRoute) return null;

  const label = ctx.open ? "收起 AI 助手 (Ctrl+.)" : "打开 AI 助手 (Ctrl+.)";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={ctx.togglePanel}
          aria-label={label}
          aria-pressed={ctx.open}
          className={cn(
            "text-muted-foreground hover:text-foreground",
            ctx.open && "bg-brand/15 text-foreground hover:bg-brand/20",
            className,
          )}
        >
          <BotMessageSquare className="h-[1.125rem] w-[1.125rem]" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

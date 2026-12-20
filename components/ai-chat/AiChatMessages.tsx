"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown, CircleAlert, Copy, Loader2, RotateCcw, Terminal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { ChatFileInfo } from "@/types";
import type { UiMessage } from "@/hooks/useAiChat";
import { AiMarkdown } from "./AiMarkdown";
import { AiChatFileThumb } from "./AiChatFileThumb";
import { AiChatFileDoc } from "./AiChatFileDoc";

// 判图片附件：优先 contentType（messages 有），兜底按扩展名（fileUpload 响应无 contentType）。
function isImageFile(f: ChatFileInfo): boolean {
  const ct = f.contentType ?? "";
  if (ct) return ct.startsWith("image/");
  const ext = f.filename.split(".").pop()?.toLowerCase() ?? "";
  return ["jpg", "jpeg", "png", "gif", "webp"].includes(ext);
}

// 单条思考块（signature「进程终端」）：mono 字体 + felt 左竖线 + 弱化底。
// 打字机效果：pending 一进来就亮卡（哪怕 reason 还空），标题实时计时「思考中 · Ns」，
// reason 逐字往外冒 + 跟随光标；正文 content 一出现自动折叠（可手开）。
function ReasonBlock({
  reason,
  statusText,
  thinking,
  hasContent,
}: {
  reason: string;
  /** 后端推送的阶段状态文案（如读取附件、解析文档、等待模型响应）。 */
  statusText?: string;
  /** 仍在思考（流式且无 content）。 */
  thinking: boolean;
  /** 已开始输出正文 content。 */
  hasContent: boolean;
}) {
  // 思考中默认展开；content 一出现自动折叠（render 期条件 setState，避开 set-state-in-effect）。
  // 初始 open 由 hasContent 定：流式完成 key 变更触发 remount、或历史消息（本就有 content）时默认折叠，
  // 不会把已折叠的思考块又展开。
  const [open, setOpen] = useState(() => !hasContent);
  const [prevHasContent, setPrevHasContent] = useState(hasContent);
  if (prevHasContent !== hasContent) {
    setPrevHasContent(hasContent);
    if (hasContent) setOpen(false);
  }

  // 静默期/思考中的已用秒数：thinking 期间每秒 +1（异步回调 setState），结束后定格。
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!thinking) return;
    const iv = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [thinking]);

  return (
    <div
      className={cn(
        "mb-2 rounded-r-md border-l-2 border-brand-2/60 bg-muted/40 font-mono text-xs",
        // 思考中的呼吸微光（felt 淡染，随主题）。
        thinking && "animate-pulse",
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-1.5 px-2.5 py-1.5 text-left text-muted-foreground"
      >
        <Terminal className="h-3 w-3 shrink-0 text-brand-2" />
        <span className="min-w-0 truncate tracking-wide">
          {thinking ? (statusText || "思考中") : "思考过程"}
        </span>
        {thinking && (
          <span className="shrink-0 tabular-nums">· {elapsed}s</span>
        )}
        {thinking && <Loader2 className="h-3 w-3 shrink-0 animate-spin text-brand-2" />}
        <ChevronDown className={cn("ml-auto h-3 w-3 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="whitespace-pre-wrap px-2.5 pb-2.5 pt-0.5 leading-relaxed text-muted-foreground/90">
          {reason}
          {thinking && reason && statusText && (
            <div className="mt-1 text-muted-foreground/70">{statusText}</div>
          )}
          {thinking && !reason && (
            <span className="text-muted-foreground/60">
              {statusText || "正在整理思路…"}
            </span>
          )}
          {thinking && (
            // 跟随光标：文字逐字增长时贴在末尾，营造打字机感。
            <span className="ml-0.5 inline-block h-3 w-[2px] animate-pulse bg-brand-2 align-middle" />
          )}
        </div>
      )}
    </div>
  );
}

// 单条助手消息的「复制全文」钮：hover 浮现（移动端常驻，见 globals.css .ai-md-msgops）。
function CopyMsgBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast.success("已复制");
    } catch {
      toast.error("复制失败");
    }
  }
  return (
    <div className="ai-md-msgops mt-1 flex justify-end">
      <Button variant="ghost" size="icon-xs" onClick={copy} aria-label="复制全文" title="复制全文">
        {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
      </Button>
    </div>
  );
}

// 请求失败卡：永久留在对话里（toast 几秒就消失），语义色 error 淡底 + 原因 + 重试（仅会话末尾失败消息开放重试）。
// 流式中途失败时已生成的部分内容照常显示在本卡上方。
function ErrorCard({
  message,
  onRetry,
  disabled,
  showRetry = true,
}: {
  message: string;
  onRetry: () => void;
  disabled: boolean;
  /** 仅会话末尾的 FAILED 消息开放「重试」，历史中间失败气泡仅展示错误原因。 */
  showRetry?: boolean;
}) {
  return (
    <div className="mt-1 flex items-center gap-2 rounded-md border border-error/35 bg-error/10 px-3 py-2 text-xs text-error">
      <CircleAlert className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1 break-words">{message}</span>
      {showRetry && (
        <Button
          variant="outline"
          size="sm"
          className="h-7 shrink-0 gap-1 border-error/35 px-2 text-xs text-error hover:bg-error/10 hover:text-error"
          onClick={onRetry}
          disabled={disabled}
        >
          <RotateCcw className="h-3 w-3" />
          重试
        </Button>
      )}
    </div>
  );
}

// 消息流：user 右 / assistant 左；滚动容器，新消息自动滚到底；
// 支持顶部游标上拉加载更早消息（滚到顶部自动触发 + 兜底按钮）并在头部拼接后保持视口位置不跳动。
export function AiChatMessages({
  messages,
  loading,
  streaming,
  onRetry,
  centered = false,
  sessionKey = null,
  hasOlder = false,
  loadingOlder = false,
  olderError = false,
  onLoadOlder,
}: {
  messages: UiMessage[];
  loading: boolean;
  /** 流式/请求进行中：禁用失败卡的重试钮。 */
  streaming: boolean;
  onRetry: (failedKey: string) => void;
  /** 独立全屏页开启：居中限宽 max-w-3xl 提升长文阅读舒适度。 */
  centered?: boolean;
  /** 当前会话标识，用于切换会话时复位滚动与顶部触发门控。 */
  sessionKey?: string | null;
  /** 是否还有更早的历史消息。 */
  hasOlder?: boolean;
  /** 是否正在加载更早历史消息。 */
  loadingOlder?: boolean;
  /** 更早消息加载失败标记（暂停自动触发，保留手动重试）。 */
  olderError?: boolean;
  /** 加载更早一页消息回调。 */
  onLoadOlder?: () => void | Promise<unknown>;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);
  // 是否贴着底部（贴底才跟随新消息滚动；用户上翻后不被拽回）。
  const stickToBottomRef = useRef(true);
  // 头部拼接前记录 viewport 高度与滚动位置，提交 DOM 后同步补差值防视口跳动。
  const prependAnchorRef = useRef<{ scrollHeight: number; scrollTop: number } | null>(null);
  const prevFirstKeyRef = useRef<string | null>(null);
  const prevScrollTopRef = useRef(0);
  // 首屏定位到底部前不武装顶部自动加载，防止刚进会话瞬间误触发上翻。
  const topArmedRef = useRef(false);
  const needInstantBottomRef = useRef(true);
  const [showBackToBottom, setShowBackToBottom] = useState(false);

  const loadOlderStateRef = useRef({
    hasOlder,
    loadingOlder,
    olderError,
    onLoadOlder,
  });
  useEffect(() => {
    loadOlderStateRef.current = { hasOlder, loadingOlder, olderError, onLoadOlder };
  }, [hasOlder, loadingOlder, olderError, onLoadOlder]);

  const getViewport = useCallback(
    () =>
      bottomRef.current?.closest<HTMLElement>(
        '[data-slot="scroll-area-viewport"]',
      ) ?? null,
    [],
  );

  // 触发加载更早消息：在发请求前先拍下当前滚动高度快照。
  const triggerLoadOlder = useCallback(() => {
    const {
      hasOlder: more,
      loadingOlder: busy,
      onLoadOlder: load,
    } = loadOlderStateRef.current;
    if (!more || busy || !load) return;
    const viewport = getViewport();
    if (viewport) {
      prependAnchorRef.current = {
        scrollHeight: viewport.scrollHeight,
        scrollTop: viewport.scrollTop,
      };
    }
    stickToBottomRef.current = false;
    void load();
  }, [getViewport]);

  // 切换会话或进入加载态时，重置滚动状态（只动 ref，不触发额外重渲染）。
  useEffect(() => {
    stickToBottomRef.current = true;
    prependAnchorRef.current = null;
    prevFirstKeyRef.current = null;
    topArmedRef.current = false;
    needInstantBottomRef.current = true;
  }, [sessionKey, loading]);

  // 加载更早消息若失败（未新增条目），清掉锚点防止污染下次滚动。
  useEffect(() => {
    if (!loadingOlder && olderError) {
      prependAnchorRef.current = null;
    }
  }, [loadingOlder, olderError]);

  const anyPending = messages.some((m) => m.pending);
  const hasMessages = messages.length > 0;
  const firstKey = messages[0]?.key ?? null;

  // 在浏览器绘制前同步修正滚动位置：
  // 1) 若刚头部拼接了更早消息，按 scrollHeight 增量回填 scrollTop，肉眼完全静止不跳动；
  // 2) 否则在贴底态跟随新消息滚到底部（首屏立即落底并武装顶部上拉触发）。
  useLayoutEffect(() => {
    if (loading || !hasMessages) return;
    const viewport = getViewport();
    if (!viewport) return;

    const anchor = prependAnchorRef.current;
    if (anchor && firstKey !== prevFirstKeyRef.current) {
      const delta = viewport.scrollHeight - anchor.scrollHeight;
      viewport.scrollTop = anchor.scrollTop + Math.max(0, delta);
      prependAnchorRef.current = null;
      prevScrollTopRef.current = viewport.scrollTop;
      prevFirstKeyRef.current = firstKey;
      return;
    }

    prevFirstKeyRef.current = firstKey;

    if (stickToBottomRef.current) {
      if (needInstantBottomRef.current) {
        viewport.scrollTop = viewport.scrollHeight;
        needInstantBottomRef.current = false;
        prevScrollTopRef.current = viewport.scrollTop;
        if (viewport.scrollTop > 80) {
          topArmedRef.current = true;
        }
      } else {
        bottomRef.current?.scrollIntoView({
          behavior: anyPending ? "auto" : "smooth",
          block: "end",
        });
        prevScrollTopRef.current = viewport.scrollTop;
        if (viewport.scrollTop > 80) {
          topArmedRef.current = true;
        }
      }
    }
  }, [messages, loading, hasMessages, anyPending, firstKey, getViewport]);

  // 监听 ScrollArea viewport 滚动：更新贴底标记、回到底部浮钮显隐、以及上滚触顶自动加载更早消息。
  useEffect(() => {
    const viewport = getViewport();
    if (!viewport) return;
    const onScroll = () => {
      const top = viewport.scrollTop;
      const nearBottom =
        viewport.scrollHeight - top - viewport.clientHeight < 80;
      stickToBottomRef.current = nearBottom;
      setShowBackToBottom(!nearBottom);

      if (top > 80) {
        topArmedRef.current = true;
      }

      const scrollingUp = top < prevScrollTopRef.current;
      prevScrollTopRef.current = top;

      const {
        hasOlder: more,
        loadingOlder: busy,
        olderError: err,
      } = loadOlderStateRef.current;
      if (topArmedRef.current && scrollingUp && top < 60 && more && !busy && !err) {
        triggerLoadOlder();
      }
    };
    viewport.addEventListener("scroll", onScroll, { passive: true });
    return () => viewport.removeEventListener("scroll", onScroll);
  }, [loading, hasMessages, getViewport, triggerLoadOlder]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 加载消息…
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
        <Terminal className="h-5 w-5 text-brand-2" />
        <p className="font-display text-lg tracking-tight text-foreground">开始新的对话</p>
        <p className="text-sm text-muted-foreground">输入问题，Enter 发送</p>
      </div>
    );
  }

  return (
    // relative 容器：回到底部浮钮的定位祖先（不滚动），ScrollArea 仍 flex-1 内部滚动。
    <div className="relative flex min-h-0 flex-1 flex-col">
      <ScrollArea className="min-h-0 flex-1 px-4 py-3">
        {/* min-w-0：flex 容器/项默认 min-width:auto，会被宽代码卡(<pre> 超长行)顶破、
            把超出部分顶到 viewport(overflowX:hidden)被裁 → 显示不全。补 0 让链收缩，
            宽内容交给代码卡 <pre> 内部 overflow-x-auto 滚动。 */}
        <div
          className={cn(
            "flex min-w-0 flex-col gap-3",
            centered && "mx-auto w-full max-w-3xl gap-5 py-3",
          )}
        >
        {/* 顶部：更早历史消息加载态 / 兜底手动按钮 */}
        {hasOlder && (
          <div className="flex justify-center pb-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={loadingOlder}
              onClick={triggerLoadOlder}
              className={cn(
                "h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground",
                olderError && "text-error hover:text-error",
              )}
            >
              {loadingOlder ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  正在加载更早消息…
                </>
              ) : olderError ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  加载失败，点击重试
                </>
              ) : (
                "加载更早消息"
              )}
            </Button>
          </div>
        )}
        {messages.map((m, idx) => (
          <div key={m.key} className={cn("flex min-w-0", m.role === "user" ? "justify-end" : "justify-start")}>
            {m.role === "user" ? (
              // 用户：唯一实心气泡（brand），右侧。图片附件排在文字上方（内联缩略图，点击下载原图）。
              <div className="max-w-[85%] rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">
                {m.files && m.files.length > 0 && (
                  <div className="mb-1.5 flex flex-wrap gap-1.5">
                    {m.files.map((f) =>
                      isImageFile(f) ? (
                        <AiChatFileThumb key={f.id} file={f} />
                      ) : (
                        <AiChatFileDoc key={f.id} file={f} />
                      ),
                    )}
                  </div>
                )}
                <div className="whitespace-pre-wrap break-words">{m.content}</div>
              </div>
            ) : (
              // 助手：无气泡——felt 左竖线 + 裸 markdown 散文，读起来像正在书写的文档（编辑感）。
              // group/msg：hover 浮现消息操作条（复制全文）。min-w-0：flex 项默认 min-width:auto，
              // 内容（宽代码/mermaid）会把容器撑破导致右侧被裁——给 0 让 flex 收缩、内部靠 overflow-x 滚动。
              <div className="group/msg relative min-w-0 max-w-full flex-1 border-l border-brand-2/40 pl-3 text-sm">
                {(m.reason || m.pending) && (
                  // pending 即渲染（静默期也亮卡计时）；历史/完成后只在有 reason 时显示。
                  <ReasonBlock
                    reason={m.reason}
                    statusText={m.statusText}
                    thinking={!!m.pending && !m.content}
                    hasContent={!!m.content}
                  />
                )}
                {m.content && (
                  <div className="relative">
                    <AiMarkdown content={m.content} plain={!!m.pending} />
                    {m.pending && (
                      <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-current align-middle" />
                    )}
                  </div>
                )}
                {m.pending && m.content && m.statusText && (
                  <div className="mt-1.5 flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                    <Loader2 className="h-3 w-3 shrink-0 animate-spin text-brand-2" />
                    <span className="min-w-0 break-words">{m.statusText}</span>
                  </div>
                )}
                {m.error && (
                  <ErrorCard
                    message={m.error}
                    onRetry={() => onRetry(m.key)}
                    disabled={streaming}
                    showRetry={idx === messages.length - 1}
                  />
                )}
                {!m.pending && m.content && <CopyMsgBtn text={m.content} />}
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
        </div>
      </ScrollArea>
      {showBackToBottom && (
        // 回到底部浮钮：作 ScrollArea 的兄弟节点（viewport 会随内容滚动，不能放其内），
        // 绝对定位于外层 relative 容器右下，任何滚动位置都钉在消息区角落。
        <Button
          variant="outline"
          size="sm"
          className="absolute bottom-3 right-3 z-10 shadow-md"
          onClick={() => {
            stickToBottomRef.current = true;
            bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
          }}
        >
          <ChevronDown className="h-3.5 w-3.5" /> 回到底部
        </Button>
      )}
    </div>
  );
}

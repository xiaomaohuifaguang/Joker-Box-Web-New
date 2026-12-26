"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  ChevronDown,
  FileText,
  FileUp,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { uploadChatFile } from "@/lib/api/aiChat";
import { notifyApiError } from "@/lib/api";
import { cn, randomId } from "@/lib/utils";
import type { ChatChannel, ChatFileInfo } from "@/types";

// 附件约束（前端兜底，后端无约束）：最多 5 个、每个 ≤10MB。
// 图片（需 vision 模型）：JPEG/PNG/GIF/WebP；文件（任意模型）：pdf/office 文档。
const IMAGE_ACCEPT = ".jpg,.jpeg,.png,.gif,.webp";
const IMAGE_EXT = ["jpg", "jpeg", "png", "gif", "webp"];
const DOC_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx";
const DOC_EXT = ["pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx"];
const MAX_FILES = 5;
const MAX_SIZE = 10 * 1024 * 1024;

type AttachmentKind = "image" | "doc";

/** 输入框待发附件：选中即上传（uploading），拿到 fileId 后 done，发送只带 id。 */
interface Attachment {
  key: string;
  kind: AttachmentKind;
  /** 保留原文件：失败后可直接重传（不必再选一次）。 */
  file: File;
  /** 本地预览 objectURL（仅图片；remove/发送后 revoke）。 */
  previewUrl?: string;
  fileName: string;
  status: "uploading" | "done" | "error";
  info?: ChatFileInfo;
}

function extOf(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

// 浮岛作曲坞（方案 B）：单张大圆角悬浮卡，模型选择、刷新、流式开关与附件「+」全部下沉至卡内底栏，
// 让上部阅读空间保持安静通透。Enter 发送 / Shift+Enter 换行；流式中发送钮原位变停止钮。
// 附件排在 textarea 上方，选中即传（fileUpload），发送只带 fileIds；有上传中/失败附件时禁发（失败项点击重试）。
export function AiChatInput({
  streaming,
  stopping = false,
  disabled,
  vision,
  channels,
  modelId,
  onModelChange,
  loadingModels,
  onRefreshModels,
  stream,
  onStreamChange,
  prefill,
  onSend,
  onStop,
  centered = false,
}: {
  streaming: boolean;
  /** 正在向后端提交停止生成指令。 */
  stopping?: boolean;
  disabled: boolean;
  /** 当前模型是否支持图像理解（false 时隐藏「上传图片」、移除已选图片；文件附件不受影响）。 */
  vision: boolean;
  channels: ChatChannel[];
  modelId: string;
  onModelChange: (id: string) => void;
  loadingModels: boolean;
  onRefreshModels: () => void;
  stream: boolean;
  onStreamChange: (v: boolean) => void;
  /** 空态起手胶囊点击回填：递增 seq 确保重复点击同条也能触发回填与聚焦。 */
  prefill?: { text: string; seq: number } | null;
  onSend: (content: string, files?: ChatFileInfo[]) => void;
  onStop: () => void;
  /** 独立全屏页开启：居中限宽 max-w-[740px] 与消息流对齐。 */
  centered?: boolean;
}) {
  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const streamSwitchId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  // 点击面板外或按 Escape 收起「模型与输出」内联面板。
  useEffect(() => {
    if (!modelMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!cardRef.current?.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModelMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [modelMenuOpen]);

  // 空态起手胶囊回填：render 期条件 setState（避开 set-state-in-effect），effect 只负责聚焦。
  const [prevPrefillSeq, setPrevPrefillSeq] = useState<number | null>(null);
  if (prefill && prefill.seq !== prevPrefillSeq) {
    setPrevPrefillSeq(prefill.seq);
    setValue(prefill.text);
  }
  useEffect(() => {
    if (prefill) {
      textareaRef.current?.focus();
    }
  }, [prefill]);

  const selectedModelName = channels
    .flatMap((channel) => channel.models ?? [])
    .find((model) => model.id === modelId)?.name;

  // 切到无图像理解能力的模型：仅移除已选「图片」（文件附件不受模型限制，保留）。
  // render 期条件 setState，避开 set-state-in-effect。
  const [prevVision, setPrevVision] = useState(vision);
  if (prevVision !== vision) {
    setPrevVision(vision);
    if (!vision) {
      attachments
        .filter((a) => a.kind === "image")
        .forEach((a) => a.previewUrl && URL.revokeObjectURL(a.previewUrl));
      setAttachments((as) => as.filter((a) => a.kind !== "image"));
    }
  }

  const uploading = attachments.some((a) => a.status === "uploading");
  const hasError = attachments.some((a) => a.status === "error");
  const canSend =
    !disabled &&
    !streaming &&
    !stopping &&
    !uploading &&
    !hasError &&
    value.trim().length > 0;

  // 卸载兜底：revoke 所有本地预览 URL（remove/发送时已各自 revoke）。
  const attachmentsRef = useRef(attachments);
  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  useEffect(() => {
    return () => {
      attachmentsRef.current.forEach(
        (a) => a.previewUrl && URL.revokeObjectURL(a.previewUrl),
      );
    };
  }, []);

  function patchAttachment(key: string, patch: Partial<Attachment>) {
    setAttachments((as) =>
      as.map((a) => (a.key === key ? { ...a, ...patch } : a)),
    );
  }

  function removeAttachment(key: string) {
    setAttachments((as) => {
      const target = as.find((a) => a.key === key);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return as.filter((a) => a.key !== key);
    });
  }

  function clearAttachments() {
    attachments.forEach(
      (a) => a.previewUrl && URL.revokeObjectURL(a.previewUrl),
    );
    setAttachments([]);
  }

  function doUpload(key: string, file: File) {
    patchAttachment(key, { status: "uploading" });
    uploadChatFile(file)
      .then((info) => patchAttachment(key, { status: "done", info }))
      .catch((err) => {
        patchAttachment(key, { status: "error" });
        notifyApiError(err, `「${file.name}」上传失败`);
      });
  }

  function pickFiles(list: FileList | null, kind: AttachmentKind) {
    if (!list) return;
    const files = Array.from(list);
    if (attachments.length + files.length > MAX_FILES) {
      toast.error(`最多上传 ${MAX_FILES} 个附件`);
      return;
    }
    const allowed = kind === "image" ? IMAGE_EXT : DOC_EXT;
    const label =
      kind === "image"
        ? "JPEG/PNG/GIF/WebP"
        : "PDF/Word/PPT/Excel";
    for (const file of files) {
      // 用扩展名校验：doc/md/txt 的 MIME 在部分系统为空或不可靠。
      if (!allowed.includes(extOf(file.name))) {
        toast.error(`「${file.name}」格式不支持，仅限 ${label}`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        toast.error(`「${file.name}」超过 10MB 限制`);
        continue;
      }
      const key = randomId();
      const att: Attachment = {
        key,
        kind,
        file,
        previewUrl:
          kind === "image" ? URL.createObjectURL(file) : undefined,
        fileName: file.name,
        status: "uploading",
      };
      setAttachments((as) => [...as, att]);
      doUpload(key, file);
    }
  }

  function retry(key: string) {
    const att = attachments.find((a) => a.key === key);
    if (!att) return;
    doUpload(key, att.file);
  }

  function submit() {
    const t = value.trim();
    if (!t || !canSend) return;
    const files = attachments
      .map((a) => a.info)
      .filter((i): i is ChatFileInfo => !!i);
    onSend(t, files.length ? files : undefined);
    setValue("");
    clearAttachments();
  }

  return (
    <div className={cn("shrink-0 px-3 pb-3 pt-1", centered && "px-4 pb-5 pt-2 sm:px-6")}>
      {/* 浮岛作曲坞：边框+底+阴影是一个整体；focus-within 把环落在卡上，内部 textarea 去边框去环。 */}
      <div
        ref={cardRef}
        className={cn(
          "relative border border-border/65 bg-surface/95 shadow-lg backdrop-blur-md transition-[box-shadow,border-color]",
          "focus-within:border-brand/45 focus-within:ring-[3px] focus-within:ring-brand/12",
          disabled && "opacity-60",
          centered ? "mx-auto w-full max-w-[740px] rounded-3xl" : "rounded-2xl",
        )}
      >
        {/* 内联向上展开的「模型」面板（刷新与列表同处，不走 portal 兼容移动端 Sheet 滚轮滚动与窄抽屉宽度）。 */}
        {modelMenuOpen && (
          <div
            role="dialog"
            aria-label="选择模型"
            className="absolute bottom-full left-0 z-50 mb-2 w-72 max-w-full rounded-2xl border border-border/75 bg-surface shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-border/50 px-3.5 py-2">
              <span className="text-xs font-medium text-foreground">模型</span>
              <button
                type="button"
                onClick={onRefreshModels}
                disabled={loadingModels}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground disabled:opacity-50"
              >
                <RefreshCw
                  className={cn("h-3 w-3", loadingModels && "animate-spin")}
                />
                <span>{loadingModels ? "刷新中…" : "刷新"}</span>
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto p-1.5">
              {channels.every((c) => (c.models ?? []).length === 0) ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                  暂无可用模型
                </p>
              ) : (
                channels.map((channel) => {
                  const list = channel.models ?? [];
                  if (list.length === 0) return null;
                  return (
                    <div key={channel.id} className="mb-1.5 last:mb-0">
                      <div className="px-2.5 py-1 text-[11px] text-muted-foreground/80">
                        {channel.name || `渠道 ${channel.id}`}
                      </div>
                      {list.map((model) => {
                        const selected = model.id === modelId;
                        return (
                          <button
                            key={model.id}
                            type="button"
                            onClick={() => {
                              onModelChange(model.id);
                              setModelMenuOpen(false);
                            }}
                            className={cn(
                              "flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors",
                              selected
                                ? "bg-brand/12 font-medium text-foreground"
                                : "text-foreground/85 hover:bg-foreground/5 hover:text-foreground",
                            )}
                          >
                            <span className="min-w-0 flex-1 truncate">
                              {model.name}
                            </span>
                            {selected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-brand" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
        {/* 附件排：图片缩略图 / 文件卡片；uploading 转圈遮罩，error 红罩点击重试，hover 浮 × 移除。 */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3.5 pt-3">
            {attachments.map((a) => (
              <div
                key={a.key}
                className={cn(
                  "group/att relative overflow-hidden rounded-xl border border-border/55 bg-background/85 shadow-2xs",
                  a.kind === "image"
                    ? "h-16 w-16"
                    : "flex h-16 w-36 flex-col items-center justify-center gap-1 p-1.5",
                )}
              >
                {a.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 本地 objectURL 预览
                  <img
                    src={a.previewUrl}
                    alt={a.fileName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <>
                    <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
                    <span className="w-full truncate text-center text-[10px] leading-tight">
                      {a.fileName}
                    </span>
                  </>
                )}
                {a.status === "uploading" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/60">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                )}
                {a.status === "error" && (
                  <button
                    type="button"
                    onClick={() => retry(a.key)}
                    className="absolute inset-0 flex items-center justify-center bg-destructive/70 text-[10px] text-destructive-foreground"
                    title="上传失败，点击重试"
                  >
                    重试
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeAttachment(a.key)}
                  className="absolute right-0.5 top-0.5 hidden h-4 w-4 items-center justify-center rounded-full bg-foreground/70 text-background group-hover/att:flex"
                  aria-label={`移除 ${a.fileName}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            // IME 组合中（拼音选词）按 Enter 不发送。
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="写下你的想法或问题…"
          disabled={disabled}
          className={cn(
            "max-h-40 min-h-12 resize-none border-0 bg-transparent px-4 pt-3.5 pb-1.5 text-sm leading-relaxed shadow-none",
            "focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent",
          )}
        />
        {/* 卡内底栏：左 + 附件 / 模型胶囊 / 刷新 / 流式胶囊；右 键位提示 + 圆形发送/停止钮。 */}
        <div className="flex items-center justify-between gap-2 px-3 pb-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 shrink-0 rounded-full text-muted-foreground hover:bg-foreground/6 hover:text-foreground"
                  disabled={disabled || streaming || stopping}
                  aria-label="添加附件"
                  title="添加附件"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start">
                {vision && (
                  <DropdownMenuItem
                    onSelect={() => imageInputRef.current?.click()}
                  >
                    <ImagePlus className="h-4 w-4" />
                    上传图片
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => docInputRef.current?.click()}>
                  <FileUp className="h-4 w-4" />
                  上传文件
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* 模型切换触发胶囊（刷新收进模型面板顶栏）。 */}
            <button
              type="button"
              onClick={() => setModelMenuOpen((o) => !o)}
              aria-expanded={modelMenuOpen}
              aria-haspopup="dialog"
              title={selectedModelName || "选择模型"}
              className={cn(
                "inline-flex h-7 w-auto min-w-0 items-center gap-1.5 overflow-hidden rounded-full bg-foreground/[0.045] px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-foreground/[0.08]",
                centered ? "max-w-52" : "max-w-44",
                modelMenuOpen && "bg-foreground/[0.09]",
              )}
            >
              <span className="min-w-0 truncate">
                {selectedModelName || "选择模型"}
              </span>
              <ChevronDown
                className={cn(
                  "h-3 w-3 shrink-0 text-muted-foreground transition-transform",
                  modelMenuOpen && "rotate-180",
                )}
              />
            </button>

            {/* 两个隐藏 file input：图片/文件分开，各自 accept 限制类型。 */}
            <input
              ref={imageInputRef}
              type="file"
              accept={IMAGE_ACCEPT}
              multiple
              hidden
              onChange={(e) => {
                pickFiles(e.target.files, "image");
                // 重置 value：允许连续选同一文件再次触发 change。
                e.target.value = "";
              }}
            />
            <input
              ref={docInputRef}
              type="file"
              accept={DOC_ACCEPT}
              multiple
              hidden
              onChange={(e) => {
                pickFiles(e.target.files, "doc");
                e.target.value = "";
              }}
            />
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {centered && (
              <span className="mr-0.5 select-none text-[11px] leading-none text-muted-foreground/70 max-sm:hidden">
                Enter 发送
              </span>
            )}
            {/* 对话设置浮层：收纳流式输出开关（默认开启），仅关闭时显细微圆点提示。 */}
            <Popover>
              <Tooltip>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label="对话设置"
                      className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-foreground/6 hover:text-foreground"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      {!stream && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-warning"
                        />
                      )}
                    </button>
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent>对话设置</TooltipContent>
              </Tooltip>
              <PopoverContent
                side="top"
                align="end"
                sideOffset={8}
                className="w-60 rounded-2xl border-border/75 bg-surface p-3.5 shadow-lg"
              >
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={streamSwitchId} className="min-w-0 cursor-pointer">
                    <span className="block text-xs font-medium text-foreground">
                      流式输出
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                      关闭后等待完整回复一次返回
                    </span>
                  </label>
                  <Switch
                    id={streamSwitchId}
                    size="sm"
                    checked={stream}
                    onCheckedChange={onStreamChange}
                  />
                </div>
              </PopoverContent>
            </Popover>
            {streaming || stopping ? (
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8 shrink-0 rounded-full border-border/70 bg-background"
                onClick={onStop}
                disabled={stopping}
                aria-label={stopping ? "正在停止" : "停止"}
                title={stopping ? "正在停止…" : "停止生成"}
              >
                {stopping ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Square className="h-3.5 w-3.5 fill-current" />
                )}
              </Button>
            ) : (
              <Button
                size="icon"
                className="h-8 w-8 shrink-0 rounded-full bg-brand text-background shadow-sm hover:bg-brand/90"
                onClick={submit}
                disabled={!canSend}
                aria-label="发送"
                title={
                  uploading
                    ? "附件上传中…"
                    : hasError
                      ? "有附件上传失败，请重试或移除"
                      : "发送"
                }
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

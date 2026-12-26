"use client";

import { useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Container } from "@/components/Container";
import { Button } from "@/components/ui/button";
import { notifyApiError } from "@/lib/api";
import { addPost } from "@/lib/api/ganDaShi";
import { RichTextEditor, type RichTextEditorHandle } from "./RichTextEditor";

// 发帖（方案 A 布局 + 主题原生配色）：居中沉浸写作卡，大号无边框标题 + TipTap 富文本。
export function NewPost({
  menuTitle,
  onBack,
}: {
  menuTitle: string;
  onBack: () => void;
}) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const editorRef = useRef<RichTextEditorHandle>(null);

  async function submit() {
    if (!title.trim()) {
      toast.error("请输入标题");
      return;
    }
    const content = editorRef.current?.getHTML() ?? "";
    const text = editorRef.current?.getText() ?? "";
    if (!text.trim()) {
      toast.error("请输入内容");
      return;
    }
    setBusy(true);
    try {
      await addPost({ title: title.trim(), content, text });
      toast.success("已发布");
      onBack();
    } catch (err) {
      notifyApiError(err, "发布失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Container className="max-w-4xl flex-1 space-y-4 py-8 md:py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        返回 {menuTitle}
      </button>

      <section className="overflow-hidden rounded-2xl border border-border/70 bg-surface shadow-xs">
        <div className="border-b border-border/55 px-6 py-4">
          <h1 className="font-brand text-lg font-semibold text-foreground">
            发布新帖
          </h1>
        </div>

        <div className="space-y-4 p-6">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="一句话讲清楚你要干的大事…"
            aria-label="帖子标题"
            className="w-full border-b border-border/60 bg-transparent pb-3 font-brand text-2xl font-semibold text-foreground outline-none placeholder:text-muted-foreground/55 focus:border-brand/60"
          />
          <RichTextEditor ref={editorRef} placeholder="写点什么…" />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border/55 bg-background/45 px-6 py-3.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="rounded-full px-4"
          >
            取消
          </Button>
          <Button
            onClick={submit}
            disabled={busy}
            size="sm"
            className="rounded-full px-5"
          >
            {busy ? "发布中…" : "发布"}
          </Button>
        </div>
      </section>
    </Container>
  );
}

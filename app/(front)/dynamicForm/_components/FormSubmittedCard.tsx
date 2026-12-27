import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Container } from "@/components/Container";
import { Button } from "@/components/ui/button";

interface FormSubmittedCardProps {
  formName: string;
  version?: string;
  submittedAt: string | null;
  onRefill: () => void;
}

// 方案 A · 雅致表单纸提交回执卡。
export function FormSubmittedCard({
  formName,
  version,
  submittedAt,
  onRefill,
}: FormSubmittedCardProps) {
  return (
    <Container className="flex flex-1 items-center justify-center py-16 md:py-24">
      <div className="mx-auto w-full max-w-lg overflow-hidden rounded-2xl border border-border/65 bg-surface p-8 text-center shadow-sm">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-success/12 text-success ring-1 ring-success/25">
          <CheckCircle2 className="size-6" aria-hidden />
        </span>
        <h1 className="mt-5 font-brand text-2xl font-normal tracking-tight text-foreground">
          提交成功
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          已收到你的填写，内容已按当前版本归档。
        </p>

        <dl className="mt-6 divide-y divide-border/60 rounded-xl border border-border/65 bg-background/50 px-4 text-left text-xs">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="shrink-0 text-muted-foreground">表单名称</dt>
            <dd className="truncate font-medium text-foreground">{formName}</dd>
          </div>
          {version && (
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="shrink-0 text-muted-foreground">表单版本</dt>
              <dd className="font-mono text-foreground">v{version}</dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="shrink-0 text-muted-foreground">提交时间</dt>
            <dd className="font-mono text-foreground tabular-nums">
              {submittedAt ?? "刚刚"}
            </dd>
          </div>
        </dl>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Button variant="outline" asChild className="rounded-full">
            <Link href="/">返回首页</Link>
          </Button>
          <button
            type="button"
            onClick={onRefill}
            className="inline-flex h-9 items-center rounded-full bg-brand px-5 text-sm font-medium text-background shadow-2xs transition-opacity hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            再填一次
          </button>
        </div>
      </div>
    </Container>
  );
}

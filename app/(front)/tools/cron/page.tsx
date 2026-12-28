"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Copy, Pencil, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Container } from "@/components/Container";
import { RequirePermission } from "@/components/RequirePermission";
import { useActiveMenu } from "@/hooks/useActiveMenu";
import { useMounted } from "@/hooks/useMounted";
import { PERMISSION_SCOPE } from "@/types";
import { CronSidebar } from "./_components/CronSidebar";
import { CronTimeline } from "./_components/CronTimeline";
import { CronWorkbench } from "./_components/CronWorkbench";
import {
  DEFAULT_CRON_FIELDS,
  formatCountdown,
  parseCronExpression,
  splitPastedCron,
} from "./_components/cronUtils";

let clockNow = typeof window !== "undefined" ? Date.now() : 0;

function subscribeClock(onChange: () => void) {
  const sync = () => {
    clockNow = Date.now();
    onChange();
  };
  const immediate = window.setTimeout(sync, 0);
  const timer = window.setInterval(sync, 1000);
  return () => {
    window.clearTimeout(immediate);
    window.clearInterval(timer);
  };
}

function getClientNow(): number {
  return clockNow;
}

function getServerNow(): number | null {
  return null;
}

export default function CronPage() {
  return (
    <RequirePermission>
      <CronTool />
    </RequirePermission>
  );
}

// 方案 B · 浮岛工作坊：杂志感页头 + 居中超大五段舞台卡 + 聚焦单段编辑浮岛条 + 时间轴/预设双浮岛。
function CronTool() {
  const activeMenu = useActiveMenu(PERMISSION_SCOPE.FRONT);
  const menuTitle = activeMenu?.name?.trim() || "Cron 时间表达式";
  const menuDesc =
    activeMenu?.description?.trim() ||
    "5 段：分 时 日 月 周。支持分段编辑、直接粘贴整条表达式，实时预览说明与触发时间。";

  const mounted = useMounted();
  const copyTimerRef = useRef<number | null>(null);
  const nowMs = useSyncExternalStore(subscribeClock, getClientNow, getServerNow);

  const [fields, setFields] = useState<string[]>([...DEFAULT_CRON_FIELDS]);
  const [activeField, setActiveField] = useState<number>(0);
  const [runCount, setRunCount] = useState<number>(5);
  const [copied, setCopied] = useState(false);
  const [editingRaw, setEditingRaw] = useState(false);
  const [rawDraft, setRawDraft] = useState("");

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const cron = fields.join(" ");
  const isDefault = fields.every((f, i) => f === DEFAULT_CRON_FIELDS[i]);
  // 按分钟分桶，避免每秒重跑 cron-parser，倒计时仍可逐秒刷新。
  const minuteBucket = nowMs !== null ? Math.floor(nowMs / 60000) : null;

  const { description, nextRuns, error } = useMemo(() => {
    const baseDate = minuteBucket !== null ? new Date(minuteBucket * 60000) : undefined;
    const parsed = parseCronExpression(fields, runCount, baseDate);
    if (!mounted) {
      return { description: parsed.description, nextRuns: [] as Date[], error: parsed.error };
    }
    return parsed;
  }, [fields, runCount, minuteBucket, mounted]);

  const timeZone = mounted ? Intl.DateTimeFormat().resolvedOptions().timeZone : null;
  const firstRun = nextRuns[0] ?? null;

  function handleChangeField(index: number, value: string) {
    setFields((prev) => prev.map((f, idx) => (idx === index ? value : f)));
  }

  function handleReplaceAll(nextFields: string[]) {
    setFields([...nextFields]);
  }

  function handleReset() {
    setFields([...DEFAULT_CRON_FIELDS]);
    setActiveField(0);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(cron);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
      toast.success("已复制表达式");
    } catch {
      toast.error("复制失败，请手动复制");
    }
  }

  function startRawEdit() {
    setRawDraft(cron);
    setEditingRaw(true);
  }

  function commitRawEdit() {
    const parts = splitPastedCron(rawDraft);
    if (parts) {
      handleReplaceAll(parts);
      setEditingRaw(false);
      return;
    }
    toast.error("请输入空格分隔的 5 段表达式（分 时 日 月 周）");
  }

  return (
    <Container className="max-w-6xl flex-1 space-y-5 py-8 md:py-10">
      {/* 居中杂志感页头 + 实时倒计时胶囊 */}
      <header className="flex flex-wrap items-end justify-between gap-3 px-1">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-brand text-3xl font-normal tracking-tight text-foreground">
              {menuTitle}
            </h1>
            {firstRun && nowMs !== null && !error && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/12 px-2.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-brand/22">
                <span className="size-1.5 rounded-full bg-brand fx-pulse" aria-hidden />
                {formatCountdown(firstRun.getTime(), nowMs)}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{menuDesc}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={startRawEdit}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/65 bg-surface px-3 text-xs text-foreground shadow-2xs transition-colors hover:border-brand/40"
          >
            <Pencil className="size-3.5 text-muted-foreground" />
            整体编辑
          </button>
          <button
            type="button"
            disabled={isDefault}
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs text-muted-foreground transition-colors hover:bg-surface hover:text-foreground disabled:opacity-40"
          >
            <RotateCcw className="size-3.5" />
            重置
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-medium text-background shadow-2xs transition-opacity hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? "已复制" : "复制表达式"}
          </button>
        </div>
      </header>

      <CronWorkbench
        fields={fields}
        activeField={activeField}
        description={description}
        error={error}
        editingRaw={editingRaw}
        rawDraft={rawDraft}
        onRawDraftChange={setRawDraft}
        onCommitRawEdit={commitRawEdit}
        onCancelRawEdit={() => setEditingRaw(false)}
        onSelectField={setActiveField}
        onChangeField={handleChangeField}
        onReplaceAll={handleReplaceAll}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CronTimeline
            nextRuns={nextRuns}
            nowMs={nowMs}
            error={error}
            runCount={runCount}
            timeZone={timeZone}
            onChangeRunCount={setRunCount}
          />
        </div>

        <div className="lg:col-span-5">
          <CronSidebar
            cron={cron}
            activeField={activeField}
            onApplyPreset={handleReplaceAll}
            onApplySyntax={handleChangeField}
          />
        </div>
      </div>
    </Container>
  );
}

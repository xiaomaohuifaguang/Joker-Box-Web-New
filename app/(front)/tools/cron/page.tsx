"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Container } from "@/components/Container";
import { RequirePermission } from "@/components/RequirePermission";
import { useMounted } from "@/hooks/useMounted";
import { CronSidebar } from "./_components/CronSidebar";
import { CronTimeline } from "./_components/CronTimeline";
import { CronWorkbench } from "./_components/CronWorkbench";
import { DEFAULT_CRON_FIELDS, parseCronExpression } from "./_components/cronUtils";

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
  const mounted = useMounted();
  const nowMs = useSyncExternalStore(subscribeClock, getClientNow, getServerNow);
  const [fields, setFields] = useState<string[]>([...DEFAULT_CRON_FIELDS]);
  const [activeField, setActiveField] = useState<number>(0);
  const [runCount, setRunCount] = useState<number>(5);

  const cron = fields.join(" ");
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

  return (
    <RequirePermission>
      <Container className="py-8 md:py-12">
        <header className="mb-6">
          <h1 className="text-page-title font-semibold">Cron 时间表达式</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            5 段：分 时 日 月 周。支持分段编辑、直接粘贴整条表达式，实时预览说明与触发时间。
          </p>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-8">
            <CronWorkbench
              fields={fields}
              activeField={activeField}
              description={description}
              error={error}
              onSelectField={setActiveField}
              onChangeField={handleChangeField}
              onReplaceAll={handleReplaceAll}
              onReset={handleReset}
            />
            <CronTimeline
              nextRuns={nextRuns}
              nowMs={nowMs}
              error={error}
              runCount={runCount}
              timeZone={timeZone}
              onChangeRunCount={setRunCount}
            />
          </div>

          <div className="lg:col-span-4">
            <CronSidebar
              cron={cron}
              activeField={activeField}
              onApplyPreset={handleReplaceAll}
              onApplySyntax={handleChangeField}
            />
          </div>
        </div>
      </Container>
    </RequirePermission>
  );
}

"use client";

import { useState } from "react";
import { LayoutDashboard, RefreshCw, UserPlus, Users } from "lucide-react";
import {
  ConsolePageHeader,
  CREST_OUTLINE_BTN_CLASS,
} from "@/components/console/ConsolePageHeader";
import { Button } from "@/components/ui/button";
import { useDisplayBoardStats } from "@/hooks/useDisplayBoardStats";
import { cn } from "@/lib/utils";
import { ApiTopChart } from "./_components/ApiTopChart";
import { RegisterTrendChart } from "./_components/RegisterTrendChart";
import { StatCard } from "./_components/StatCard";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// 数据展板：统计展示页（方案 B · 曜石冠顶台，跟随主题）。
// 数据源 /statisticalCenter/* 三路接口（见 useDisplayBoardStats），仅手动刷新。
export default function DisplayBoardPage() {
  const [days, setDays] = useState(7);
  const [limit, setLimit] = useState(10);
  const { people, registerTrend, apiReqTop, updatedAt, loading, refresh } =
    useDisplayBoardStats({ days, limit });

  const updatedLabel = updatedAt
    ? `数据更新于 ${pad(updatedAt.getHours())}:${pad(updatedAt.getMinutes())}:${pad(updatedAt.getSeconds())}`
    : "系统核心运营指标实时概览";

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="数据展板"
        icon={LayoutDashboard}
        defaultSubtitle={updatedLabel}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
            className={cn("h-8", CREST_OUTLINE_BTN_CLASS)}
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            刷新
          </Button>
        }
      />

      {/* 曜石 KPI 英雄卡片 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          icon={Users}
          label="系统总用户数"
          value={people.data?.total ?? null}
          loading={people.loading}
          error={people.error}
          onRetry={refresh}
          accent="brand"
        />
        <StatCard
          icon={UserPlus}
          label="今日注册"
          value={people.data?.todayRegister ?? null}
          loading={people.loading}
          error={people.error}
          onRetry={refresh}
          accent="brand-2"
        />
      </div>

      {/* 图表 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RegisterTrendChart
          data={registerTrend.data}
          days={days}
          onDaysChange={setDays}
          loading={registerTrend.loading}
          error={registerTrend.error}
          onRetry={refresh}
        />
        <ApiTopChart
          data={apiReqTop.data}
          limit={limit}
          onLimitChange={setLimit}
          loading={apiReqTop.loading}
          error={apiReqTop.error}
          onRetry={refresh}
        />
      </div>
    </div>
  );
}

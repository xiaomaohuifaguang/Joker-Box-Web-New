"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ChartData } from "@/types";
import { ChartBodyState } from "./ChartBodyState";
import { ChartCard } from "./ChartCard";

const chartConfig = {
  count: { label: "请求次数", color: "var(--color-chart-2)" },
} satisfies ChartConfig;

const LIMIT_OPTIONS = [10, 20, 30] as const;

// 估算文本像素宽（中文/全角约 12.5px，ASCII 约 7px；忽略零宽空格）。
function visualWidth(str: string): number {
  let w = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code === 0x200b) continue;
    w += code > 127 ? 12.5 : 7;
  }
  return w;
}

// 按最大像素宽截断纵轴长标签并补省略号（悬停 Tooltip 仍完整显示）。
function truncateLabel(value: string, maxPx: number): string {
  if (visualWidth(value) <= maxPx) return value;
  let w = 0;
  let i = 0;
  const limit = maxPx - 12;
  while (i < value.length) {
    const code = value.charCodeAt(i);
    const step = code === 0x200b ? 0 : code > 127 ? 12.5 : 7;
    if (w + step > limit) break;
    w += step;
    i += 1;
  }
  return `${value.slice(0, i)}…`;
}

// API 请求 TOP N：横向条形图（接口名放纵轴）。
// 三个细节：
// 1) recharts 分类轴对相同类别值去重——TOP N 若有重名接口，同名行会叠在一起
//    （肉眼可见"少了"），所以重名追加零宽空格让 key 唯一、显示不变；
// 2) 纵轴按中文/ASCII 真实像素宽估算（封顶 220px），超长名省略显示防左侧裁切，Tooltip 仍完整；
// 3) 条数 >10 时按每行 28px 撑高并在卡片内纵向滚动，避免标签拥挤重叠且保持与左侧卡片等高。
export function ApiTopChart({
  data,
  limit,
  onLimitChange,
  loading,
  error,
  onRetry,
}: {
  data: ChartData | null;
  limit: number;
  onLimitChange: (limit: number) => void;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const { points, axisWidth } = useMemo(() => {
    const seen = new Map<string, number>();
    const pts = (data?.xdata ?? []).map((raw, i) => {
      const dup = seen.get(raw) ?? 0;
      seen.set(raw, dup + 1);
      return {
        name: raw + "\u200B".repeat(dup),
        count: Number(data?.ydata[i]) || 0,
      };
    });
    const longest = pts.reduce((m, p) => Math.max(m, visualWidth(p.name)), 0);
    return {
      points: pts,
      axisWidth: Math.min(220, Math.max(120, Math.ceil(longest + 14))),
    };
  }, [data]);

  const scrollable = points.length > 10;

  return (
    <ChartCard
      title={`API 请求 TOP ${limit}`}
      subtitle="按请求次数"
      action={
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={String(limit)}
          onValueChange={(v) => {
            if (v) onLimitChange(Number(v));
          }}
          aria-label="展示条数"
        >
          {LIMIT_OPTIONS.map((n) => (
            <ToggleGroupItem
              key={n}
              value={String(n)}
              className="h-7 px-2 text-xs tabular-nums"
            >
              Top {n}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      }
    >
      {loading || error || points.length === 0 ? (
        <ChartBodyState
          loading={loading}
          error={error}
          empty={points.length === 0}
          onRetry={onRetry}
        />
      ) : (
        <div className={scrollable ? "h-full overflow-y-auto pr-1" : "h-full"}>
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-full w-full"
            style={
              scrollable ? { height: `${points.length * 28}px` } : undefined
            }
          >
            <BarChart
              data={points}
              layout="vertical"
              margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid horizontal={false} />
              <XAxis
                type="number"
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                fontSize={12}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={axisWidth}
                tickLine={false}
                axisLine={false}
                fontSize={12}
                interval={0}
                tickFormatter={(v: string) => truncateLabel(v, axisWidth - 14)}
              />
              <ChartTooltip
                content={<ChartTooltipContent />}
                cursor={{ fill: "var(--muted)" }}
              />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={[0, 4, 4, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ChartContainer>
        </div>
      )}
    </ChartCard>
  );
}

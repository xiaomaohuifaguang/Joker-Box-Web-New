"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import {
  getApiReqTotal,
  getPeopleCount,
  getPeopleCreateByDay,
} from "@/lib/api/statistics";
import type { ChartData, PeopleCount } from "@/types";

// 展板单个数据区（KPI / 图表）的加载状态：三路接口独立请求、独立容错，
// 任一失败只影响对应卡片，不拖垮整页。
export interface BoardSection<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

const INITIAL: BoardSection<never> = { data: null, loading: true, error: null };

function toMessage(err: unknown): string {
  return err instanceof ApiError ? err.message : "加载失败";
}

// 数据展板统计：peopleCount / peopleCreateByDay / apiReqTotal 三路独立拉取与容错。
// 切换 days / limit 只重拉对应图表；refresh() 手动重拉全部；updatedAt 记录最近一次落定时间。
export function useDisplayBoardStats(options?: {
  days?: number;
  limit?: number;
}) {
  const days = options?.days ?? 7;
  const limit = options?.limit ?? 10;

  const [refreshKey, setRefreshKey] = useState(0);
  const [people, setPeople] = useState<BoardSection<PeopleCount>>(INITIAL);
  const [registerTrend, setRegisterTrend] =
    useState<BoardSection<ChartData>>(INITIAL);
  const [apiReqTop, setApiReqTop] = useState<BoardSection<ChartData>>(INITIAL);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  // 刷新或参数变化时回到加载态（render 期内条件 setState；effect 内只在异步回调 setState）。
  const [prevPeopleKey, setPrevPeopleKey] = useState(refreshKey);
  if (prevPeopleKey !== refreshKey) {
    setPrevPeopleKey(refreshKey);
    setPeople((s) => ({ ...s, loading: true, error: null }));
  }

  const trendKey = `${days}|${refreshKey}`;
  const [prevTrendKey, setPrevTrendKey] = useState(trendKey);
  if (prevTrendKey !== trendKey) {
    setPrevTrendKey(trendKey);
    setRegisterTrend((s) => ({ ...s, loading: true, error: null }));
  }

  const topKey = `${limit}|${refreshKey}`;
  const [prevTopKey, setPrevTopKey] = useState(topKey);
  if (prevTopKey !== topKey) {
    setPrevTopKey(topKey);
    setApiReqTop((s) => ({ ...s, loading: true, error: null }));
  }

  useEffect(() => {
    let cancelled = false;
    getPeopleCount()
      .then((data) => {
        if (!cancelled) setPeople({ data, loading: false, error: null });
      })
      .catch((err) => {
        if (!cancelled)
          setPeople({ data: null, loading: false, error: toMessage(err) });
      })
      .finally(() => {
        if (!cancelled) setUpdatedAt(new Date());
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    let cancelled = false;
    getPeopleCreateByDay(days)
      .then((data) => {
        if (!cancelled) setRegisterTrend({ data, loading: false, error: null });
      })
      .catch((err) => {
        if (!cancelled)
          setRegisterTrend({
            data: null,
            loading: false,
            error: toMessage(err),
          });
      })
      .finally(() => {
        if (!cancelled) setUpdatedAt(new Date());
      });
    return () => {
      cancelled = true;
    };
  }, [days, refreshKey]);

  useEffect(() => {
    let cancelled = false;
    getApiReqTotal(limit)
      .then((data) => {
        if (!cancelled) setApiReqTop({ data, loading: false, error: null });
      })
      .catch((err) => {
        if (!cancelled)
          setApiReqTop({ data: null, loading: false, error: toMessage(err) });
      })
      .finally(() => {
        if (!cancelled) setUpdatedAt(new Date());
      });
    return () => {
      cancelled = true;
    };
  }, [limit, refreshKey]);

  const refresh = () => setRefreshKey((k) => k + 1);
  const loading = people.loading || registerTrend.loading || apiReqTop.loading;

  return { people, registerTrend, apiReqTop, updatedAt, loading, refresh };
}

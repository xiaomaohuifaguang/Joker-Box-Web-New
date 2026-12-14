import { api } from "@/lib/api";
import type { ChartData, PeopleCount } from "@/types";

// 统计中心（/statisticalCenter/*）：数据展板数据源，三个接口均为 GET。

// 用户统计：系统总用户数 + 今日注册数。
export async function getPeopleCount(): Promise<PeopleCount> {
  const { data } = await api.get<PeopleCount>("/statisticalCenter/peopleCount");
  return data;
}

// 近 N 天新注册用户数：xdata=日期，ydata=注册数。days 可选（1~90，默认 7）。
export async function getPeopleCreateByDay(days?: number): Promise<ChartData> {
  const { data } = await api.get<ChartData>(
    "/statisticalCenter/peopleCreateByDay",
    days !== undefined ? { days } : undefined,
  );
  return data;
}

// API 请求统计 TOP N：xdata=接口名，ydata=请求次数。limit 可选（1~50，默认 10）。
export async function getApiReqTotal(limit?: number): Promise<ChartData> {
  const { data } = await api.get<ChartData>(
    "/statisticalCenter/apiReqTotal",
    limit !== undefined ? { limit } : undefined,
  );
  return data;
}

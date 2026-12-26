import { RouteLoading } from "@/components/RouteLoading";

// 全局路由加载兜底（/login、/register、/test 等无外壳路由）。
export default function Loading() {
  return <RouteLoading />;
}

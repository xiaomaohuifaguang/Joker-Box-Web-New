import { RouteLoading } from "@/components/RouteLoading";

// 前台路由加载态（在 (front) 外壳内渲染，Header/Footer 或侧栏保留）。
export default function Loading() {
  return <RouteLoading />;
}

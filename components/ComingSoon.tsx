import type { ReactNode } from "react";
import { StatusPlaque } from "@/components/StatusPlaque";

// 占位页提示：功能未上线时用。未实现的菜单路由建一个 page.tsx 直接渲染 <ComingSoon />。
// 纯展示（Server Component），统一走曜石铭牌 StatusPlaque。
export function ComingSoon({
  title = "敬请期待",
  description,
}: {
  title?: string;
  description?: ReactNode;
}) {
  return (
    <StatusPlaque
      code="SOON"
      badge="筹备中"
      tone="brand"
      title={title}
      description={description ?? "这个功能还在打磨中，稍后回来看看。"}
      meta="状态：开发中 · 敬请期待"
    />
  );
}

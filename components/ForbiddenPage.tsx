import { FrontShell } from "@/app/(front)/_components/FrontShell";
import { ErrorState } from "@/components/ErrorState";
import { FORBIDDEN_PROPS } from "@/lib/error-pages";

// 前台外壳的 403 页（跟随用户前台布局偏好：top / side，与 NotFoundPage 保持一致）。
// 供 /test/403 测试路由复用；文案来自 lib/error-pages。
export function ForbiddenPage() {
  return (
    <FrontShell>
      <ErrorState {...FORBIDDEN_PROPS} />
    </FrontShell>
  );
}

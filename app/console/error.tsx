"use client";

import { useEffect } from "react";
import Link from "next/link";
import { LayoutDashboard, RotateCcw } from "lucide-react";
import { ErrorState } from "@/components/ErrorState";
import { Button } from "@/components/ui/button";

// 后台错误态（在 console 外壳内渲染，侧栏 + 顶栏保留）。
export default function ConsoleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      code="ERR"
      badge="运行异常"
      tone="error"
      title="后台加载出错"
      message="后台页面渲染时发生意外错误，请重试。"
      meta={error.digest ? `digest: ${error.digest}` : undefined}
      actions={
        <>
          <Button size="sm" onClick={reset}>
            <RotateCcw className="size-3.5" />
            重试
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link href="/console">
              <LayoutDashboard className="size-3.5" />
              返回仪表盘
            </Link>
          </Button>
        </>
      }
    />
  );
}

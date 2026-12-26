"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RotateCcw } from "lucide-react";
import { ErrorState } from "@/components/ErrorState";
import { Button } from "@/components/ui/button";

// 全局错误兜底：捕获未被更下层 error.tsx 接住的渲染错误。
export default function GlobalError({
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
      title="页面加载出错"
      message="页面加载时发生意外错误，请重试。"
      meta={error.digest ? `digest: ${error.digest}` : undefined}
      actions={
        <>
          <Button size="sm" onClick={reset}>
            <RotateCcw className="size-3.5" />
            重试
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link href="/">
              <Home className="size-3.5" />
              返回首页
            </Link>
          </Button>
        </>
      }
    />
  );
}

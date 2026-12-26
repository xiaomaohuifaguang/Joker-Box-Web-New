import type { ReactNode } from "react";
import Link from "next/link";
import { Home } from "lucide-react";
import {
  StatusPlaque,
  type StatusPlaqueTone,
} from "@/components/StatusPlaque";
import { Button } from "@/components/ui/button";

function inferDefaults(code: string): { badge: string; tone: StatusPlaqueTone } {
  if (code === "403") return { badge: "访问受限", tone: "error" };
  if (code === "404") return { badge: "未找到", tone: "warning" };
  if (code === "ERR" || code === "500") return { badge: "运行异常", tone: "error" };
  return { badge: "提示", tone: "brand" };
}

// 错误页内容（404/403/运行时异常复用）：走统一曜石铭牌 StatusPlaque。
export function ErrorState({
  code,
  title,
  message,
  badge,
  tone,
  meta,
  actions,
}: {
  code: string;
  title: string;
  message: string;
  badge?: string;
  tone?: StatusPlaqueTone;
  meta?: string;
  actions?: ReactNode;
}) {
  const defaults = inferDefaults(code);
  return (
    <StatusPlaque
      code={code}
      badge={badge ?? defaults.badge}
      tone={tone ?? defaults.tone}
      title={title}
      description={message}
      meta={meta}
      actions={
        actions ?? (
          <Button size="sm" asChild>
            <Link href="/">
              <Home className="size-3.5" />
              返回首页
            </Link>
          </Button>
        )
      }
    />
  );
}

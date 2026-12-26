"use client";

import type { CSSProperties } from "react";
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "@/hooks/useTheme";

// Toast 通知（方案 B · 轻盈浮岛）：毛玻璃卡片 + 28px 柔和语义徽标 + 清晰正文。
// 用项目自有 useTheme().scheme，不依赖 next-themes。
const Toaster = ({ ...props }: ToasterProps) => {
  const { scheme } = useTheme();

  return (
    <Sonner
      theme={scheme}
      className="toaster group"
      icons={{
        success: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-success/30 bg-success/10 text-success">
            <CircleCheckIcon className="!m-0 size-4" />
          </span>
        ),
        info: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-info/30 bg-info/10 text-info">
            <InfoIcon className="!m-0 size-4" />
          </span>
        ),
        warning: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-warning/35 bg-warning/10 text-warning">
            <TriangleAlertIcon className="!m-0 size-4" />
          </span>
        ),
        error: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-error/30 bg-error/10 text-error">
            <OctagonXIcon className="!m-0 size-4" />
          </span>
        ),
        loading: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-brand/30 bg-brand/10 text-brand">
            <Loader2Icon className="!m-0 size-4 motion-safe:animate-spin" />
          </span>
        ),
      }}
      toastOptions={{
        classNames: {
          toast:
            "!items-center !gap-3 !rounded-xl !px-3.5 !py-2.5 !shadow-md backdrop-blur-md",
          icon: "!m-0 !size-7 shrink-0 !items-center !justify-center [&>svg]:!m-0",
          title: "!text-xs !font-semibold !text-foreground",
          description: "!text-[11px] !text-muted-foreground",
          success: "!border-success/35",
          info: "!border-info/35",
          warning: "!border-warning/35",
          error: "!border-error/35",
        },
      }}
      style={
        {
          "--normal-bg": "color-mix(in oklab, var(--surface) 95%, transparent)",
          "--normal-text": "var(--foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "0.75rem",
        } as CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };

"use client";

import { useRef, type ComponentProps, type PointerEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AuthSubmitButtonProps extends ComponentProps<typeof Button> {
  loading?: boolean;
  loadingText?: string;
}

/**
 * 认证主操作按钮：悬停时金属光晕跟随指针水平掠过，与左侧烫金百搭牌材质呼应。
 */
export function AuthSubmitButton({
  loading = false,
  loadingText,
  children,
  className,
  disabled,
  onPointerMove,
  onPointerLeave,
  ...props
}: AuthSubmitButtonProps) {
  const sheenHostRef = useRef<HTMLButtonElement>(null);

  function handlePointerMove(e: PointerEvent<HTMLButtonElement>) {
    const el = sheenHostRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--btn-x", `${(e.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty("--btn-o", "1");
    }
    onPointerMove?.(e);
  }

  function handlePointerLeave(e: PointerEvent<HTMLButtonElement>) {
    const el = sheenHostRef.current;
    if (el) {
      el.style.setProperty("--btn-o", "0");
    }
    onPointerLeave?.(e);
  }

  return (
    <Button
      ref={sheenHostRef}
      type="submit"
      disabled={disabled || loading}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn("auth-submit-btn h-11 w-full text-base", className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className="auth-submit-sheen pointer-events-none absolute inset-0"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {loading && loadingText ? loadingText : children}
      </span>
    </Button>
  );
}

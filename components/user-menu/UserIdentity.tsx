"use client";

import { useEffect, useRef, useState } from "react";
import { Building2, Check, Copy, Mail, Shield } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { useUserDisplay } from "@/hooks/useUserDisplay";
import { cn } from "@/lib/utils";
import { OBSIDIAN_INK_VARS } from "./obsidian";

// 用户身份卡（方案 D「曜石凭卡」）：主题派生的深墨金属质感凭卡 + 半透明信息条（角色、机构、邮箱一键复制）。
export function UserIdentity() {
  const { user, name, initials } = useUserDisplay();
  const hasDetails = !!(user?.roles?.length || user?.orgs?.length || user?.mail);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopyMail(mail: string) {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(mail);
        ok = true;
      } else {
        // 非 HTTPS 内网下 navigator.clipboard 不可用，降级用隐藏 textarea 复制
        const ta = document.createElement("textarea");
        ta.value = mail;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      }
    } catch {
      ok = false;
    }
    if (!ok) return;
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopied(false);
    }, 1500);
  }

  return (
    <div
      data-slot="user-identity-card"
      className={cn(
        "relative overflow-hidden rounded-[calc(var(--radius)*1.4)] bg-(--ink) p-4 text-(--ink-fg) shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_12px_28px_-12px_rgb(0_0_0/0.45)]",
        OBSIDIAN_INK_VARS,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(100%_90%_at_95%_0%,color-mix(in_oklab,var(--brand)_36%,transparent),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_80%_at_0%_100%,color-mix(in_oklab,var(--brand-2)_20%,transparent),transparent_62%)]"
      />

      <div className="relative flex items-center gap-3">
        <UserAvatar
          userId={user?.userId}
          initials={initials}
          className="size-12 shrink-0 rounded-[calc(var(--radius)*1.1)] shadow-md ring-2 ring-white/15"
          fallbackClassName="rounded-[calc(var(--radius)*1.1)] bg-brand-2 text-sm font-semibold text-background"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[15px] font-semibold tracking-tight text-(--ink-fg)">
              {name}
            </span>
            {user?.admin && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-(--ink-brand)/18 px-2 py-0.5 text-[10px] font-medium text-(--ink-brand) ring-1 ring-inset ring-(color:--ink-brand)/35">
                <span
                  className="size-1.5 rounded-full bg-(--ink-brand) shadow-[0_0_6px_var(--ink-brand)]"
                  aria-hidden="true"
                />
                管理员
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate font-mono text-xs text-(--ink-muted)">
            @{user?.username ?? "-"}
          </p>
        </div>
      </div>

      {hasDetails && (
        <div className="relative mt-3.5 flex flex-col gap-2 rounded-xl border border-(--ink-line) bg-white/[0.05] p-2.5 text-xs">
          {user?.roles?.length ? (
            <div className="flex items-start gap-2">
              <Shield className="mt-0.5 size-3.5 shrink-0 text-(--ink-muted)" />
              <div className="flex flex-wrap gap-1">
                {user.roles.map((r) => (
                  <span
                    key={r.id ?? r.name}
                    className="rounded-[calc(var(--radius)*0.5)] bg-white/[0.1] px-1.5 py-0.5 text-[11px] font-medium text-(--ink-fg)"
                  >
                    {r.name}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          {user?.orgs?.length ? (
            <div className="flex items-start gap-2">
              <Building2 className="mt-0.5 size-3.5 shrink-0 text-(--ink-muted)" />
              {/* 机构可能多且名称长：换行全显，高度封顶可滚动；超长名 title 悬停见全名 */}
              <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto [--scrollbar-thumb:color-mix(in_oklab,var(--ink-brand)_38%,transparent)] [--scrollbar-thumb-hover:color-mix(in_oklab,var(--ink-brand)_78%,var(--ink-fg))] [--scrollbar-thumb-active:var(--ink-brand)]">
                {user.orgs.map((o) => (
                  <span
                    key={o.id ?? o.name}
                    title={o.name}
                    className="max-w-full truncate rounded-[calc(var(--radius)*0.5)] border border-(--ink-line) bg-white/[0.04] px-1.5 py-0.5 text-[11px] text-(--ink-fg)/85"
                  >
                    {o.name}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          {user?.mail ? (
            <div
              className={cn(
                "flex items-center gap-2",
                (user?.roles?.length || user?.orgs?.length) && "border-t border-(--ink-line) pt-2",
              )}
            >
              <Mail className="size-3.5 shrink-0 text-(--ink-muted)" />
              <span
                title={user.mail}
                className="min-w-0 flex-1 truncate font-mono text-[11px] text-(--ink-fg)/85"
              >
                {user.mail}
              </span>
              <button
                type="button"
                aria-label="复制邮箱"
                title={copied ? "已复制" : "复制邮箱"}
                onClick={() => void handleCopyMail(user.mail)}
                className="flex size-5 shrink-0 items-center justify-center rounded-sm text-(--ink-muted) transition-colors hover:bg-white/[0.12] hover:text-(--ink-fg) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(color:--ink-brand)/60"
              >
                {copied ? (
                  <Check className="size-3 text-(--ink-brand)" />
                ) : (
                  <Copy className="size-3" />
                )}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

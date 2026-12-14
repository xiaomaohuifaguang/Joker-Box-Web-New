"use client";

import { useEffect, useSyncExternalStore, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { ApiError } from "@/lib/api";
import { login } from "@/lib/api/auth";
import { isLoggedIn, onAuthChange, setToken } from "@/lib/auth";
import { useMounted } from "@/hooks/useMounted";
import { useCredentials } from "@/hooks/useCredentials";
import { clearCredentials, getCredentials, saveCredentials } from "@/lib/credentials";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";

// 统一登录页：已登录则跳走；提交账密拿 token；「记住密码」base64 存 localStorage。
// 输入框非受控（defaultValue 从记住的凭证回填），关浏览器 autofill（密码框 new-password）。

// 从 URL 读 from，校验以 / 开头防开放重定向；默认 /（首页）。
function getRedirectTarget(): string {
  if (typeof window === "undefined") return "/";
  const params = new URLSearchParams(window.location.search);
  const from = params.get("from");
  return from && from.startsWith("/") ? from : "/";
}

export default function LoginPage() {
  const router = useRouter();
  const mounted = useMounted();
  const authenticated = useSyncExternalStore(
    onAuthChange,
    () => isLoggedIn(),
    () => false,
  );
  const creds = useCredentials();

  const [error, setError] = useState<string | null>(null);
  const [errorCount, setErrorCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  // 首帧不判定；挂载后若已登录则跳走（避免登录表单一闪而过）
  useEffect(() => {
    if (!mounted) return;
    if (authenticated) router.replace(getRedirectTarget());
  }, [mounted, authenticated, router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const fd = new FormData(e.currentTarget);
      const username = String(fd.get("username") ?? "");
      const password = String(fd.get("password") ?? "");
      const remember = fd.get("remember") != null;

      const token = await login(username, password);
      // 记住密码：勾选 -> 存；不勾选且同账号已存 -> 清空
      if (remember) {
        saveCredentials(username, password);
      } else {
        const saved = getCredentials();
        if (saved && saved.username === username) clearCredentials();
      }
      setSucceeded(true);
      setToken(token);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "登录失败");
      setErrorCount((c) => c + 1);
    } finally {
      setLoading(false);
    }
  }

  if (!mounted) return null;
  if (authenticated) return null;

  const cardFaceDown = passwordFocused && !passwordVisible;

  return (
    <AuthShell
      mode="login"
      title="欢迎回来"
      subtitle="输入账号信息以进入工作区"
      cardFaceDown={cardFaceDown}
      errorCount={errorCount}
      success={succeeded}
    >
      <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-4.5">
        {error && (
          <div
            key={errorCount}
            role="alert"
            className="auth-error-banner flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/8 px-3.5 py-2.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="username">用户名</Label>
          <Input
            id="username"
            name="username"
            autoComplete="off"
            placeholder="请输入用户名"
            defaultValue={creds?.username ?? ""}
            className="h-10.5 bg-background/60 transition-colors focus-visible:bg-surface"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">密码</Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="请输入密码"
            defaultValue={creds?.password ?? ""}
            visible={passwordVisible}
            onVisibleChange={setPasswordVisible}
            onFocus={() => setPasswordFocused(true)}
            onBlur={() => setPasswordFocused(false)}
            className="h-10.5 bg-background/60 transition-colors focus-visible:bg-surface"
          />
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <Checkbox id="remember" name="remember" defaultChecked={!!creds} />
          <Label
            htmlFor="remember"
            className="cursor-pointer text-sm font-normal text-muted-foreground"
          >
            记住密码
          </Label>
        </div>

        <AuthSubmitButton loading={loading} loadingText="登录中…" className="mt-1">
          登录
        </AuthSubmitButton>
      </form>
    </AuthShell>
  );
}

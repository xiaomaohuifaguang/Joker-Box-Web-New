"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Check } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { register, sendMailCode } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { cn } from "@/lib/utils";

// 注册表单校验：必填项 + 用户名/密码规则 + 邮箱格式 + 两次密码一致（错误挂在 confirmPassword）。
// 表单只收最少字段；nickname/sex 提交时填默认值（nickname=用户名、sex=未知）。
const USERNAME_RE = /^[A-Za-z][A-Za-z0-9_]{3,19}$/;
const PASSWORD_RE = /^[\x21-\x7E]{8,20}$/;

const schema = z
  .object({
    username: z
      .string()
      .regex(USERNAME_RE, "字母开头，4-20 位字母、数字或下划线"),
    password: z
      .string()
      .regex(PASSWORD_RE, "密码需 8-20 位可见字符（不含空格）"),
    confirmPassword: z.string().min(1, "请再次输入密码"),
    mail: z.email("请输入有效邮箱"),
    code: z.string().min(1, "请输入验证码"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

type RegisterValues = z.infer<typeof schema>;

// 注册页：不做登录重定向（URL 可直接进入）；注册成功跳 /login。
// 关闭浏览器 autofill：form autoComplete="off"，密码框用 "new-password"。
export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [errorCount, setErrorCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [codeCooldown, setCodeCooldown] = useState(0);

  const [pwdFocused, setPwdFocused] = useState(false);
  const [pwdVisible, setPwdVisible] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const form = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      username: "",
      password: "",
      confirmPassword: "",
      mail: "",
      code: "",
    },
  });

  const mail = useWatch({ control: form.control, name: "mail" });
  const password = useWatch({ control: form.control, name: "password" });
  const confirmPassword = useWatch({ control: form.control, name: "confirmPassword" });

  // 验证码 60s 倒计时（setState 在 setTimeout 回调里，非 effect 体）
  useEffect(() => {
    if (codeCooldown <= 0) return;
    const timer = setTimeout(() => setCodeCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [codeCooldown]);

  async function handleSendCode() {
    const mailValue = form.getValues("mail");
    if (!mailValue) {
      setError("请先填写邮箱");
      setErrorCount((c) => c + 1);
      return;
    }
    setError(null);
    setSendingCode(true);
    try {
      await sendMailCode(mailValue);
      setCodeCooldown(60);
      toast.success("验证码已发送至邮箱");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "验证码发送失败");
      setErrorCount((c) => c + 1);
    } finally {
      setSendingCode(false);
    }
  }

  async function onSubmit(values: RegisterValues) {
    setError(null);
    setLoading(true);
    try {
      await register({
        username: values.username,
        password: values.password,
        nickname: values.username,
        mail: values.mail,
        code: values.code,
        sex: "未知",
      });
      setSucceeded(true);
      toast.success("注册成功，请登录");
      router.replace("/login");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "注册失败");
      setErrorCount((c) => c + 1);
    } finally {
      setLoading(false);
    }
  }

  const cardFaceDown =
    (pwdFocused && !pwdVisible) || (confirmFocused && !confirmVisible);

  const pwdValid = PASSWORD_RE.test(password);
  const pwdMatched = confirmPassword.length > 0 && password === confirmPassword;

  return (
    <AuthShell
      mode="register"
      title="创建账号"
      subtitle="所有项目必填，邮箱用于接收验证码"
      cardFaceDown={cardFaceDown}
      errorCount={errorCount}
      success={succeeded}
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit, () => setErrorCount((c) => c + 1))}
          autoComplete="off"
          className="flex flex-col gap-3.5"
        >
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

          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>用户名</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="off"
                    placeholder="字母开头，4-20 位字母/数字/下划线"
                    {...field}
                    className="h-10 bg-background/60 transition-colors focus-visible:bg-surface"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>密码</FormLabel>
                <FormControl>
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder="8-20 位可见字符（不含空格）"
                    visible={pwdVisible}
                    onVisibleChange={setPwdVisible}
                    {...field}
                    onFocus={() => setPwdFocused(true)}
                    onBlur={() => {
                      field.onBlur();
                      setPwdFocused(false);
                    }}
                    className="h-10 bg-background/60 transition-colors focus-visible:bg-surface"
                  />
                </FormControl>
                {password.length > 0 && (
                  <div className="flex items-center gap-3 pt-0.5 text-xs text-muted-foreground">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 transition-colors",
                        pwdValid && "text-success",
                      )}
                    >
                      <Check
                        className={cn(
                          "h-3 w-3 transition-opacity",
                          pwdValid ? "opacity-100" : "opacity-35",
                        )}
                        aria-hidden="true"
                      />
                      8-20 位无空格
                    </span>
                    {confirmPassword.length > 0 && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 transition-colors",
                          pwdMatched && "text-success",
                        )}
                      >
                        <Check
                          className={cn(
                            "h-3 w-3 transition-opacity",
                            pwdMatched ? "opacity-100" : "opacity-35",
                          )}
                          aria-hidden="true"
                        />
                        两次一致
                      </span>
                    )}
                  </div>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>确认密码</FormLabel>
                <FormControl>
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder="请再次输入密码"
                    visible={confirmVisible}
                    onVisibleChange={setConfirmVisible}
                    {...field}
                    onFocus={() => setConfirmFocused(true)}
                    onBlur={() => {
                      field.onBlur();
                      setConfirmFocused(false);
                    }}
                    className="h-10 bg-background/60 transition-colors focus-visible:bg-surface"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="mail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>邮箱</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="off"
                    placeholder="name@example.com"
                    {...field}
                    className="h-10 bg-background/60 transition-colors focus-visible:bg-surface"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="code"
            render={({ field }) => (
              <FormItem>
                <FormLabel>验证码</FormLabel>
                <div className="flex gap-2">
                  <FormControl>
                    <Input
                      autoComplete="off"
                      placeholder="邮箱验证码"
                      {...field}
                      className="h-10 bg-background/60 transition-colors focus-visible:bg-surface"
                    />
                  </FormControl>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSendCode}
                    disabled={sendingCode || codeCooldown > 0 || !mail}
                    className="h-10 min-w-[100px] shrink-0 bg-background/60 tabular-nums"
                  >
                    {codeCooldown > 0
                      ? `${codeCooldown}s`
                      : sendingCode
                        ? "发送中…"
                        : "发送验证码"}
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <AuthSubmitButton
            loading={loading}
            loadingText="注册中…"
            className="mt-1.5"
          >
            注册
          </AuthSubmitButton>
        </form>
      </Form>
    </AuthShell>
  );
}

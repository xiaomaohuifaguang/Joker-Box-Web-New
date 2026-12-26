"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { PasswordInput } from "@/app/(front)/settings/_components/PasswordInput";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { notifyApiError } from "@/lib/api";
import { changePassword } from "@/lib/api/auth";
import { cn } from "@/lib/utils";

// 后端密码规则：8-20 位可见 ASCII 字符（不含空白）
const PASSWORD_RE = /^[\x21-\x7E]{8,20}$/;
const VISIBLE_ASCII_RE = /^[\x21-\x7E]*$/;
const PASSWORD_RULE_TEXT = "8-20 位可见字符（不含空格）";

const schema = z
  .object({
    oldPassword: z.string().min(1, "请输入原密码"),
    newPassword: z.string().regex(PASSWORD_RE, `密码需 ${PASSWORD_RULE_TEXT}`),
    confirmPassword: z.string().min(1, "请再次输入新密码"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

type SecurityValues = z.infer<typeof schema>;

function evaluatePassword(newPassword: string, confirmPassword: string) {
  const hasValue = newPassword.length > 0;
  const lengthOk = newPassword.length >= 8 && newPassword.length <= 20;
  const charsetOk = hasValue && VISIBLE_ASCII_RE.test(newPassword);
  const matchOk =
    hasValue && confirmPassword.length > 0 && newPassword === confirmPassword;

  let categories = 0;
  if (/[a-z]/.test(newPassword)) categories += 1;
  if (/[A-Z]/.test(newPassword)) categories += 1;
  if (/\d/.test(newPassword)) categories += 1;
  if (/[^a-zA-Z0-9\s]/.test(newPassword)) categories += 1;

  let strength: 0 | 1 | 2 | 3 = 0;
  if (hasValue && charsetOk) {
    if (lengthOk && categories >= 3) strength = 3;
    else if (lengthOk && categories >= 2) strength = 2;
    else strength = 1;
  }

  const strengthLabel =
    strength === 3
      ? "强"
      : strength === 2
        ? "中"
        : strength === 1
          ? "弱"
          : "待输入";

  return { lengthOk, charsetOk, matchOk, strength, strengthLabel };
}

// 修改密码（方案 A 分节柔影卡）：成功后保持登录态（若后端使旧 token 失效，api 层 401 处理会自动清 token）。
export function SecurityForm() {
  const [loading, setLoading] = useState(false);
  const form = useForm<SecurityValues>({
    resolver: zodResolver(schema),
    defaultValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
  });

  const watchedNew = useWatch({ control: form.control, name: "newPassword" }) ?? "";
  const watchedConfirm =
    useWatch({ control: form.control, name: "confirmPassword" }) ?? "";
  const pwdEval = evaluatePassword(watchedNew, watchedConfirm);

  async function onSubmit(values: SecurityValues) {
    setLoading(true);
    try {
      await changePassword(values.oldPassword, values.newPassword);
      toast.success("密码已修改");
      form.reset();
    } catch (err) {
      notifyApiError(err, "修改失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border/75 bg-surface shadow-sm">
      <div className="border-b border-border/60 px-6 py-4">
        <h2 className="text-sm font-semibold text-foreground">修改登录密码</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          修改成功后保持当前登录状态，建议定期更新。
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} autoComplete="off">
          <div className="space-y-4 p-6">
            <FormField
              control={form.control}
              name="oldPassword"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-xs font-medium text-foreground">
                    原密码 *
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder="输入当前密码"
                      autoComplete="current-password"
                      className="bg-background"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="newPassword"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-xs font-medium text-foreground">
                      新密码 *
                    </FormLabel>
                    <FormControl>
                      <PasswordInput
                        placeholder="8-20 位可见字符"
                        autoComplete="new-password"
                        className="bg-background"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-xs font-medium text-foreground">
                      确认新密码 *
                    </FormLabel>
                    <FormControl>
                      <PasswordInput
                        placeholder="再次输入新密码"
                        autoComplete="new-password"
                        className="bg-background"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* 实时密码强度条与规则核验 */}
            <div className="space-y-2 rounded-xl border border-border/60 bg-background/60 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">密码强度</span>
                <span
                  className={cn(
                    "font-medium",
                    pwdEval.strength === 3
                      ? "text-success"
                      : pwdEval.strength === 2
                        ? "text-warning"
                        : pwdEval.strength === 1
                          ? "text-error"
                          : "text-muted-foreground",
                  )}
                >
                  {pwdEval.strengthLabel}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={cn(
                      "h-1.5 rounded-full transition-colors",
                      pwdEval.strength >= step
                        ? pwdEval.strength === 3
                          ? "bg-success"
                          : pwdEval.strength === 2
                            ? "bg-warning"
                            : "bg-error"
                        : "bg-border/70",
                    )}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px]">
                <span
                  className={cn(
                    "inline-flex items-center gap-1",
                    pwdEval.lengthOk ? "text-success" : "text-muted-foreground",
                  )}
                >
                  <Check className="size-3" />
                  8–20 位字符
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1",
                    pwdEval.charsetOk ? "text-success" : "text-muted-foreground",
                  )}
                >
                  <Check className="size-3" />
                  不含空格与非法字符
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1",
                    pwdEval.matchOk ? "text-success" : "text-muted-foreground",
                  )}
                >
                  <Check className="size-3" />
                  两次输入一致
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-border/60 bg-background/45 px-6 py-3.5">
            <Button
              type="submit"
              size="sm"
              disabled={loading}
              className={cn(
                OBSIDIAN_INK_VARS,
                "rounded-full border border-(--ink-line) bg-(--ink) px-5 text-(--ink-fg) hover:opacity-92",
              )}
            >
              {loading ? "提交中…" : "更新密码"}
            </Button>
          </div>
        </form>
      </Form>
    </section>
  );
}

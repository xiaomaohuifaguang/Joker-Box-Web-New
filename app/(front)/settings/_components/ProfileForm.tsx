"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { OBSIDIAN_INK_VARS } from "@/components/user-menu/obsidian";
import { useUser } from "@/hooks/useUser";
import { notifyApiError } from "@/lib/api";
import { updateUserInfo, type Sex } from "@/lib/api/auth";
import { setUser } from "@/lib/user";
import { cn } from "@/lib/utils";
import type { User } from "@/types";

const SEX_OPTIONS: Sex[] = ["男", "女", "未知"];

// 手机号：留空提交 null 显式清除；非空必须 11 位手机号
const schema = z.object({
  nickname: z.string().trim().min(1, "请输入昵称").max(32, "昵称最长 32 字"),
  sex: z.enum(["男", "女", "未知"] as const),
  phone: z
    .string()
    .trim()
    .regex(/^1\d{10}$/, "请输入 11 位手机号")
    .or(z.literal("")),
});

type ProfileValues = z.infer<typeof schema>;

// 个人资料（方案 A 分节柔影卡）：守卫只保证已登录，user 缓存可能尚在拉取，
// 故拆外层等 user、内层再以 user 初始化表单（避免条件 hook）。
export function ProfileForm() {
  const { user } = useUser();
  if (!user) return null;
  return <ProfileFormInner user={user} />;
}

function ProfileFormInner({ user }: { user: User }) {
  const [loading, setLoading] = useState(false);
  const form = useForm<ProfileValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nickname: user.nickname ?? "",
      sex: (user.sex as Sex) || "未知",
      phone: user.phone ?? "",
    },
  });

  async function onSubmit(values: ProfileValues) {
    setLoading(true);
    try {
      const phone = values.phone === "" ? null : values.phone;
      await updateUserInfo({
        nickname: values.nickname,
        sex: values.sex,
        phone,
      });
      // 合并本地缓存触发 user_change，Header/头像菜单与铭牌的昵称即时更新
      setUser({
        ...user,
        nickname: values.nickname,
        sex: values.sex,
        phone: phone ?? "",
      });
      toast.success("资料已保存");
    } catch (err) {
      notifyApiError(err, "保存失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border/75 bg-surface shadow-sm">
      <div className="border-b border-border/60 px-6 py-4">
        <h2 className="text-sm font-semibold text-foreground">基本资料</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          修改后将在全站导航、头像卡片与评论区即时同步。
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} autoComplete="off">
          <div className="space-y-5 p-6">
            {/* 不可修改的账号身份字段（禁用输入框） */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-xs leading-none font-medium text-foreground select-none">
                  用户名
                </span>
                <Input
                  value={`@${user.username}`}
                  disabled
                  className="bg-background/60 font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <span className="block text-xs leading-none font-medium text-foreground select-none">
                  绑定邮箱
                </span>
                <Input
                  value={user.mail ?? ""}
                  placeholder="未绑定"
                  disabled
                  className="bg-background/60 text-xs"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="nickname"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-xs font-medium text-foreground">
                      昵称 *
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="昵称"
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
                name="phone"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-xs font-medium text-foreground">
                      手机号
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="手机号（留空则清除）"
                        inputMode="numeric"
                        className="bg-background font-mono text-xs"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="sex"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="block text-xs font-medium text-foreground">
                    性别
                  </FormLabel>
                  <FormControl>
                    <div
                      role="radiogroup"
                      aria-label="性别"
                      className="inline-flex rounded-xl border border-border/75 bg-background p-1"
                    >
                      {SEX_OPTIONS.map((opt) => {
                        const selected = field.value === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => field.onChange(opt)}
                            className={cn(
                              "rounded-lg px-4 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              selected
                                ? "bg-brand/15 text-foreground"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-background/45 px-6 py-3.5">
            <span className="text-xs text-muted-foreground">
              点击头像支持 JPG / PNG，不超过 5MB
            </span>
            <Button
              type="submit"
              size="sm"
              disabled={loading}
              className={cn(
                OBSIDIAN_INK_VARS,
                "rounded-full border border-(--ink-line) bg-(--ink) px-5 text-(--ink-fg) hover:opacity-92",
              )}
            >
              {loading ? "保存中…" : "保存修改"}
            </Button>
          </div>
        </form>
      </Form>
    </section>
  );
}

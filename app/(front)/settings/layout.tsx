import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Container } from "@/components/Container";
import { RequireAuth } from "@/components/RequireAuth";
import { SettingsHero } from "./_components/SettingsHero";
import { SettingsNav } from "./_components/SettingsNav";

export const metadata: Metadata = { title: "个人设置" };

// 个人设置壳（方案 A · 曜石名片台）：
// 仅登录守卫（不查 authPaths，布局级包一次，子路由切换不重复闪 404）。
// 顶部横向曜石身份铭牌（内置头像上传）+ 居中胶囊分段导航 + 居中单列表单卡。
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <Container className="max-w-3xl flex-1 space-y-5 py-8 md:py-10">
        <SettingsHero />
        <SettingsNav />
        <div className="min-w-0">{children}</div>
      </Container>
    </RequireAuth>
  );
}

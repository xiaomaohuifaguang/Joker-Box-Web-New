"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ClipboardList } from "lucide-react";
import {
  ConsolePageHeader,
  CREST_OUTLINE_BTN_CLASS,
} from "@/components/console/ConsolePageHeader";
import { getDynamicFormInstanceInfo } from "@/lib/api/dynamicForm";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Container } from "@/components/Container";
import type { DynamicForm } from "@/types";
import { DynamicFormRenderer } from "@/app/console/form/dynamicForm-manager/_components/DynamicFormRenderer";

// 实例详情（只读预览）：拉 /dynamicForm/instance/info，字段 value 回填 + defaultValue 兜底，
// linkageRules=[] + disabled 整表只读（实例详情接口不返回联动规则）。
export function InstanceDetailView({
  instanceId,
  onBack,
}: {
  instanceId: string;
  onBack: () => void;
}) {
  const [form, setForm] = useState<DynamicForm | null>(null);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // instanceId 变化时回到加载态并清旧表单头与值（render 期内条件 setState；effect 内只在异步回调 setState）。
  const [prevId, setPrevId] = useState(instanceId);
  if (prevId !== instanceId) {
    setPrevId(instanceId);
    setForm(null);
    setValues({});
    setLoading(true);
    setError(null);
  }

  useEffect(() => {
    let cancelled = false;
    getDynamicFormInstanceInfo(instanceId)
      .then((data) => {
        if (cancelled) return;
        setForm(data);
        // 组受控 values：实例值优先，缺省回退字段默认值（valueOf 也会兜底 defaultValue）。
        const v: Record<string, unknown> = {};
        const all = [
          ...(data.fields ?? []),
          ...(data.groups ?? []).flatMap((g) => g.fields),
        ];
        for (const f of all) {
          if (f.value !== undefined) v[f.fieldId] = f.value;
        }
        setValues(v);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "加载失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [instanceId]);

  return (
    <div className="flex flex-col gap-4">
      {/* 曜石冠顶：显式锁定 title 为表单自身名称 */}
      <ConsolePageHeader
        icon={ClipboardList}
        title={form?.name ?? "实例详情"}
        subtitle={
          [
            form?.version ? `v${form.version}` : null,
            form?.description || "只读实例预览",
          ]
            .filter(Boolean)
            .join(" · ")
        }
        leading={
          <Button
            variant="outline"
            size="icon"
            onClick={onBack}
            aria-label="返回实例列表"
            className={cn("size-8", CREST_OUTLINE_BTN_CLASS)}
          >
            <ArrowLeft className="size-4" />
          </Button>
        }
      />

      {/* 表单区：宽度与前台填表页一致（Container：85% / max 1600 居中） */}
      {loading ? (
        <Container>
          <div className="flex flex-col gap-3 rounded-2xl border border-border/75 bg-surface p-6 shadow-xs">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </Container>
      ) : error ? (
        <div className="flex items-center justify-center rounded-2xl border border-border/75 bg-surface py-24 shadow-xs">
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      ) : form ? (
        <Container className="mt-2">
          <div className="rounded-2xl border border-border/75 bg-surface p-6 shadow-xs">
            <DynamicFormRenderer
              fields={form.fields ?? []}
              groups={form.groups ?? []}
              linkageRules={[]}
              values={values}
              errors={{}}
              onChange={() => {}}
              disabled
            />
          </div>
        </Container>
      ) : null}
    </div>
  );
}

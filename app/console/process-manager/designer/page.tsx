"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAccess } from "@/hooks/useAccess";
import { PERM } from "@/lib/permission-codes";
import { PERMISSION_SCOPE } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { ProcessListPanel } from "./_components/ProcessListPanel";
import { ProcessDesigner } from "./_components/ProcessDesigner";

// 流程设计：列表 / 设计器 / 只读查看三视图。?design=id 编辑 / ?design=new 新增 / ?view=id(&version=v) 只读 / 无参列表。
// state 驱动 + pushState 同步 URL（同 dynamicForm-manager：静态导出下同 path 软导航不可靠）。
export default function ProcessDesignerPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner />
    </Suspense>
  );
}

type View =
  | { name: "list" }
  | { name: "design"; id: number | null; autoValidate?: boolean }
  | { name: "view"; id: number; version?: string };

function parseView(search: string): View {
  const p = new URLSearchParams(search);
  const v = p.get("view");
  if (v != null) {
    return { name: "view", id: Number(v), version: p.get("version") ?? undefined };
  }
  const d = p.get("design");
  if (d == null) return { name: "list" };
  return {
    name: "design",
    id: d === "new" ? null : Number(d),
    autoValidate: p.get("validate") === "1",
  };
}

function Inner() {
  const searchParams = useSearchParams();
  const { loading: accessLoading, hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.process.definition.add);
  const canSave = hasPerm(PERM.process.definition.save);
  const [view, setView] = useState<View>(() => parseView(searchParams.toString()));

  // 无新增权限直进 ?design=new 时复位地址栏到列表。
  useEffect(() => {
    if (!accessLoading && view.name === "design" && view.id == null && !canAdd) {
      window.history.replaceState(null, "", "/console/process-manager/designer");
    }
  }, [accessLoading, view, canAdd]);

  useEffect(() => {
    const onPop = () => setView(parseView(window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = useCallback((v: View) => {
    const url =
      v.name === "design"
        ? `/console/process-manager/designer?design=${v.id ?? "new"}${v.autoValidate ? "&validate=1" : ""}`
        : v.name === "view"
          ? `/console/process-manager/designer?view=${v.id}${v.version ? `&version=${encodeURIComponent(v.version)}` : ""}`
          : "/console/process-manager/designer";
    window.history.pushState(null, "", url);
    setView(v);
  }, []);

  // 新建流程保存成功后留在设计器，用 replaceState 切换 URL 为 ?design=newId。
  const replaceDesignId = useCallback((newId: number) => {
    window.history.replaceState(
      null,
      "",
      `/console/process-manager/designer?design=${encodeURIComponent(String(newId))}`,
    );
    setView({ name: "design", id: newId });
  }, []);

  if (view.name === "design") {
    if (accessLoading) return <Skeleton className="h-64 w-full" />;
    if (view.id == null && !canAdd) {
      return (
        <ProcessListPanel
          onDesign={(id, opts) => go({ name: "design", id, autoValidate: opts?.autoValidate })}
          onView={(id, version) => go({ name: "view", id, version })}
        />
      );
    }
    return (
      <ProcessDesigner
        id={view.id}
        autoValidate={view.autoValidate}
        readOnly={view.id != null && !canSave}
        onBack={() => go({ name: "list" })}
        onSaved={replaceDesignId}
      />
    );
  }
  if (view.name === "view") {
    return (
      <ProcessDesigner
        id={view.id}
        version={view.version}
        readOnly
        onBack={() => go({ name: "list" })}
      />
    );
  }
  return (
    <ProcessListPanel
      onDesign={(id, opts) => go({ name: "design", id, autoValidate: opts?.autoValidate })}
      onView={(id, version) => go({ name: "view", id, version })}
    />
  );
}

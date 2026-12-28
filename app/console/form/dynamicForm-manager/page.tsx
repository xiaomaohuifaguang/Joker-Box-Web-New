"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAccess } from "@/hooks/useAccess";
import { PERM } from "@/lib/permission-codes";
import { PERMISSION_SCOPE } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { FormListPanel } from "./_components/FormListPanel";
import { FormDesigner } from "./_components/FormDesigner";

// 动态表单管理：列表 / 设计器两视图。?design=id 编辑 / ?design=new 新增 / 无参列表。
// state 驱动 + pushState 同步 URL（同 ganDaShi ForumInner：静态导出下同 path 软导航不可靠）。
export default function DynamicFormManagerPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner />
    </Suspense>
  );
}

type View =
  | { name: "list" }
  | { name: "design"; id: string | null }
  | { name: "view"; id: string; version?: string };

function parseView(search: string): View {
  const p = new URLSearchParams(search);
  const v = p.get("view");
  if (v != null) return { name: "view", id: v, version: p.get("version") ?? undefined };
  const d = p.get("design");
  if (d == null) return { name: "list" };
  return { name: "design", id: d === "new" ? null : d };
}

function Inner() {
  const searchParams = useSearchParams();
  const { loading: accessLoading, hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.form.design.add);
  const canEdit = hasPerm(PERM.form.design.edit);
  const [view, setView] = useState<View>(() => parseView(searchParams.toString()));

  // 无新增权限直进 ?design=new 时复位地址栏到列表（不触发额外 setState，渲染期已回退列表）。
  useEffect(() => {
    if (!accessLoading && view.name === "design" && view.id == null && !canAdd) {
      window.history.replaceState(null, "", "/console/form/dynamicForm-manager");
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
        ? `/console/form/dynamicForm-manager?design=${v.id ?? "new"}`
        : v.name === "view"
          ? `/console/form/dynamicForm-manager?view=${v.id}${v.version ? `&version=${encodeURIComponent(v.version)}` : ""}`
          : "/console/form/dynamicForm-manager";
    window.history.pushState(null, "", url);
    setView(v);
  }, []);

  const replaceDesignId = useCallback(
    (newId: string) => {
      if (!newId) {
        go({ name: "list" });
        return;
      }
      window.history.replaceState(
        null,
        "",
        `/console/form/dynamicForm-manager?design=${encodeURIComponent(newId)}`,
      );
      setView({ name: "design", id: newId });
    },
    [go],
  );

  const renderList = () => (
    <FormListPanel
      onDesign={(id) => go({ name: "design", id })}
      onView={(form) =>
        form.id &&
        go({
          name: "view",
          id: form.id,
          version: form.status === "1" ? form.version : undefined,
        })
      }
    />
  );

  if (view.name === "design") {
    if (accessLoading) return <Skeleton className="h-64 w-full" />;
    if (view.id == null && !canAdd) {
      return renderList();
    }
    return (
      <FormDesigner
        id={view.id}
        readOnly={view.id != null && !canEdit}
        onBack={() => go({ name: "list" })}
        onSaved={replaceDesignId}
      />
    );
  }
  if (view.name === "view") {
    return (
      <FormDesigner
        id={view.id}
        version={view.version}
        readOnly
        onBack={() => go({ name: "list" })}
        onSaved={() => go({ name: "list" })}
      />
    );
  }
  return renderList();
}

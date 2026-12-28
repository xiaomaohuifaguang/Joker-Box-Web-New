"use client";

import { useState } from "react";
import { Plus, Shield } from "lucide-react";
import { toast } from "sonner";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { invalidateAccessCache } from "@/hooks/useAccess";
import { usePermissionTree } from "@/hooks/usePermissionTree";
import {
  batchSortPermissions,
  removePermission,
  togglePermissionStatus,
} from "@/lib/api/permission";
import { notifyApiError } from "@/lib/api";
import {
  PERMISSION_SCOPE,
  PERMISSION_SCOPES,
  type PermissionScope,
  type PermissionSortItem,
  type PermissionStatus,
  type PermissionTreeNode,
} from "@/types";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PermissionTreeTable } from "./_components/PermissionTreeTable";
import { PermissionFormDialog } from "./_components/PermissionFormDialog";

// 权限管理（替代原菜单管理）：统一管理 DIR / MENU / ROUTE / BUTTON 四类节点。
// - 拖拽排序/改挂走单事务 POST /permission/batchSort；
// - 行内启停走 POST /permission/toggleStatus（仅改自身，不级联覆写子节点）；
// - 删除含非按钮子节点拒删，仅含 BUTTON 子节点时提示并传 cascadeButtons=true；
// - 每次变更后调 invalidateAccessCache(scope) 刷新前端权限快照。
export default function PermissionManagerPage() {
  const [scope, setScope] = useState<PermissionScope>(PERMISSION_SCOPE.ADMIN);
  const { tree, loading, refresh } = usePermissionTree(scope, true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PermissionTreeNode | null>(null);
  const [defaultParentId, setDefaultParentId] = useState(0);
  const [defaultSort, setDefaultSort] = useState(1);
  const [deleting, setDeleting] = useState<PermissionTreeNode | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  function openAddTop() {
    setEditing(null);
    setDefaultParentId(0);
    setDefaultSort((tree?.length ?? 0) + 1);
    setFormOpen(true);
  }
  function openAddChild(parent: PermissionTreeNode) {
    setEditing(null);
    setDefaultParentId(parent.id);
    setDefaultSort((parent.children?.length ?? 0) + 1);
    setFormOpen(true);
  }
  function openEdit(node: PermissionTreeNode) {
    setEditing(node);
    setFormOpen(true);
  }

  async function handleReorder(items: PermissionSortItem[]) {
    await batchSortPermissions(items);
    invalidateAccessCache(scope);
    await refresh(true);
  }

  async function handleToggleStatus(
    node: PermissionTreeNode,
    nextStatus: PermissionStatus,
  ) {
    setTogglingId(node.id);
    try {
      await togglePermissionStatus(node.id, nextStatus);
      toast.success(nextStatus === "1" ? "已启用" : "已停用");
      invalidateAccessCache(scope);
      await refresh(true);
    } catch (err) {
      notifyApiError(err, "切换状态失败");
    } finally {
      setTogglingId(null);
    }
  }

  const deletingChildren = deleting?.children ?? [];
  const hasNonButtonChildren = deletingChildren.some((c) => c.type !== "BUTTON");
  const buttonChildrenCount = deletingChildren.filter(
    (c) => c.type === "BUTTON",
  ).length;
  const onlyButtonChildren = !hasNonButtonChildren && buttonChildrenCount > 0;

  async function confirmDelete() {
    if (!deleting || hasNonButtonChildren) return;
    try {
      await removePermission(deleting.id, onlyButtonChildren ? true : undefined);
      toast.success("已删除");
      setDeleting(null);
      invalidateAccessCache(scope);
      refresh();
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="权限管理"
        icon={Shield}
        defaultSubtitle={`当前共 ${tree?.length ?? 0} 个顶级节点 · 统一管理目录、菜单、路由与按钮`}
        actions={
          <>
            <ToggleGroup
              type="single"
              value={scope}
              onValueChange={(v) => {
                if (v) setScope(v as PermissionScope);
              }}
              className="rounded-lg border border-white/15 bg-white/[0.06] p-0.5"
            >
              {PERMISSION_SCOPES.map((s) => (
                <ToggleGroupItem
                  key={s.value}
                  value={s.value}
                  className="h-7 px-3 text-xs text-(--ink-muted) hover:bg-white/10 hover:text-(--ink-fg) data-[state=on]:bg-white/16 data-[state=on]:text-(--ink-fg) data-[state=on]:shadow-none"
                >
                  {s.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Button onClick={openAddTop} size="sm" className="h-8">
              <Plus className="size-3.5" />
              新增顶级节点
            </Button>
          </>
        }
      />

      <PermissionTreeTable
        key={scope}
        tree={tree}
        loading={loading}
        togglingId={togglingId}
        onEdit={openEdit}
        onAddChild={openAddChild}
        onDelete={setDeleting}
        onToggleStatus={handleToggleStatus}
        onReorder={handleReorder}
      />

      <PermissionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        scope={scope}
        tree={tree ?? []}
        editing={editing}
        defaultParentId={defaultParentId}
        defaultSort={defaultSort}
        onSuccess={refresh}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={
          hasNonButtonChildren
            ? `无法删除「${deleting?.name ?? ""}」`
            : `确认删除「${deleting?.name ?? ""}」？`
        }
        description={
          hasNonButtonChildren ? (
            <>该节点下仍包含目录、菜单或非菜单路由子节点，请先移除或移动后再删除。</>
          ) : onlyButtonChildren ? (
            <>
              该节点下挂载了 <strong>{buttonChildrenCount}</strong> 个按钮权限点，确认后将一并级联删除，此操作不可撤销。
            </>
          ) : (
            <>将删除权限节点「{deleting?.name}」，此操作不可撤销。</>
          )
        }
        confirmLabel={
          hasNonButtonChildren
            ? "知道了"
            : onlyButtonChildren
              ? "确认删除（含按钮）"
              : "删除"
        }
        destructive={!hasNonButtonChildren}
        onConfirm={() => {
          if (hasNonButtonChildren) {
            setDeleting(null);
            return;
          }
          return confirmDelete();
        }}
      />
    </div>
  );
}

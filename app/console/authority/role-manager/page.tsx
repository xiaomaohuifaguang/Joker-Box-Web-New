"use client";

import { useEffect, useState } from "react";
import { Eye, Pencil, Plus, RotateCcw, Search, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { invalidateAccessCache, useAccess } from "@/hooks/useAccess";
import { useRolePage } from "@/hooks/useRolePage";
import { deleteRole, destroyRole } from "@/lib/api/roleManage";
import { getRoleSelector } from "@/lib/api/apiPath";
import { ApiError, notifyApiError } from "@/lib/api";
import { PERM } from "@/lib/permission-codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertDialogAction } from "@/components/ui/alert-dialog";
import { PERMISSION_SCOPE, type RoleRecord, type SelectOption } from "@/types";
import { RoleFormDialog } from "./_components/RoleFormDialog";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// 角色管理：列表 + 分页 + 搜索。行操作：编辑（配置前后台权限树 + API 兜底权限）/ 删除（软删 / 强制删除，内置角色禁删）。
// 新增仅 name（可选复制源角色）；编辑走 /role/save（role + apiPathTree + permissionIds 前后台合并）。
export default function RoleManagerPage() {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.system.role.add);
  const canSave = hasPerm(PERM.system.role.save);
  const canDelete = hasPerm(PERM.system.role.delete);
  const canDestroy = hasPerm(PERM.system.role.destroy);
  const canRemoveAny = canDelete || canDestroy;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RoleRecord | null>(null);
  const [deleting, setDeleting] = useState<RoleRecord | null>(null);

  // 复制权限用的全量角色列表（页面级拉取一次，增删后刷新）。
  const [allRoles, setAllRoles] = useState<SelectOption[]>([]);

  // 搜索防抖
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { page, loading } = useRolePage({
    search,
    current,
    size,
    refreshKey,
  });

  // 拉取全量角色（复制权限选择器用，走 /role/selector 避免分页 size 上限）。
  useEffect(() => {
    if (!canAdd) return;
    getRoleSelector()
      .then(setAllRoles)
      .catch(() => setAllRoles([]));
  }, [canAdd, refreshKey]);

  const records = page?.records ?? [];
  const total = page?.total ?? 0;

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(role: RoleRecord) {
    setEditing(role);
    setFormOpen(true);
  }
  function handleMutated() {
    setRefreshKey((k) => k + 1);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteRole(deleting.id);
      toast.success("已删除");
      setDeleting(null);
      invalidateAccessCache();
      handleMutated();
    } catch (err) {
      if (err instanceof ApiError && err.handled) return;
      toast.error(
        err instanceof ApiError
          ? `${err.message}（可改用强制删除）`
          : "删除失败，角色可能仍有绑定",
      );
    }
  }
  async function confirmDestroy() {
    if (!deleting) return;
    try {
      await destroyRole(deleting.id);
      toast.success("已强制删除");
      setDeleting(null);
      invalidateAccessCache();
      handleMutated();
    } catch (err) {
      notifyApiError(err, "强制删除失败");
    }
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="角色管理"
        icon={ShieldCheck}
        defaultSubtitle={`共 ${total.toLocaleString()} 个角色 · 支持复制权限与批量授权`}
        actions={
          canAdd ? (
            <Button onClick={openAdd} size="sm" className="h-8">
              <Plus className="size-3.5" />
              新增角色
            </Button>
          ) : undefined
        }
      />

      <ConsoleTableCard
        toolbar={
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="搜索角色名称"
                className="h-8 w-56 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchInput("");
                setSearch("");
                setCurrent(1);
              }}
              className="h-8 text-xs text-muted-foreground"
            >
              <RotateCcw className="size-3.5" />
              重置
            </Button>
          </>
        }
        footer={
          <DataPagination
            current={current}
            size={size}
            total={total}
            onCurrentChange={setCurrent}
            onSizeChange={(s) => {
              setSize(s);
              setCurrent(1);
            }}
          />
        }
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>角色</TableHead>
              <TableHead>后台管理</TableHead>
              <TableHead>更新时间</TableHead>
              <TableHead className="w-24 text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 4 }).map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow
                colSpan={4}
                title="暂无角色"
                description={canAdd ? "调整搜索条件，或点右上角新增。" : "调整搜索条件后再试。"}
              />
            ) : (
              records.map((role) => (
                <TableRow key={role.id} className="group">
                  <TableCell className="text-sm font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{role.name}</span>
                      {role.builtIn && (
                        <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                          内置
                        </Badge>
                      )}
                    </span>
                  </TableCell>
                  <TableCell>
                    {role.admin === "1" ? (
                      <Badge variant="info">后台管理</Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {role.updateTime}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEdit(role)}
                        aria-label={canSave ? "编辑" : "查看"}
                        title={canSave ? "编辑" : "查看"}
                      >
                        {canSave ? (
                          <Pencil className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                      {canRemoveAny && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          disabled={role.builtIn}
                          title={role.builtIn ? "系统内置角色禁止删除" : "删除"}
                          onClick={() => {
                            if (!role.builtIn) setDeleting(role);
                          }}
                          aria-label={role.builtIn ? "系统内置角色禁止删除" : "删除"}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </ConsoleTableCard>

      <RoleFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        roles={allRoles}
        readOnly={!!editing && !canSave}
        onSuccess={handleMutated}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`确认删除角色「${deleting?.name ?? ""}」？`}
        description={
          canDelete && canDestroy
            ? "普通删除：若角色已绑定用户 / 权限 / API 会失败。强制删除：级联删除所有绑定，不可撤销。"
            : canDelete
              ? "普通删除：若角色已绑定用户 / 权限 / API 将被拒绝。"
              : "强制删除：将级联删除所有关联绑定，不可撤销。"
        }
        confirmLabel={!canDelete && canDestroy ? "强制删除" : "删除"}
        destructive={!canDelete && canDestroy}
        onConfirm={!canDelete && canDestroy ? confirmDestroy : confirmDelete}
        extraAction={
          canDelete && canDestroy ? (
            <AlertDialogAction
              size="sm"
              variant="destructive"
              onClick={(e) => {
                e.preventDefault();
                void confirmDestroy();
              }}
            >
              强制删除
            </AlertDialogAction>
          ) : undefined
        }
      />
    </div>
  );
}

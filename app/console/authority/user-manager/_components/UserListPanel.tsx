"use client";

import { Fragment, useEffect, useState } from "react";
import { ChevronRight, Eye, KeyRound, Pencil, RotateCcw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { TableEmptyRow } from "@/components/TableEmptyRow";
import { useAccess } from "@/hooks/useAccess";
import { useUserPage } from "@/hooks/useUserPage";
import { deleteUser, resetPassword } from "@/lib/api/user";
import { notifyApiError } from "@/lib/api";
import { PERM } from "@/lib/permission-codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { PERMISSION_SCOPE, type OrgTree, type SelectOption, type UserRecord } from "@/types";
import { UserEditDialog } from "./UserEditDialog";
import { DataPagination } from "@/components/DataPagination";

// 查找从根到 id 的路径（含两端），用于面包屑回显。
function findPath(nodes: OrgTree[], id: number): OrgTree[] {
  for (const n of nodes) {
    if (n.id === id) return [n];
    if (n.children?.length) {
      const sub = findPath(n.children, id);
      if (sub.length) return [n, ...sub];
    }
  }
  return [];
}

// 右：用户列表。orgId 由树选中决定（-1 = 全部用户）。顶栏面包屑 + 搜索 + 角色筛选 + 重置；
// 表格 + 分页；行操作：编辑（绑定角色/机构）/ 重置密码 / 删除。
// 列表面板由父级 key={selectedId} 控制：切换机构重挂载，重置分页/搜索（与 org-manager 一致）。
export function UserListPanel({
  orgId,
  refreshKey,
  tree,
  roles,
  onSelectOrg,
  onMutated,
}: {
  orgId: number;
  refreshKey: number;
  tree: OrgTree[];
  roles: SelectOption[];
  onSelectOrg: (id: number) => void;
  onMutated: () => void;
}) {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAssign = hasPerm(PERM.system.user.assign);
  const canReset = hasPerm(PERM.system.user.reset);
  const canDelete = hasPerm(PERM.system.user.delete);

  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleId, setRoleId] = useState("");
  const [editItem, setEditItem] = useState<UserRecord | null>(null);
  const [resetting, setResetting] = useState<UserRecord | null>(null);
  const [deleting, setDeleting] = useState<UserRecord | null>(null);

  // 搜索防抖：输入停 300ms 后触发查询并回到第 1 页。
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { page, loading } = useUserPage({
    search,
    roleId,
    orgId: orgId === -1 ? "" : String(orgId),
    current,
    size,
    refreshKey,
  });

  const records = page?.records ?? [];
  const total = page?.total ?? 0;
  const path = findPath(tree, orgId);

  function reset() {
    setSearchInput("");
    setSearch("");
    setRoleId("");
    setCurrent(1);
  }

  async function confirmReset() {
    if (!resetting) return;
    try {
      await resetPassword(String(resetting.id));
      toast.success("已重置密码");
      setResetting(null);
    } catch (err) {
      notifyApiError(err, "重置失败");
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteUser(String(deleting.id));
      toast.success("已删除");
      setDeleting(null);
      onMutated();
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* 顶栏：面包屑 + 计数 + 搜索 + 角色 + 重置 */}
      <div className="flex shrink-0 flex-wrap items-center gap-2.5 border-b border-border/60 px-4 py-3">
        <nav className="flex min-w-0 flex-1 items-center gap-1 text-xs">
          {path.length === 0 ? (
            <span className="text-muted-foreground">-</span>
          ) : (
            path.map((node, i) => (
              <Fragment key={node.id}>
                {i > 0 && (
                  <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                )}
                <button
                  type="button"
                  onClick={() => onSelectOrg(node.id)}
                  className={cn(
                    "truncate transition-colors hover:text-foreground",
                    i === path.length - 1
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {node.name}
                </button>
              </Fragment>
            ))
          )}
        </nav>
        <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
          {total} 条
        </span>
        <div className="relative shrink-0">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="搜索用户名/昵称"
            className="h-8 w-48 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
          />
        </div>
        <Select
          value={roleId}
          onValueChange={(v) => {
            setRoleId(v === "__all" ? "" : v);
            setCurrent(1);
          }}
        >
          <SelectTrigger className="h-8 w-36 shrink-0 bg-background/60 text-xs">
            <SelectValue placeholder="全部角色" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="__all" className="text-xs">全部角色</SelectItem>
            {roles.map((r) => (
              <SelectItem key={r.key} value={r.key} className="text-xs">
                {r.value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="sm"
          onClick={reset}
          className="h-8 shrink-0 text-xs text-muted-foreground"
        >
          <RotateCcw className="size-3.5" />
          重置
        </Button>
      </div>

      {/* 表格 */}
      <div className="min-h-0 flex-1 overflow-auto [&_thead]:bg-background/40 [&_thead_tr]:border-border/60 [&_thead_th]:h-9 [&_thead_th]:text-[11px] [&_thead_th]:font-medium [&_tbody_tr]:border-border/50 [&_tbody_tr:hover]:bg-brand/[0.04]">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>
                用户名
              </TableHead>
              <TableHead>
                昵称
              </TableHead>
              <TableHead className="hidden 2xl:table-cell">
                性别
              </TableHead>
              <TableHead>
                邮箱
              </TableHead>
              <TableHead>
                手机号
              </TableHead>
              <TableHead>
                创建时间
              </TableHead>
              <TableHead className="sticky right-0 w-32 bg-surface text-right shadow-[-1px_0_0_var(--border)]">
                操作
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j} className={j === 2 ? "hidden 2xl:table-cell" : undefined}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow
                colSpan={7}
                title="暂无用户"
                description="尝试调整搜索或筛选条件。"
              />
            ) : (
              records.map((user) => (
                <TableRow key={user.id} className="group">
                  <TableCell className="font-medium">
                    {user.username || "-"}
                  </TableCell>
                  <TableCell>{user.nickname || "-"}</TableCell>
                  <TableCell className="hidden text-muted-foreground 2xl:table-cell">
                    {user.userExtend?.sex || "-"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {user.userExtend?.mail || "-"}
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {user.userExtend?.phone || "-"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {user.createTime}
                  </TableCell>
                  <TableCell className="sticky right-0 bg-surface text-right shadow-[-1px_0_0_var(--border)]">
                    <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setEditItem(user)}
                        aria-label={canAssign ? "编辑" : "查看详情"}
                        title={canAssign ? "编辑" : "查看详情"}
                      >
                        {canAssign ? (
                          <Pencil className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                      {canReset && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setResetting(user)}
                          aria-label="重置密码"
                          title="重置密码"
                        >
                          <KeyRound className="h-4 w-4" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleting(user)}
                          aria-label="删除"
                          title="删除"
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
      </div>

      {/* 分页：共 X 条 + 页码(带省略) + 上下页 + 页大小 */}
      <DataPagination
        current={current}
        size={size}
        total={total}
        onCurrentChange={setCurrent}
        onSizeChange={(s) => {
          setSize(s);
          setCurrent(1);
        }}
        className="shrink-0 border-t border-border/60 bg-background/30 px-4 py-2.5"
      />

      <UserEditDialog
        open={!!editItem}
        onOpenChange={(o) => !o && setEditItem(null)}
        userId={editItem ? String(editItem.id) : null}
        tree={tree}
        roleOptions={roles}
        readOnly={!canAssign}
      />

      <ObsidianConfirmDialog
        open={!!resetting}
        onOpenChange={(o) => !o && setResetting(null)}
        icon={KeyRound}
        destructive={false}
        title="确认重置密码？"
        subtitle="凭证将被还原为默认密码"
        description={
          <>将重置用户「{resetting?.nickname || resetting?.username}」的密码为默认值，此操作不可撤销。</>
        }
        confirmLabel="确认重置"
        onConfirm={confirmReset}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="确认删除用户？"
        description={
          <>将删除用户「{deleting?.nickname || deleting?.username}」，此操作不可撤销。</>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}

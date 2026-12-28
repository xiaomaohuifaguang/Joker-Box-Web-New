"use client";

import { Fragment, useEffect, useState } from "react";
import { ChevronRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAccess } from "@/hooks/useAccess";
import { useOrgPage } from "@/hooks/useOrgPage";
import { removeOrg } from "@/lib/api/org";
import { notifyApiError } from "@/lib/api";
import { PERM } from "@/lib/permission-codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { TableEmptyRow } from "@/components/TableEmptyRow";
import { cn } from "@/lib/utils";
import { PERMISSION_SCOPE, type Org, type OrgTree } from "@/types";
import { OrgFormDialog } from "./OrgFormDialog";
import { DataPagination } from "@/components/DataPagination";

// 查找从根到 id 的路径（含两端）。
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

// 右：机构列表。parentId 由树选中决定；顶栏面包屑回显选中机构路径，可点跳转。
export function OrgListPanel({
  parentId,
  refreshKey,
  tree,
  onSelect,
  onMutated,
}: {
  parentId: number;
  refreshKey: number;
  tree: OrgTree[];
  onSelect: (id: number) => void;
  onMutated: () => void;
}) {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.system.org.add);
  const canEdit = hasPerm(PERM.system.org.edit);
  const canDelete = hasPerm(PERM.system.org.delete);
  const showActions = canEdit || canDelete;
  const colSpan = showActions ? 5 : 4;

  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Org | null>(null);
  const [deleting, setDeleting] = useState<Org | null>(null);

  // 搜索防抖：输入停 300ms 后触发查询并回到第 1 页。
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { page, loading } = useOrgPage({
    parentId,
    current,
    size,
    search,
    refreshKey,
  });

  const records = page?.records ?? [];
  const total = page?.total ?? 0;
  const path = findPath(tree, parentId);

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(row: Org) {
    setEditing(row);
    setFormOpen(true);
  }
  async function confirmDelete() {
    if (!deleting) return;
    try {
      await removeOrg(deleting.id);
      toast.success("已删除");
      setDeleting(null);
      onMutated();
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* 顶栏：面包屑 + 计数 + 搜索 + 新增 */}
      <div className="flex shrink-0 flex-wrap items-center gap-2.5 border-b border-border/60 px-4 py-3">
        <nav className="flex min-w-0 flex-1 items-center gap-1 text-xs">
          {path.length === 0 ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            path.map((node, i) => (
              <Fragment key={node.id}>
                {i > 0 && (
                  <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                )}
                <button
                  type="button"
                  onClick={() => onSelect(node.id)}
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
            placeholder="搜索机构名称"
            className="h-8 w-52 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
          />
        </div>
        {canAdd && (
          <Button onClick={openAdd} size="sm" className="h-8 shrink-0">
            <Plus className="size-3.5" />
            新增
          </Button>
        )}
      </div>

      {/* 表格 */}
      <div className="min-h-0 flex-1 overflow-auto [&_thead]:bg-background/40 [&_thead_tr]:border-border/60 [&_thead_th]:h-9 [&_thead_th]:text-[11px] [&_thead_th]:font-medium [&_tbody_tr]:border-border/50 [&_tbody_tr:hover]:bg-brand/[0.04]">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>
                机构名称
              </TableHead>
              <TableHead>
                父级机构
              </TableHead>
              <TableHead>
                创建时间
              </TableHead>
              <TableHead>
                更新时间
              </TableHead>
              {showActions && (
                <TableHead className="w-24 text-right">
                  操作
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: colSpan }).map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow
                colSpan={colSpan}
                title="暂无子机构"
                description={canAdd ? "在这里新建一个机构。" : "当前节点下暂无子机构。"}
                action={
                  canAdd ? (
                    <Button size="sm" variant="outline" onClick={openAdd}>
                      <Plus className="size-3.5" />
                      新增机构
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              records.map((org) => (
                <TableRow key={org.id} className="group">
                  <TableCell className="font-medium">{org.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {org.parentName || "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {org.createTime}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {org.updateTime}
                  </TableCell>
                  {showActions && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEdit(org)}
                            aria-label="编辑"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleting(org)}
                            aria-label="删除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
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

      <OrgFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        tree={tree}
        editing={editing}
        defaultParentId={parentId}
        onSuccess={onMutated}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="确认删除机构？"
        description={
          <>将删除机构「{deleting?.name}」，此操作不可撤销。若其下有子机构，后端可能拒绝。</>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}

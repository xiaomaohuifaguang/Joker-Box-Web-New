"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookText, Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import {
  ConsolePageHeader,
  CREST_OUTLINE_BTN_CLASS,
} from "@/components/console/ConsolePageHeader";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { cn } from "@/lib/utils";
import {
  deleteCodeItem,
  getCodeTableDetail,
  updateCodeItem,
} from "@/lib/api/codeTable";
import { buildCodeItemTree } from "@/lib/codeTableTree";
import { notifyApiError } from "@/lib/api";
import { PERM } from "@/lib/permission-codes";
import { useAccess } from "@/hooks/useAccess";
import { useCodeItems } from "@/hooks/useCodeItems";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PERMISSION_SCOPE, type CodeItem, type CodeTable } from "@/types";
import { CodeItemTreeTable } from "./CodeItemTreeTable";
import { CodeItemFormDialog } from "./CodeItemFormDialog";
import { CodeTableFormDialog } from "./CodeTableFormDialog";

// 码表项视图：头部（码表详情 + 编辑码表 + 返回）+ 项表（树形/扁平 + 拖拽）+ 项 CRUD。
export function CodeItemsView({
  tableId,
  onBack,
}: {
  tableId: string;
  onBack: () => void;
}) {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.codetable.table.add);
  const canEdit = hasPerm(PERM.codetable.table.edit);
  const canDelete = hasPerm(PERM.codetable.table.delete);

  const [table, setTable] = useState<CodeTable | null>(null);
  const [tableLoading, setTableLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [labelInput, setLabelInput] = useState("");
  const [label, setLabel] = useState("");
  const [status, setStatus] = useState("");

  const [itemFormOpen, setItemFormOpen] = useState(false);
  const [editing, setEditing] = useState<CodeItem | null>(null);
  const [defaultParentId, setDefaultParentId] = useState("");
  const [deleting, setDeleting] = useState<CodeItem | null>(null);
  const [tableFormOpen, setTableFormOpen] = useState(false);

  // tableId/refreshKey 变化时回到加载态（render 期内条件 setState；effect 内只在异步回调 setState）。
  const detailKey = `${tableId}|${refreshKey}`;
  const [prevDetailKey, setPrevDetailKey] = useState(detailKey);
  if (prevDetailKey !== detailKey) {
    setPrevDetailKey(detailKey);
    setTableLoading(true);
  }

  // 拉码表详情（头部 + isTree 标志）
  useEffect(() => {
    let cancelled = false;
    getCodeTableDetail(tableId)
      .then((t) => {
        if (!cancelled) setTable(t);
      })
      .catch(() => {
        if (!cancelled) setTable(null);
      })
      .finally(() => {
        if (!cancelled) setTableLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tableId, refreshKey]);

  // 项标签搜索防抖
  useEffect(() => {
    const t = setTimeout(() => setLabel(labelInput), 300);
    return () => clearTimeout(t);
  }, [labelInput]);

  const { items, loading, refresh: refreshItems } = useCodeItems({
    tableId,
    label,
    status,
    refreshKey,
  });
  const tree = useMemo(() => buildCodeItemTree(items ?? []), [items]);
  const isTree = table?.tree === "1";
  // 包含防抖窗口中的 labelInput，避免搜索中途误允许拖拽写坏排序/parentId。
  const isFiltered = Boolean(label.trim() || status || labelInput.trim());

  function handleTableMutated() {
    setRefreshKey((k) => k + 1);
  }

  function handleItemMutated() {
    void refreshItems(true);
  }

  // 拖拽落定：逐个更新被移动项，完成后静默刷新（不闪骨架屏，不重拉码表头）。
  async function handleReorder(changed: CodeItem[]) {
    await Promise.all(changed.map(updateCodeItem));
    await refreshItems(true);
  }

  function openAddItem() {
    setEditing(null);
    setDefaultParentId("");
    setItemFormOpen(true);
  }
  function openEditItem(item: CodeItem) {
    setEditing(item);
    setDefaultParentId("");
    setItemFormOpen(true);
  }
  function openAddChild(parent: CodeItem) {
    setEditing(null);
    setDefaultParentId(parent.id);
    setItemFormOpen(true);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteCodeItem(deleting.id);
      toast.success("已删除");
      setDeleting(null);
      handleItemMutated();
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  return (
    <div className="flex h-full flex-col gap-4">
      {/* 曜石冠顶：显式锁定 title，防止被「码表管理」菜单名覆盖 */}
      <ConsolePageHeader
        icon={BookText}
        title={table?.name ?? (tableLoading ? "加载中…" : "码表不存在")}
        subtitle={
          table
            ? `${table.code} · ${table.tree === "1" ? "树形" : "扁平"} · ${table.status === "1" ? "启用" : "停用"}`
            : undefined
        }
        leading={
          <Button
            variant="outline"
            size="icon"
            onClick={onBack}
            aria-label="返回码表列表"
            className={cn("size-8", CREST_OUTLINE_BTN_CLASS)}
          >
            <ArrowLeft className="size-4" />
          </Button>
        }
        actions={
          canEdit || canAdd ? (
            <>
              {table && canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTableFormOpen(true)}
                  className={cn("h-8", CREST_OUTLINE_BTN_CLASS)}
                >
                  <Pencil className="size-3.5" />
                  编辑码表
                </Button>
              )}
              {canAdd && (
                <Button onClick={openAddItem} size="sm" className="h-8">
                  <Plus className="size-3.5" />
                  新增码表项
                </Button>
              )}
            </>
          ) : undefined
        }
      />

      {/* 项筛选条 */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/75 bg-surface px-4 py-3 shadow-xs">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="搜索标签"
            className="h-8 w-52 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
          />
        </div>
        <Select
          value={status || "__all"}
          onValueChange={(v) => setStatus(v === "__all" ? "" : v)}
        >
          <SelectTrigger className="h-8 w-32 bg-background/60 text-xs">
            <SelectValue placeholder="状态" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="__all" className="text-xs">全部状态</SelectItem>
            <SelectItem value="1" className="text-xs">启用</SelectItem>
            <SelectItem value="0" className="text-xs">停用</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* 项表 */}
      <CodeItemTreeTable
        key={tableId}
        tree={tree}
        loading={loading}
        isTree={!!isTree}
        dragDisabled={isFiltered}
        canAdd={canAdd}
        canEdit={canEdit}
        canDelete={canDelete}
        onEdit={openEditItem}
        onAddChild={openAddChild}
        onDelete={setDeleting}
        onReorder={handleReorder}
      />

      <CodeItemFormDialog
        open={itemFormOpen}
        onOpenChange={setItemFormOpen}
        tableId={tableId}
        isTree={!!isTree}
        editing={editing}
        defaultParentId={defaultParentId}
        nodes={tree}
        onSuccess={handleItemMutated}
      />

      <CodeTableFormDialog
        open={tableFormOpen}
        onOpenChange={setTableFormOpen}
        editing={table}
        onSuccess={handleTableMutated}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`确认删除码表项「${deleting?.label ?? ""}」？`}
        description="若有子项会一并影响，此操作不可撤销。"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

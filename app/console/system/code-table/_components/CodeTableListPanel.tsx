"use client";

import { useEffect, useState } from "react";
import { BookText, ChevronRight, List, ListTree, Plus, RotateCcw, Search, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { useAccess } from "@/hooks/useAccess";
import { useCodeTablePage } from "@/hooks/useCodeTablePage";
import { deleteCodeTable } from "@/lib/api/codeTable";
import { notifyApiError } from "@/lib/api";
import { PERM } from "@/lib/permission-codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PERMISSION_SCOPE, type CodeTable } from "@/types";
import { CodeTableFormDialog } from "./CodeTableFormDialog";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// 码表列表：分页 + 筛选（search/code/name/tree/status）+ 新增/编辑/删除 + 详情（跳项视图）。
export function CodeTableListPanel({
  onDetail,
}: {
  onDetail: (table: CodeTable) => void;
}) {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.codetable.table.add);
  const canEdit = hasPerm(PERM.codetable.table.edit);
  const canDelete = hasPerm(PERM.codetable.table.delete);

  const [searchInput, setSearchInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [search, setSearch] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [tree, setTree] = useState("");
  const [status, setStatus] = useState("");
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CodeTable | null>(null);
  const [deleting, setDeleting] = useState<CodeTable | null>(null);

  // 文本筛选防抖（search/code/name 一起），回到第 1 页。tree/status 即时。
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCode(codeInput);
      setName(nameInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, codeInput, nameInput]);

  const { page, loading } = useCodeTablePage({
    search,
    code,
    name,
    tree,
    status,
    current,
    size,
    refreshKey,
  });

  const records = page?.records ?? [];
  const total = page?.total ?? 0;

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(table: CodeTable) {
    setEditing(table);
    setFormOpen(true);
  }
  function handleMutated() {
    setRefreshKey((k) => k + 1);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteCodeTable(deleting.id);
      toast.success("已删除");
      setDeleting(null);
      handleMutated();
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  function reset() {
    setSearchInput("");
    setCodeInput("");
    setNameInput("");
    setSearch("");
    setCode("");
    setName("");
    setTree("");
    setStatus("");
    setCurrent(1);
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="码表管理"
        icon={BookText}
        defaultSubtitle={`共 ${total.toLocaleString()} 套字典 · 支持扁平与树形结构`}
        actions={
          canAdd ? (
            <Button onClick={openAdd} size="sm" className="h-8">
              <Plus className="size-3.5" />
              新增码表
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
                placeholder="搜索"
                className="h-8 w-44 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
              />
            </div>
            <Input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="编码"
              className="h-8 w-32 bg-background/60 font-mono text-xs focus-visible:bg-surface"
            />
            <Input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="名称"
              className="h-8 w-32 bg-background/60 text-xs focus-visible:bg-surface"
            />
            <Select
              value={tree || "__all"}
              onValueChange={(v) => {
                setTree(v === "__all" ? "" : v);
                setCurrent(1);
              }}
            >
              <SelectTrigger className="h-8 w-28 bg-background/60 text-xs">
                <SelectValue placeholder="类型" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="__all" className="text-xs">全部类型</SelectItem>
                <SelectItem value="0" className="text-xs">扁平</SelectItem>
                <SelectItem value="1" className="text-xs">树形</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={status || "__all"}
              onValueChange={(v) => {
                setStatus(v === "__all" ? "" : v);
                setCurrent(1);
              }}
            >
              <SelectTrigger className="h-8 w-28 bg-background/60 text-xs">
                <SelectValue placeholder="状态" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="__all" className="text-xs">全部状态</SelectItem>
                <SelectItem value="1" className="text-xs">启用</SelectItem>
                <SelectItem value="0" className="text-xs">停用</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="ghost" size="sm" onClick={reset} className="h-8 text-xs text-muted-foreground">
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
        <TooltipProvider delayDuration={250}>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>编码</TableHead>
              <TableHead>名称</TableHead>
              <TableHead>类型</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>备注</TableHead>
              <TableHead className="w-48 text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow
                colSpan={6}
                title="暂无码表"
                description={canAdd ? "调整搜索条件，或点右上角新增。" : "调整搜索条件后再试。"}
              />
            ) : (
              records.map((table) => (
                <TableRow key={table.id} className="group">
                  <TableCell className="font-mono text-xs">{table.code}</TableCell>
                  <TableCell className="text-sm font-medium">
                    <button
                      type="button"
                      onClick={() => onDetail(table)}
                      className="group/name inline-flex max-w-full items-center gap-1 text-left transition-colors hover:text-brand"
                    >
                      <span className="truncate">{table.name}</span>
                      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover/name:translate-x-0.5 group-hover/name:text-brand" />
                    </button>
                  </TableCell>
                  <TableCell>
                    <Badge variant={table.tree === "1" ? "default" : "outline"}>
                      {table.tree === "1" ? "树形" : "扁平"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={table.status === "1" ? "success" : "outline"}
                    >
                      {table.status === "1" ? "启用" : "停用"}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-48 truncate text-xs text-muted-foreground">
                    {table.remark || "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 shrink-0 gap-1 border-brand/30 bg-brand/5 px-2.5 text-xs font-medium text-brand hover:border-brand/50 hover:bg-brand/12 hover:text-brand"
                        onClick={() => onDetail(table)}
                      >
                        {table.tree === "1" ? (
                          <ListTree className="size-3.5" />
                        ) : (
                          <List className="size-3.5" />
                        )}
                        配置项
                      </Button>
                      {(canEdit || canDelete) && (
                        <div className="flex items-center gap-0.5 opacity-65 transition-opacity group-hover:opacity-100">
                          {canEdit && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => openEdit(table)}
                                  aria-label="基础配置"
                                >
                                  <Settings2 className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="top">基础配置</TooltipContent>
                            </Tooltip>
                          )}
                          {canDelete && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  onClick={() => setDeleting(table)}
                                  aria-label="删除码表"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="top">删除码表</TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        </TooltipProvider>
      </ConsoleTableCard>

      <CodeTableFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSuccess={handleMutated}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`确认删除码表「${deleting?.name ?? ""}」？`}
        description="删除码表会一并清除其码表项，此操作不可撤销。"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

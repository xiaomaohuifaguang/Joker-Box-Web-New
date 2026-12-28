"use client";

import { useEffect, useState } from "react";
import { MessageSquareText, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { useAccess } from "@/hooks/useAccess";
import { useAiSystemPromptPage } from "@/hooks/useAiSystemPromptPage";
import { deleteSystemPrompt } from "@/lib/api/aiSystemPrompt";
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
import { PERMISSION_SCOPE, type AiSystemPrompt } from "@/types";
import { AiSystemPromptFormDialog } from "./_components/AiSystemPromptFormDialog";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// 系统提示词管理：扁平列表 + 分页 + 搜索。CRUD：新增/编辑（AiSystemPromptFormDialog，
// 编辑走 info 回填含 prompt）、删除（AlertDialog 二次确认，query 传参 id）。无分组/树。
export default function SystemPromptManagerPage() {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.ai.systemprompt.add);
  const canEdit = hasPerm(PERM.ai.systemprompt.edit);
  const canDelete = hasPerm(PERM.ai.systemprompt.delete);
  const showActions = canEdit || canDelete;
  const colSpan = showActions ? 4 : 3;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AiSystemPrompt | null>(null);
  const [deleting, setDeleting] = useState<AiSystemPrompt | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { page, loading } = useAiSystemPromptPage({
    search,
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
  function openEdit(record: AiSystemPrompt) {
    setEditing(record);
    setFormOpen(true);
  }
  function handleMutated() {
    setRefreshKey((k) => k + 1);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteSystemPrompt(deleting.id);
      toast.success("已删除");
      setDeleting(null);
      handleMutated();
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  function reset() {
    setSearchInput("");
    setSearch("");
    setCurrent(1);
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="系统提示词"
        icon={MessageSquareText}
        defaultSubtitle={`共 ${total.toLocaleString()} 条 AI 系统提示词模板`}
        actions={
          canAdd ? (
            <Button onClick={openAdd} size="sm" className="h-8">
              <Plus className="size-3.5" />
              新增提示词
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
                placeholder="搜索描述"
                className="h-8 w-56 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={reset}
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
              <TableHead>
                描述
              </TableHead>
              <TableHead className="hidden md:table-cell">
                创建时间
              </TableHead>
              <TableHead className="hidden md:table-cell">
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
                    <TableCell
                      key={j}
                      className={
                        j === 1 || j === 2 ? "hidden md:table-cell" : ""
                      }
                    >
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow
                colSpan={colSpan}
                title="暂无提示词"
                description={canAdd ? "调整搜索条件，或点右上角新增。" : "调整搜索条件后再试。"}
              />
            ) : (
              records.map((record) => (
                <TableRow key={record.id} className="group">
                  <TableCell className="max-w-96 truncate text-sm font-medium">
                    {record.description}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {record.createTime ?? "-"}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {record.updateTime ?? "-"}
                  </TableCell>
                  {showActions && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEdit(record)}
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
                            onClick={() => setDeleting(record)}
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
      </ConsoleTableCard>

      <AiSystemPromptFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSuccess={handleMutated}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`确认删除「${deleting?.description ?? ""}」？`}
        description="删除后该提示词模板将无法恢复。"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

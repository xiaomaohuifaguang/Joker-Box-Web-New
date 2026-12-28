"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Eye, Megaphone, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { useAccess } from "@/hooks/useAccess";
import { useSystemPromptPage } from "@/hooks/useSystemPromptPage";
import { removeSysPrompt } from "@/lib/api/systemPrompt";
import { notifyApiError } from "@/lib/api";
import { PERM } from "@/lib/permission-codes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PERMISSION_SCOPE, type SystemPrompt } from "@/types";
import { SystemPromptFormDialog } from "./_components/SystemPromptFormDialog";
import { SystemPromptDetailDialog } from "./_components/SystemPromptDetailDialog";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// 是否生效中：deadTime（yyyy-MM-dd HH:mm:ss）与当前时间比较现算，不落库。
// 同格式字符串可直接字典序比较。
function isActive(deadTime: string | undefined, now: string): boolean {
  return !!deadTime && deadTime >= now;
}

// 系统提示（全局公告）管理：扁平列表 + 分页 + 搜索（匹配 prompt）+ 仅看生效中筛选。
// 支持新增/编辑/查看详情/删除（AlertDialog 二次确认）。
export default function SystemPromptPage() {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.systemprompt.notice.add);
  const canEdit = hasPerm(PERM.systemprompt.notice.edit);
  const canDelete = hasPerm(PERM.systemprompt.notice.delete);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SystemPrompt | null>(null);
  const [detail, setDetail] = useState<SystemPrompt | null>(null);
  const [deleting, setDeleting] = useState<SystemPrompt | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { page, loading } = useSystemPromptPage({
    search,
    activeOnly,
    current,
    size,
    refreshKey,
  });

  const records = page?.records ?? [];
  const total = page?.total ?? 0;
  const now = format(new Date(), "yyyy-MM-dd HH:mm:ss");

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(record: SystemPrompt) {
    setEditing(record);
    setFormOpen(true);
  }

  function handleMutated() {
    setRefreshKey((k) => k + 1);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await removeSysPrompt(deleting.id);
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
    setActiveOnly(false);
    setCurrent(1);
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="系统提示"
        icon={Megaphone}
        defaultSubtitle={`共 ${total.toLocaleString()} 条公告 · 到期自动下线`}
        actions={
          canAdd ? (
            <Button onClick={openAdd} size="sm" className="h-8">
              <Plus className="size-3.5" />
              新增系统提示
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
                placeholder="搜索提示消息"
                className="h-8 w-56 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
              />
            </div>
            <div className="flex items-center gap-2 px-1">
              <Switch
                id="sys-prompt-active-only"
                checked={activeOnly}
                onCheckedChange={(checked) => {
                  setActiveOnly(checked === true);
                  setCurrent(1);
                }}
              />
              <Label
                htmlFor="sys-prompt-active-only"
                className="cursor-pointer text-xs font-normal text-muted-foreground"
              >
                仅看生效中
              </Label>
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
                提示消息
              </TableHead>
              <TableHead>
                状态
              </TableHead>
              <TableHead className="hidden md:table-cell">
                创建人
              </TableHead>
              <TableHead className="hidden md:table-cell">
                创建时间
              </TableHead>
              <TableHead className="hidden md:table-cell">
                截止时间
              </TableHead>
              <TableHead className="w-32 text-right">
                操作
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell
                      key={j}
                      className={
                        j >= 2 && j <= 4 ? "hidden md:table-cell" : ""
                      }
                    >
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow
                colSpan={6}
                title="暂无系统提示"
                description={canAdd ? "调整搜索条件，或点右上角新增。" : "调整搜索条件后再试。"}
              />
            ) : (
              records.map((record) => (
                <TableRow key={record.id} className="group">
                  <TableCell
                    className="max-w-96 truncate text-sm font-medium"
                    title={record.prompt}
                  >
                    {record.prompt}
                  </TableCell>
                  <TableCell>
                    {isActive(record.deadTime, now) ? (
                      <Badge variant="success">生效中</Badge>
                    ) : (
                      <Badge variant="outline">已过期</Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {record.createByName ?? "-"}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {record.createTime ?? "-"}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {record.deadTime ?? "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setDetail(record)}
                        aria-label="查看"
                        title="查看"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openEdit(record)}
                          aria-label="编辑"
                          title="编辑"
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
      </ConsoleTableCard>

      <SystemPromptFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSuccess={handleMutated}
      />

      <SystemPromptDetailDialog
        detail={detail}
        onClose={() => setDetail(null)}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="确认删除这条系统提示？"
        description={
          <>
            「
            {deleting && deleting.prompt.length > 30
              ? `${deleting.prompt.slice(0, 30)}…`
              : deleting?.prompt}
            」删除后不可恢复。
          </>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}

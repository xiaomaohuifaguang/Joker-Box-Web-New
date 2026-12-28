"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Globe, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { useAccess } from "@/hooks/useAccess";
import { useWebsitePage } from "@/hooks/useWebsitePage";
import { deleteWebsite } from "@/lib/api/websiteManage";
import { getWebsiteGroups } from "@/lib/api/website";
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
import { PERMISSION_SCOPE, type WebsiteGroup, type WebsiteRecord } from "@/types";
import { WebsiteFormDialog } from "./_components/WebsiteFormDialog";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// 地址归一化为可点击 href（无协议补 https://）。
function toHref(url: string): string {
  return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

// 网站收藏管理：扁平列表 + 分页 + 筛选（search + groupName）。
// 分组无实体（groupName 是网站字段），分组筛选用 /website/group 派生的分组列表 + 计数。
// 签名：地址列渲染为可点击外链（mono + 外链图标）。
export default function WebsiteManagerPage() {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.website.site.add);
  const canEdit = hasPerm(PERM.website.site.edit);
  const canDelete = hasPerm(PERM.website.site.delete);
  const showActions = canEdit || canDelete;
  const colSpan = showActions ? 6 : 5;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [groupName, setGroupName] = useState("");
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WebsiteRecord | null>(null);
  const [deleting, setDeleting] = useState<WebsiteRecord | null>(null);

  // 分组列表（筛选 Select + 计数用），增删后刷新。
  const [groups, setGroups] = useState<WebsiteGroup[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { page, loading } = useWebsitePage({
    search,
    groupName,
    current,
    size,
    refreshKey,
  });

  useEffect(() => {
    getWebsiteGroups()
      .then(setGroups)
      .catch(() => setGroups([]));
  }, [refreshKey]);

  const records = page?.records ?? [];
  const total = page?.total ?? 0;

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(record: WebsiteRecord) {
    setEditing(record);
    setFormOpen(true);
  }
  function handleMutated() {
    setRefreshKey((k) => k + 1);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteWebsite(deleting.id);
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
    setGroupName("");
    setCurrent(1);
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="网址收藏"
        icon={Globe}
        defaultSubtitle={`共 ${total.toLocaleString()} 条收藏 · ${groups.length} 个分组`}
        actions={
          canAdd ? (
            <Button onClick={openAdd} size="sm" className="h-8">
              <Plus className="size-3.5" />
              新增收藏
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
                placeholder="搜索标题/地址"
                className="h-8 w-56 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
              />
            </div>
            <Select
              value={groupName || "__all"}
              onValueChange={(v) => {
                setGroupName(v === "__all" ? "" : v);
                setCurrent(1);
              }}
            >
              <SelectTrigger className="h-8 w-44 bg-background/60 text-xs">
                <SelectValue placeholder="全部分组" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="__all" className="text-xs">全部分组</SelectItem>
                {groups.map((g) => (
                  <SelectItem key={g.groupName} value={g.groupName} className="text-xs">
                    {g.groupName}（{g.child.length}）
                  </SelectItem>
                ))}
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
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>标题</TableHead>
              <TableHead>地址</TableHead>
              <TableHead>分组</TableHead>
              <TableHead className="hidden lg:table-cell">简介</TableHead>
              <TableHead className="hidden lg:table-cell">更新时间</TableHead>
              {showActions && <TableHead className="w-24 text-right">操作</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: colSpan }).map((_, j) => (
                    <TableCell key={j} className={j === 3 || j === 4 ? "hidden lg:table-cell" : ""}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow
                colSpan={colSpan}
                title="暂无收藏"
                description={canAdd ? "调整搜索条件，或点右上角新增。" : "调整搜索条件后再试。"}
              />
            ) : (
              records.map((record) => (
                <TableRow key={record.id} className="group">
                  <TableCell className="text-sm font-medium">{record.title}</TableCell>
                  <TableCell>
                    <a
                      href={toHref(record.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-brand hover:underline"
                    >
                      <span className="max-w-[14rem] truncate">{record.url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{record.groupName}</Badge>
                  </TableCell>
                  <TableCell className="hidden max-w-48 truncate text-xs text-muted-foreground lg:table-cell">
                    {record.description || "-"}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground lg:table-cell tabular-nums">
                    {record.updateTime}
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

      <WebsiteFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        groups={groups}
        onSuccess={handleMutated}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`确认删除「${deleting?.title ?? ""}」？`}
        description="删除后该收藏将无法恢复。"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

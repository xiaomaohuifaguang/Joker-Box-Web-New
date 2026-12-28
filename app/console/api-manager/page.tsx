"use client";

import { useEffect, useState } from "react";
import { Pencil, RefreshCw, RotateCcw, Search, Server } from "lucide-react";
import { toast } from "sonner";
import {
  ConsolePageHeader,
  CREST_OUTLINE_BTN_CLASS,
} from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { useAccess } from "@/hooks/useAccess";
import { useApiPathPage } from "@/hooks/useApiPathPage";
import { notifyApiError } from "@/lib/api";
import { getRoleSelector, syncApiPaths } from "@/lib/api/apiPath";
import { PERM } from "@/lib/permission-codes";
import { cn } from "@/lib/utils";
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
import { Badge } from "@/components/ui/badge";
import { PERMISSION_SCOPE, type ApiPath, type SelectOption } from "@/types";
import { ServerGroupCascader } from "./_components/ServerGroupCascader";
import { ApiPathEditDialog } from "./_components/ApiPathEditDialog";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// API 管理：筛选（搜索/角色/服务+分组级联）+ 表格 + 分页 + 白名单快速切换 + 编辑。
export default function ApiManagerPage() {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canSync = hasPerm(PERM.system.apipath.sync);
  const canEdit = hasPerm(PERM.system.apipath.edit);
  const colSpan = canEdit ? 7 : 6;

  const [searchInput, setSearch] = useState("");
  const [search, setSearchDebounced] = useState("");
  const [roleId, setRoleId] = useState("");
  const [server, setServer] = useState("");
  const [groupName, setGroupName] = useState("");
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const [syncKey, setSyncKey] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [roles, setRoles] = useState<SelectOption[]>([]);
  const [editItem, setEditItem] = useState<ApiPath | null>(null);

  // 搜索防抖
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchDebounced(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // 角色选择器
  useEffect(() => {
    getRoleSelector()
      .then(setRoles)
      .catch(() => setRoles([]));
  }, []);

  const { page, loading } = useApiPathPage({
    search,
    roleId,
    server,
    groupName,
    current,
    size,
    refreshKey,
  });

  const records = page?.records ?? [];
  const total = page?.total ?? 0;

  function reset() {
    setSearch("");
    setSearchDebounced("");
    setRoleId("");
    setServer("");
    setGroupName("");
    setCurrent(1);
  }

  async function handleSync() {
    setSyncing(true);
    try {
      const count = await syncApiPaths();
      toast.success(`同步完成，共同步 ${count} 条 API`);
      setRefreshKey((k) => k + 1);
      setSyncKey((k) => k + 1);
    } catch (err) {
      notifyApiError(err, "同步失败");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="API 管理"
        icon={Server}
        defaultSubtitle={`共 ${total.toLocaleString()} 条接口 · 支持白名单与服务分组治理`}
        actions={
          canSync ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleSync}
              disabled={syncing}
              className={cn("h-8", CREST_OUTLINE_BTN_CLASS)}
            >
              <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} />
              {syncing ? "同步中…" : "同步 API"}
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
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索路径/名称"
                className="h-8 w-56 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
              />
            </div>
            <Select value={roleId} onValueChange={(v) => { setRoleId(v === "__all" ? "" : v); setCurrent(1); }}>
              <SelectTrigger className="h-8 w-40 bg-background/60 text-xs">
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
            <ServerGroupCascader
              key={syncKey}
              server={server}
              groupName={groupName}
              onChange={(s, g) => {
                setServer(s);
                setGroupName(g);
                setCurrent(1);
              }}
            />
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
              <TableHead>名称</TableHead>
              <TableHead>路径</TableHead>
              <TableHead>服务</TableHead>
              <TableHead>分组</TableHead>
              <TableHead>白名单</TableHead>
              <TableHead>创建时间</TableHead>
              {canEdit && <TableHead className="w-20 text-right">操作</TableHead>}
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
              <TableEmptyRow colSpan={colSpan} title="没有符合条件的 API" description="调整或重置筛选条件后再试。" />
            ) : (
              records.map((item, idx) => (
                <TableRow key={`${item.path}-${item.server}-${idx}`}>
                  <TableCell
                    className="max-w-52 truncate text-sm font-medium"
                    title={item.name || undefined}
                  >
                    {item.name || "-"}
                  </TableCell>
                  <TableCell className="font-mono text-xs break-all">{item.path}</TableCell>
                  <TableCell className="text-sm">{item.server}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {item.groupName || "-"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={(item.whiteList ?? "0") === "1" ? "info" : "outline"}
                    >
                      {(item.whiteList ?? "0") === "1" ? "是" : "否"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {item.createTime}
                  </TableCell>
                  {canEdit && (
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setEditItem(item)}
                        aria-label="编辑"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </ConsoleTableCard>

      {/* 编辑对话框 */}
      <ApiPathEditDialog
        open={!!editItem}
        onOpenChange={(o) => !o && setEditItem(null)}
        item={editItem}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}

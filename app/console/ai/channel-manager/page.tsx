"use client";

import { useEffect, useState } from "react";

import { PERMISSION_SCOPE, type AiChannel } from "@/types";
import {Button} from "@/components/ui/button";
import { Cable, Eye, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import {Input} from "@/components/ui/input";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import {Skeleton} from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import {useAiChannelPage} from "@/hooks/useAiChannelPage";
import {toast} from "sonner";
import { notifyApiError } from "@/lib/api";
import {removeAiChannel} from "@/lib/api/aiChannel";
import { PERM } from "@/lib/permission-codes";
import { AiChannelFormDialog } from "./_components/AiChannelFormDialog";
import { AiChannelDetailDialog } from "./_components/AiChannelDetailDialog";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";


export default function AiChannelPage() {
    const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
    const canAdd = hasPerm(PERM.ai.channel.add);
    const canEdit = hasPerm(PERM.ai.channel.edit);
    const canDelete = hasPerm(PERM.ai.channel.delete);

    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [current, setCurrent] = useState(1);
    const [size, setSize] = useState(10);
    const [refreshKey, setRefreshKey] = useState(0);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<AiChannel | null>(null);
    const [viewing, setViewing] = useState<AiChannel | null>(null);
    const [deleting, setDeleting] = useState<AiChannel | null>(null);

    useEffect(() => {
        const t = setTimeout(() => {
            setSearch(searchInput);
            setCurrent(1);
        }, 300);
        return () => clearTimeout(t);
    }, [searchInput]);

    const { page, loading } = useAiChannelPage({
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
    function openEdit(record: AiChannel) {
        setEditing(record);
        setFormOpen(true);
    }

    function handleMutated() {
        setRefreshKey((k) => k + 1);
    }

    async function confirmDelete() {
        if (!deleting) return;
        try {
            await removeAiChannel(deleting.id);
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
                defaultTitle="渠道管理"
                icon={Cable}
                defaultSubtitle={`共 ${total.toLocaleString()} 个渠道 · 管理 API 凭证与模型清单`}
                actions={
                    canAdd ? (
                        <Button onClick={openAdd} size="sm" className="h-8">
                            <Plus className="size-3.5" />
                            新增渠道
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
                                placeholder="搜索渠道名称"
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
                                <TableHead className="hidden md:table-cell">
                                    ID
                                </TableHead>
                                <TableHead>
                                    渠道名称
                                </TableHead>
                                <TableHead className="hidden md:table-cell">
                                    供应商
                                </TableHead>
                                <TableHead className="hidden md:table-cell">
                                    API Key
                                </TableHead>
                            <TableHead className="w-24 text-right">
                                操作
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                        Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i}>
                            {Array.from({ length: 5 }).map((_, j) => (
                            <TableCell
                                    key={j}
                                    className={
                                    j === 0 || j === 2 || j === 3 ? "hidden md:table-cell" : ""
                            }
                            >
                            <Skeleton className="h-6 w-full" />
                            </TableCell>
                            ))}
                        </TableRow>
                        ))
                        ) : records.length === 0 ? (
                        <TableEmptyRow
                            colSpan={5}
                            title="暂无渠道"
                            description={canAdd ? "调整搜索条件，或点右上角新增。" : "调整搜索条件后再试。"}
                        />
                        ) : (
                        records.map((record) => (
                        <TableRow key={record.id} className="group">
                                <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                                    {record.id ?? "-"}
                                </TableCell>
                                <TableCell className="text-sm font-medium">
                                    {record.name ?? "-"}
                                </TableCell>
                                <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                                    {record.isCustom ? "自定义渠道" : record.providerName ?? "-"}
                                </TableCell>
                                <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                                    {record.apiKeyMasked || "-"}
                                </TableCell>
                            <TableCell className="text-right">
                                <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                                    <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => setViewing(record)}
                                    aria-label="查看详情"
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
                        </TableRow>
                        ))
                        )}
                    </TableBody>
                </Table>
            </ConsoleTableCard>

            <AiChannelFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                editing={editing}
                onSuccess={handleMutated}
            />
            <AiChannelDetailDialog
                detail={viewing}
                onClose={() => setViewing(null)}
            />
            <ObsidianConfirmDialog
                open={!!deleting}
                onOpenChange={(o) => !o && setDeleting(null)}
                title={`确认删除「${deleting?.name ?? ""}」？`}
                description="删除后该渠道及凭证配置将无法恢复。"
                onConfirm={confirmDelete}
            />
        </div>
        );
        }

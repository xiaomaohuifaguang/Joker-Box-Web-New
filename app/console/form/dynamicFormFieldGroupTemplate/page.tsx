"use client";

import { useEffect, useState } from "react";

import { PERMISSION_SCOPE, type DynamicFormFieldGroupTemplate } from "@/types";
import {Button} from "@/components/ui/button";
import { LayoutGrid, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import {Input} from "@/components/ui/input";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import {Skeleton} from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import {useDynamicFormFieldGroupTemplatePage} from "@/hooks/useDynamicFormFieldGroupTemplatePage";
import {toast} from "sonner";
import { notifyApiError } from "@/lib/api";
import {removeDynamicFormFieldGroupTemplate} from "@/lib/api/dynamicFormFieldGroupTemplate";
import { PERM } from "@/lib/permission-codes";
import { DynamicFormFieldGroupTemplateFormDialog } from "./_components/DynamicFormFieldGroupTemplateFormDialog";
import { fieldsFromTemplate, rulesFromTemplate } from "@/app/console/form/fieldTemplate";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// fieldsTemplate 列：解析 JSON 字段数组 -> 「N 个字段」，失败显「-」。
function fieldsSummary(raw?: string): string {
  const list = fieldsFromTemplate(raw);
  return list ? `${list.length} 个字段` : "-";
}

// linkageRules 列：解析 JSON 规则数组 -> 「N 条规则」，失败/空显「-」。
function rulesSummary(raw?: string): string {
  const list = rulesFromTemplate(raw);
  return list.length ? `${list.length} 条规则` : "-";
}


export default function DynamicFormFieldGroupTemplatePage() {
    const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
    const canAdd = hasPerm(PERM.form.grouptemplate.add);
    const canEdit = hasPerm(PERM.form.grouptemplate.edit);
    const canDelete = hasPerm(PERM.form.grouptemplate.delete);
    const showActions = canEdit || canDelete;
    const colSpan = showActions ? 6 : 5;

    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [current, setCurrent] = useState(1);
    const [size, setSize] = useState(10);
    const [refreshKey, setRefreshKey] = useState(0);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<DynamicFormFieldGroupTemplate | null>(null);
    const [deleting, setDeleting] = useState<DynamicFormFieldGroupTemplate | null>(null);

    useEffect(() => {
        const t = setTimeout(() => {
            setSearch(searchInput);
            setCurrent(1);
        }, 300);
        return () => clearTimeout(t);
    }, [searchInput]);

    const { page, loading } = useDynamicFormFieldGroupTemplatePage({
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
    function openEdit(record: DynamicFormFieldGroupTemplate) {
        setEditing(record);
        setFormOpen(true);
    }

    function handleMutated() {
        setRefreshKey((k) => k + 1);
    }

    async function confirmDelete() {
        if (!deleting) return;
        try {
            await removeDynamicFormFieldGroupTemplate(deleting.id);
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
                defaultTitle="字段组模板管理"
                icon={LayoutGrid}
                defaultSubtitle={`共 ${total.toLocaleString()} 个字段组合模板`}
                actions={
                    canAdd ? (
                        <Button onClick={openAdd} size="sm" className="h-8">
                            <Plus className="size-3.5" />
                            新增模板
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
                                placeholder="搜索标题/描述"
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
                            <TableHead className="hidden md:table-cell">ID</TableHead>
                            <TableHead>标题</TableHead>
                            <TableHead className="hidden md:table-cell">描述</TableHead>
                            <TableHead className="hidden md:table-cell">字段模板集</TableHead>
                            <TableHead className="hidden md:table-cell">联动规则</TableHead>
                            {showActions && <TableHead className="w-24 text-right">操作</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    {Array.from({ length: colSpan }).map((_, j) => (
                                        <TableCell
                                            key={j}
                                            className={j === 0 || j === 2 || j === 3 || j === 4 ? "hidden md:table-cell" : ""}
                                        >
                                            <Skeleton className="h-6 w-full" />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : records.length === 0 ? (
                            <TableEmptyRow
                                colSpan={colSpan}
                                title="暂无字段组模板"
                                description={canAdd ? "调整搜索条件，或点右上角新增。" : "调整搜索条件后再试。"}
                            />
                        ) : (
                            records.map((record) => (
                                <TableRow key={record.id} className="group">
                                    <TableCell className="hidden font-mono text-xs text-muted-foreground md:table-cell">
                                        {record.id ?? "-"}
                                    </TableCell>
                                    <TableCell className="text-sm font-medium">
                                        {record.title ?? "-"}
                                    </TableCell>
                                    <TableCell className="hidden max-w-64 truncate text-xs text-muted-foreground md:table-cell">
                                        {record.description ?? "-"}
                                    </TableCell>
                                    <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                                        {fieldsSummary(record.fieldsTemplate)}
                                    </TableCell>
                                    <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                                        {rulesSummary(record.linkageRules)}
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

            <DynamicFormFieldGroupTemplateFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                editing={editing}
                onSuccess={handleMutated}
            />
            <ObsidianConfirmDialog
                open={!!deleting}
                onOpenChange={(o) => !o && setDeleting(null)}
                title={`确认删除「${deleting?.title ?? deleting?.id ?? ""}」？`}
                description="删除后该字段组合模板将无法恢复。"
                onConfirm={confirmDelete}
            />
        </div>
        );
        }

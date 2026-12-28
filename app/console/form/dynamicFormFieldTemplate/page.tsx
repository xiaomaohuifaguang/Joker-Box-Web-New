"use client";

import { useEffect, useState } from "react";

import { PERMISSION_SCOPE, type DynamicFormFieldTemplate } from "@/types";
import {Button} from "@/components/ui/button";
import { Component, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import {Input} from "@/components/ui/input";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import {Skeleton} from "@/components/ui/skeleton";
import { useAccess } from "@/hooks/useAccess";
import {useDynamicFormFieldTemplatePage} from "@/hooks/useDynamicFormFieldTemplatePage";
import {toast} from "sonner";
import { notifyApiError } from "@/lib/api";
import {removeDynamicFormFieldTemplate} from "@/lib/api/dynamicFormFieldTemplate";
import { PERM } from "@/lib/permission-codes";
import { DynamicFormFieldTemplateFormDialog } from "./_components/DynamicFormFieldTemplateFormDialog";
import { getFieldTypeLabel } from "@/app/console/form/dynamicForm-manager/_components/fields/registry";
import { parseFieldTemplate } from "@/app/console/form/fieldTemplate";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// fieldTemplate 列展示：解析序列化的 DynamicFormField -> 「类型label · 字段标题」，失败显「-」。
function fieldTemplateSummary(raw?: string): string {
    const f = parseFieldTemplate(raw);
    if (!f) return "-";
    const label = getFieldTypeLabel(f);
    return f.title ? `${label} · ${f.title}` : label;
}


export default function DynamicFormFieldTemplatePage() {
    const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
    const canAdd = hasPerm(PERM.form.fieldtemplate.add);
    const canEdit = hasPerm(PERM.form.fieldtemplate.edit);
    const canDelete = hasPerm(PERM.form.fieldtemplate.delete);
    const showActions = canEdit || canDelete;
    const colSpan = showActions ? 5 : 4;

    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [current, setCurrent] = useState(1);
    const [size, setSize] = useState(10);
    const [refreshKey, setRefreshKey] = useState(0);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<DynamicFormFieldTemplate | null>(null);
    const [deleting, setDeleting] = useState<DynamicFormFieldTemplate | null>(null);

    useEffect(() => {
        const t = setTimeout(() => {
            setSearch(searchInput);
            setCurrent(1);
        }, 300);
        return () => clearTimeout(t);
    }, [searchInput]);

    const { page, loading } = useDynamicFormFieldTemplatePage({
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
    function openEdit(record: DynamicFormFieldTemplate) {
        setEditing(record);
        setFormOpen(true);
    }

    function handleMutated() {
        setRefreshKey((k) => k + 1);
    }

    async function confirmDelete() {
        if (!deleting) return;
        try {
            await removeDynamicFormFieldTemplate(deleting.id);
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
                defaultTitle="字段模板管理"
                icon={Component}
                defaultSubtitle={`共 ${total.toLocaleString()} 个可复用字段模板`}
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
                            <TableHead className="hidden md:table-cell">字段模板</TableHead>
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
                                            className={j === 0 || j === 2 || j === 3 ? "hidden md:table-cell" : ""}
                                        >
                                            <Skeleton className="h-6 w-full" />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : records.length === 0 ? (
                            <TableEmptyRow
                                colSpan={colSpan}
                                title="暂无字段模板"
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
                                        {fieldTemplateSummary(record.fieldTemplate)}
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

            <DynamicFormFieldTemplateFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                editing={editing}
                onSuccess={handleMutated}
            />
            <ObsidianConfirmDialog
                open={!!deleting}
                onOpenChange={(o) => !o && setDeleting(null)}
                title={`确认删除「${deleting?.title ?? deleting?.id ?? ""}」？`}
                description="删除后该字段模板将无法恢复。"
                onConfirm={confirmDelete}
            />
        </div>
        );
        }

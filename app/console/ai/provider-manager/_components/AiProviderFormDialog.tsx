"use client";

import { useEffect, useState } from "react";
import { Cpu } from "lucide-react";
import { toast } from "sonner";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import {
    addAiProvider,
    getAiProviderInfo,
    updateAiProvider,
} from "@/lib/api/aiProvider";
import { notifyApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import type { AiProvider } from "@/types";

const EMPTY: AiProvider = {
    id: 0,
    name: "",
    baseUrl: "",
};

// 返回后回填 description+prompt。两字段均必填。
export function AiProviderFormDialog({
                                         open,
                                         onOpenChange,
                                         editing,
                                         onSuccess,
                                     }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editing: AiProvider | null;
    onSuccess: () => void;
}) {
    const [form, setForm] = useState<AiProvider>(EMPTY);
    const [busy, setBusy] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    // 详情加载失败标记：失败时不展示空表单（防覆盖已有提示词），给重试入口。
    const [infoError, setInfoError] = useState(false);
    // 重试计数：+1 触发 effect 重新拉详情。
    const [reloadKey, setReloadKey] = useState(0);

    const editingId = editing?.id ?? null;
    const [prev, setPrev] = useState<{ open: boolean; id: number | null }>({
        open: false,
        id: null,
    });
    if (prev.open !== open || prev.id !== editingId) {
        setPrev({ open, id: editingId });
        if (open) {
            // 编辑：先 loading（清旧值防闪现），effect 异步拉详情回填；新增：直接空表单。
            setDetailLoading(!!editing);
            setInfoError(false);
            setForm(EMPTY);
        }
    }

    useEffect(() => {
        if (!open || editingId == null) return;
        let cancelled = false;
        getAiProviderInfo(editingId)
            .then((d) => {
                if (cancelled) return;
                setForm({
                    id: d.id,
                    name: d.name ?? "",
                    baseUrl: d.baseUrl ?? "",
                });
            })
            .catch((err) => {
                if (!cancelled) {
                    notifyApiError(err, "加载详情失败");
                    setInfoError(true);
                }
            })
            .finally(() => {
                if (!cancelled) setDetailLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [open, editingId, reloadKey]);

    function set<K extends keyof AiProvider>(
        key: K,
        value: AiProvider[K],
    ) {
        setForm((f) => ({ ...f, [key]: value }));
    }

    async function submit() {
        const name = (form.name ?? "").trim();
        const baseUrl = (form.baseUrl ?? "").trim();
        if (!name) {
            toast.error("请输入供应商名称");
            return;
        }
        if (!baseUrl) {
            toast.error("请输入 Base URL");
            return;
        }
        setBusy(true);
        try {
            if (editing) {
                await updateAiProvider({ id: form.id, name, baseUrl });
                toast.success("已保存");
            } else {
                await addAiProvider({ name, baseUrl });
                toast.success("已新增");
            }
            onOpenChange(false);
            onSuccess();
        } catch (err) {
            notifyApiError(err, "操作失败");
        } finally {
            setBusy(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <ObsidianDialogContent
                icon={Cpu}
                title={editing ? "编辑供应商" : "新增供应商"}
                description={editing ? "修改供应商名称与 Base URL。" : "新建一个模型供应商。"}
                className="sm:max-w-lg"
                footer={
                    <>
                        <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                            取消
                        </Button>
                        <Button
                            size="sm"
                            onClick={submit}
                            disabled={busy || detailLoading || infoError}
                        >
                            {busy ? "保存中…" : "保存"}
                        </Button>
                    </>
                }
            >
                {detailLoading ? (
                    <div className="flex flex-col gap-4">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <Skeleton key={i} className="h-9 w-full" />
                        ))}
                    </div>
                ) : infoError ? (
                    <div className="flex flex-col items-center gap-3 py-6">
                        <p className="text-sm text-muted-foreground">加载供应商详情失败</p>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setInfoError(false);
                                setDetailLoading(true);
                                setReloadKey((k) => k + 1);
                            }}
                        >
                            重试
                        </Button>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {editing && (
                            <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-muted-foreground">ID</Label>
                                <Input
                                    value={form.id}
                                    type="number"
                                    disabled
                                    className="font-mono text-xs"
                                />
                            </div>
                        )}
                        <div className="flex flex-col gap-1.5">
                            <Label className="text-xs text-muted-foreground">供应商名称 *</Label>
                            <Input
                                value={form.name}
                                onChange={(e) => set("name", e.target.value)}
                                type="text"
                                placeholder="供应商名称"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label className="text-xs text-muted-foreground">Base URL *</Label>
                            <Input
                                value={form.baseUrl}
                                onChange={(e) => set("baseUrl", e.target.value)}
                                type="text"
                                placeholder="https://api.example.com"
                                className="font-mono text-xs"
                            />
                        </div>
                    </div>
                )}
            </ObsidianDialogContent>
        </Dialog>
    );
}

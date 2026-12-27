"use client";

import { useEffect, useState } from "react";
import { BookText } from "lucide-react";
import { toast } from "sonner";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import {
  addCodeTable,
  getCodeTableDetail,
  updateCodeTable,
} from "@/lib/api/codeTable";
import { notifyApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import type { CodeTable } from "@/types";

type FormState = {
  code: string;
  name: string;
  tree: string;
  status: string;
  remark: string;
};

const EMPTY: FormState = { code: "", name: "", tree: "0", status: "1", remark: "" };

// 新增 / 编辑码表（字典定义）。editing 非 null 时为编辑。
// 新增走 /code-table/add（无 id）；编辑走 /code-table/update（含 id）。
export function CodeTableFormDialog({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: CodeTable | null;
  onSuccess: () => void;
}) {
  const isEdit = !!editing;
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // 打开/换码表时重置状态（render 期内条件 setState，避免 effect 内 sync setState）。
  const editingId = editing?.id ?? null;
  const [prev, setPrev] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  if (prev.open !== open || prev.id !== editingId) {
    setPrev({ open, id: editingId });
    if (open) {
      setForm(EMPTY);
      setInfoLoading(!!editing);
      setInfoError(false);
    }
  }

  // 编辑时调用 GET /code-table/detail?id= 拉取最新详情回填。
  useEffect(() => {
    if (!open || editingId == null) return;
    let cancelled = false;
    getCodeTableDetail(editingId)
      .then((d) => {
        if (!cancelled) {
          setForm({
            code: d.code ?? "",
            name: d.name ?? "",
            tree: d.tree ?? "0",
            status: d.status ?? "1",
            remark: d.remark ?? "",
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          notifyApiError(err, "加载码表详情失败");
          setInfoError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setInfoLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, editingId, reloadKey]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    if (!form.code.trim()) {
      toast.error("请输入编码");
      return;
    }
    if (!form.name.trim()) {
      toast.error("请输入名称");
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        await updateCodeTable({ id: editing.id, ...form });
        toast.success("已保存");
      } else {
        await addCodeTable(form);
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
        icon={BookText}
        title={editing ? "编辑码表" : "新增码表"}
        description={editing ? "修改码表定义。" : "新建一个码表（字典）。"}
        className="sm:max-w-md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button
              size="sm"
              onClick={submit}
              disabled={busy || (isEdit && (infoLoading || infoError))}
            >
              {busy ? "保存中…" : "保存"}
            </Button>
          </>
        }
      >
        {isEdit && infoLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : isEdit && infoError ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-muted-foreground">加载码表详情失败</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setInfoError(false);
                setInfoLoading(true);
                setReloadKey((k) => k + 1);
              }}
            >
              重试
            </Button>
          </div>
        ) : (
        <div className="grid grid-cols-[64px_1fr] items-center gap-x-4 gap-y-3">
          <Label className="text-sm text-muted-foreground">编码</Label>
          <Input
            value={form.code}
            onChange={(e) => set("code", e.target.value)}
            placeholder="如 gender"
            className="font-mono text-sm"
          />
          <Label className="text-sm text-muted-foreground">名称</Label>
          <Input
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="如 性别"
          />
          <Label className="text-sm text-muted-foreground">树形</Label>
          <div className="flex items-center gap-2">
            <Switch
              checked={form.tree === "1"}
              onCheckedChange={(c) => set("tree", c ? "1" : "0")}
            />
            <span className="text-xs text-muted-foreground">
              树形码表的项可分层级
            </span>
          </div>
          <Label className="text-sm text-muted-foreground">状态</Label>
          <div className="flex items-center gap-2">
            <Switch
              checked={form.status === "1"}
              onCheckedChange={(c) => set("status", c ? "1" : "0")}
            />
            <span className="text-xs text-muted-foreground">
              {form.status === "1" ? "启用" : "停用"}
            </span>
          </div>
          <Label className="text-sm text-muted-foreground">备注</Label>
          <Input
            value={form.remark}
            onChange={(e) => set("remark", e.target.value)}
          />
        </div>
        )}
      </ObsidianDialogContent>
    </Dialog>
  );
}

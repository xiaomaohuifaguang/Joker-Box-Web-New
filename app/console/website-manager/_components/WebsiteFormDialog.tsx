"use client";

import { useEffect, useMemo, useState } from "react";
import { Globe } from "lucide-react";
import { toast } from "sonner";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import {
  addWebsite,
  getWebsiteInfo,
  updateWebsite,
} from "@/lib/api/websiteManage";
import { notifyApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import type { WebsiteGroup, WebsiteRecord } from "@/types";

type FormState = {
  groupName: string;
  url: string;
  title: string;
  description: string;
};

const EMPTY: FormState = { groupName: "默认", url: "", title: "", description: "" };

// 新增 / 编辑收藏网站。editing 非 null 时为编辑。
// 新增走 /website/add（无 id）；编辑走 /website/update（含 id）。groupName 自由文本（默认"默认"）。
export function WebsiteFormDialog({
  open,
  onOpenChange,
  editing,
  groups,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: WebsiteRecord | null;
  groups: WebsiteGroup[];
  onSuccess: () => void;
}) {
  const isEdit = !!editing;
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // 现有分组名（去重），用于分组输入联想。
  const groupNames = useMemo(
    () => [...new Set(groups.map((g) => g.groupName))],
    [groups],
  );
  const filteredNames = useMemo(() => {
    const q = form.groupName.trim().toLowerCase();
    return q
      ? groupNames.filter((n) => n.toLowerCase().includes(q))
      : groupNames;
  }, [groupNames, form.groupName]);

  const editingId = editing?.id ?? null;
  const [prev, setPrev] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: null,
  });
  if (prev.open !== open || prev.id !== editingId) {
    setPrev({ open, id: editingId });
    if (open) {
      setSuggestOpen(false);
      setForm(EMPTY);
      setInfoLoading(!!editing);
      setInfoError(false);
    }
  }

  // 编辑时调用 GET /website/info?id= 拉取最新详情回填。
  useEffect(() => {
    if (!open || editingId == null) return;
    let cancelled = false;
    getWebsiteInfo(editingId)
      .then((d) => {
        if (!cancelled) {
          setForm({
            groupName: d.groupName ?? "",
            url: d.url ?? "",
            title: d.title ?? "",
            description: d.description ?? "",
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          notifyApiError(err, "加载收藏详情失败");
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
    if (!form.url.trim()) {
      toast.error("请输入地址");
      return;
    }
    if (!form.title.trim()) {
      toast.error("请输入标题");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        groupName: form.groupName.trim() || "默认",
        url: form.url.trim(),
        title: form.title.trim(),
        description: form.description,
      };
      if (editing) {
        await updateWebsite({ id: editing.id, ...payload });
        toast.success("已保存");
      } else {
        await addWebsite(payload);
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
        icon={Globe}
        title={editing ? "编辑收藏" : "新增收藏"}
        description={editing ? "修改收藏网站。" : "新建一个收藏网站。"}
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
          <div className="flex flex-col gap-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : isEdit && infoError ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-muted-foreground">加载收藏详情失败</p>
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
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-[64px_1fr] items-center gap-x-4 gap-y-3">
            <Label className="text-sm text-muted-foreground">分组</Label>
            <div className="relative">
              <Input
                value={form.groupName}
                onChange={(e) => {
                  set("groupName", e.target.value);
                  setSuggestOpen(true);
                }}
                onFocus={() => setSuggestOpen(true)}
                onBlur={() => setSuggestOpen(false)}
                placeholder="默认"
                autoComplete="off"
              />
              {suggestOpen && filteredNames.length > 0 && (
                <div className="absolute top-full left-0 z-50 mt-1 max-h-40 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-md">
                  {filteredNames.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        set("groupName", n);
                        setSuggestOpen(false);
                      }}
                      className="flex w-full items-center rounded px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Label className="text-sm text-muted-foreground">地址</Label>
            <Input
              value={form.url}
              onChange={(e) => set("url", e.target.value)}
              placeholder="https://example.com"
              className="font-mono text-sm"
            />
            <Label className="text-sm text-muted-foreground">标题</Label>
            <Input
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="如 GitHub"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm text-muted-foreground">简介</Label>
            <Textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={3}
              placeholder="一句话描述（可选）"
            />
          </div>
        </div>
        )}
      </ObsidianDialogContent>
    </Dialog>
  );
}

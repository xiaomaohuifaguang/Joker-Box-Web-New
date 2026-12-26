"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateApiPath } from "@/lib/api/apiPath";
import { notifyApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { Dialog } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { ApiPath } from "@/types";

// 编辑 api（仅白名单可改）。
export function ApiPathEditDialog({
  open,
  onOpenChange,
  item,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ApiPath | null;
  onSuccess: () => void;
}) {
  const [whiteList, setWhiteList] = useState(false);
  const [loading, setLoading] = useState(false);

  // 打开/换行时回填白名单（render 期内条件 setState，避免 effect 内 sync setState）。
  const [prev, setPrev] = useState<{ open: boolean; item: ApiPath | null }>({
    open: false,
    item: null,
  });
  if (prev.open !== open || prev.item !== item) {
    setPrev({ open, item });
    if (open && item) setWhiteList(item.whiteList === "1");
  }

  async function handleSubmit() {
    if (!item) return;
    setLoading(true);
    try {
      await updateApiPath({
        server: item.server,
        path: item.path,
        whiteList: whiteList ? "1" : "0",
      });
      toast.success("已更新");
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      notifyApiError(err, "更新失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ObsidianDialogContent
        title="编辑 API"
        description="仅可修改白名单状态。"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button size="sm" onClick={handleSubmit} disabled={loading}>
              {loading ? "保存中…" : "保存"}
            </Button>
          </>
        }
      >
        {item && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm">
              <span className="w-16 shrink-0 text-muted-foreground">名称</span>
              <span className="font-medium">{item.name || "-"}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="w-16 shrink-0 text-muted-foreground">路径</span>
              <span className="font-mono text-xs break-all">{item.path}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="w-16 shrink-0 text-muted-foreground">服务</span>
              <span>{item.server}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="w-16 shrink-0 text-muted-foreground">分组</span>
              <span className="text-muted-foreground">{item.groupName || "-"}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border/65 bg-background/50 px-3.5 py-2.5">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="whiteList" className="text-xs font-medium">
                  白名单
                </Label>
                <span className="text-[11px] text-muted-foreground">
                  白名单 API 无需权限校验
                </span>
              </div>
              <Switch
                id="whiteList"
                checked={whiteList}
                onCheckedChange={setWhiteList}
              />
            </div>
          </div>
        )}
      </ObsidianDialogContent>
    </Dialog>
  );
}

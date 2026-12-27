"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getApiPathInfo, updateApiPath } from "@/lib/api/apiPath";
import { notifyApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { ApiPath } from "@/types";

// 编辑 api（仅白名单可改；打开时调用 GET /apiPath/info?server=&path= 拉最新详情）。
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
  const [detail, setDetail] = useState<ApiPath | null>(null);
  const [whiteList, setWhiteList] = useState(false);
  const [saving, setSaving] = useState(false);
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const itemServer = item?.server ?? null;
  const itemPath = item?.path ?? null;

  // 打开/换行时重置状态（render 期内条件 setState，避免 effect 内 sync setState）。
  const [prev, setPrev] = useState<{
    open: boolean;
    server: string | null;
    path: string | null;
  }>({
    open: false,
    server: null,
    path: null,
  });
  if (prev.open !== open || prev.server !== itemServer || prev.path !== itemPath) {
    setPrev({ open, server: itemServer, path: itemPath });
    if (open && item) {
      setDetail(null);
      setWhiteList(false);
      setInfoLoading(true);
      setInfoError(false);
    } else {
      setInfoLoading(false);
      setInfoError(false);
    }
  }

  useEffect(() => {
    if (!open || !itemServer || !itemPath) return;
    let cancelled = false;
    getApiPathInfo(itemServer, itemPath)
      .then((d) => {
        if (!cancelled) {
          setDetail(d);
          setWhiteList(d.whiteList === "1");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          notifyApiError(err, "加载 API 详情失败");
          setInfoError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setInfoLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, itemServer, itemPath, reloadKey]);

  async function handleSubmit() {
    const target = detail ?? item;
    if (!target) return;
    setSaving(true);
    try {
      await updateApiPath({
        server: target.server,
        path: target.path,
        whiteList: whiteList ? "1" : "0",
      });
      toast.success("已更新");
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      notifyApiError(err, "更新失败");
    } finally {
      setSaving(false);
    }
  }

  const display = detail ?? item;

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
            <Button
              size="sm"
              onClick={handleSubmit}
              disabled={saving || infoLoading || infoError || !item}
            >
              {saving ? "保存中…" : "保存"}
            </Button>
          </>
        }
      >
        {infoLoading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : infoError ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-muted-foreground">加载 API 详情失败</p>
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
          display && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="w-16 shrink-0 text-muted-foreground">名称</span>
                <span className="font-medium">{display.name || "-"}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="w-16 shrink-0 text-muted-foreground">路径</span>
                <span className="font-mono text-xs break-all">{display.path}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="w-16 shrink-0 text-muted-foreground">服务</span>
                <span>{display.server}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="w-16 shrink-0 text-muted-foreground">分组</span>
                <span className="text-muted-foreground">
                  {display.groupName || "-"}
                </span>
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
          )
        )}
      </ObsidianDialogContent>
    </Dialog>
  );
}

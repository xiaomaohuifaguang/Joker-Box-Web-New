"use client";

import { useEffect, useState } from "react";
import { Eye, History, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useAccess } from "@/hooks/useAccess";
import { ApiError, notifyApiError } from "@/lib/api";
import {
  getProcessDefinitionVersions,
  rollbackProcessDefinition,
} from "@/lib/api/process";
import { PERM } from "@/lib/permission-codes";
import { PERMISSION_SCOPE, type ProcessDefinition, type ProcessDefinitionVersion } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// 流程定义历史发布版本弹窗：查看历史版本列表 + 只读查看任意历史版本 + 回滚到指定版本。
export function ProcessVersionsDialog({
  process,
  onOpenChange,
  onViewVersion,
  onRolledBack,
}: {
  process: ProcessDefinition | null;
  onOpenChange: (open: boolean) => void;
  onViewVersion: (id: number, version: string) => void;
  onRolledBack: () => void;
}) {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canReset = hasPerm(PERM.process.definition.reset);
  const processId = process?.id ?? null;
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<{
    key: string | null;
    versions: ProcessDefinitionVersion[];
    error: string | null;
  }>({ key: null, versions: [], error: null });
  const [rolling, setRolling] = useState<ProcessDefinitionVersion | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const reqKey = processId != null ? `${processId}|${reloadKey}` : null;
  const loading = reqKey != null && state.key !== reqKey;

  useEffect(() => {
    if (processId == null || reqKey == null) return;
    let cancelled = false;
    getProcessDefinitionVersions(processId)
      .then((list) => {
        if (!cancelled) setState({ key: reqKey, versions: list, error: null });
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            key: reqKey,
            versions: [],
            error: err instanceof ApiError ? err.message : "加载历史版本失败",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [processId, reqKey]);

  async function confirmRollback() {
    if (processId == null || !rolling?.version || submitting) return;
    setSubmitting(true);
    try {
      await rollbackProcessDefinition({ id: processId, version: rolling.version });
      toast.success(`已回滚到 v${rolling.version}`);
      setRolling(null);
      onOpenChange(false);
      onRolledBack();
    } catch (err) {
      notifyApiError(err, "回滚失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Dialog open={process != null} onOpenChange={onOpenChange}>
        <ObsidianDialogContent
          icon={History}
          title={`版本历史${process?.processName ? ` · ${process.processName}` : ""}`}
          description="查看已发布的流程历史快照，可只读预览或回滚到指定历史版本。"
          className="sm:max-w-2xl"
          bodyClassName="max-h-[65vh] overflow-auto"
        >
          <div className="overflow-hidden rounded-xl border border-border/70">
            {loading ? (
              <div className="flex flex-col gap-2 p-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            ) : state.error ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
                <p>{state.error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReloadKey((k) => k + 1)}
                >
                  重试
                </Button>
              </div>
            ) : state.versions.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                暂无历史发布版本
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>版本</TableHead>
                    <TableHead>发布人</TableHead>
                    <TableHead>发布时间</TableHead>
                    <TableHead className="w-36 text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.versions.map((v, idx) => {
                    const isCurrent =
                      v.version != null && v.version === process?.version;
                    return (
                      <TableRow key={v.id ?? v.version ?? idx}>
                        <TableCell className="font-mono text-xs">
                          <div className="flex items-center gap-1.5">
                            <span>v{v.version || "-"}</span>
                            {isCurrent && (
                              <Badge variant="success" className="text-[11px]">
                                当前
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {v.createByName || v.createBy || "-"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {v.createTime || "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              disabled={processId == null || !v.version}
                              onClick={() => {
                                if (processId == null || !v.version) return;
                                onOpenChange(false);
                                onViewVersion(processId, v.version);
                              }}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              查看
                            </Button>
                            {canReset && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs"
                                disabled={!v.version}
                                onClick={() => setRolling(v)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                回滚
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </ObsidianDialogContent>
      </Dialog>

      <ObsidianConfirmDialog
        open={rolling != null}
        onOpenChange={(open) => {
          if (!open) setRolling(null);
        }}
        icon={History}
        destructive={false}
        busy={submitting}
        title={`确认回滚「${process?.processName ?? ""}」到 v${rolling?.version ?? ""}？`}
        subtitle="将恢复至所选历史快照"
        description={`将把流程定义恢复至历史版本 v${rolling?.version ?? ""} 的配置。`}
        confirmLabel={
          <>
            {submitting && <Loader2 className="size-3.5 animate-spin" />}
            确认回滚
          </>
        }
        onConfirm={confirmRollback}
      />
    </>
  );
}

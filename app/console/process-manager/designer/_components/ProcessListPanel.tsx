"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, AlertTriangle, Ban, Copy, Eye, History, Pencil, Plus, RotateCcw, Search, Send, Trash2 } from "lucide-react";
import { notifyApiError } from "@/lib/api";
import {
  deployProcessDefinition,
  extractProcessValidationFailure,
  removeProcessDefinition,
  stopProcessDefinition,
} from "@/lib/api/process";
import { useProcessDefinitionPage } from "@/hooks/useProcessDefinitionPage";
import { PROCESS_TYPES } from "@/lib/process-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProcessDefinition, ProcessValidationIssue } from "@/types";
import { DataPagination } from "@/components/DataPagination";
import { ProcessVersionsDialog } from "./ProcessVersionsDialog";
import { ProcessValidationIssuesList } from "./ProcessValidationPanel";

const STATUS: Record<string, { label: string; variant: "success" | "secondary" | "outline" }> = {
  "0": { label: "草稿", variant: "secondary" },
  "1": { label: "已发布", variant: "success" },
  "-1": { label: "停用", variant: "outline" },
};

// 分类列展示名：注册表 type → name；注册表外的旧值原样显示。
function categoryLabel(c?: string): string {
  if (!c) return "-";
  return PROCESS_TYPES.find((t) => t.type === c)?.name ?? c;
}

// 流程定义列表：标题 + 搜索 + 表格 + 分页。布局对齐其它后台页（h1 + flex h-full flex-col gap-4）。
// 操作列：查看（全状态）；版本历史/回滚（已发布过）；编辑（草稿/已停用）；删除（仅草稿且 deletable!==false）；停用（已发布）；发布（草稿/已停用）。
export function ProcessListPanel({
  onDesign,
  onView,
}: {
  onDesign: (id: number | null, opts?: { autoValidate?: boolean }) => void;
  onView: (id: number, version?: string) => void;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  // 分类筛选：""=全部（不传后端），否则传 PROCESS_TYPES 的 type。
  const [category, setCategory] = useState("");
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const [deleting, setDeleting] = useState<ProcessDefinition | null>(null);
  const [publishing, setPublishing] = useState<ProcessDefinition | null>(null);
  const [deployFailure, setDeployFailure] = useState<{
    process: ProcessDefinition;
    errors: ProcessValidationIssue[];
    warnings: ProcessValidationIssue[];
  } | null>(null);
  const [stopping, setStopping] = useState<ProcessDefinition | null>(null);
  const [versionsFor, setVersionsFor] = useState<ProcessDefinition | null>(null);
  const { page, loading } = useProcessDefinitionPage({ search, processCategory: category, current, size, refreshKey });

  // 搜索防抖。
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // 删除/停用/发布：成功后刷新列表。
  async function confirmDelete() {
    if (deleting?.id == null) return;
    try {
      await removeProcessDefinition(deleting.id);
      toast.success("已删除");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notifyApiError(err, "删除失败");
    } finally {
      setDeleting(null);
    }
  }
  async function confirmDeploy() {
    if (publishing?.id == null) return;
    const target = publishing;
    const targetId = target.id!;
    try {
      await deployProcessDefinition(targetId);
      toast.success("已发布");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      // 发布强校验失败（HTTP 400 + data:{errors,warnings}）：弹出结构化清单并引导跳转设计器修复。
      const failure = extractProcessValidationFailure(err);
      if (failure && failure.errors.length > 0) {
        setDeployFailure({ process: target, ...failure });
      } else {
        notifyApiError(err, "发布失败");
      }
    } finally {
      setPublishing(null);
    }
  }
  async function confirmStop() {
    if (stopping?.id == null) return;
    try {
      await stopProcessDefinition(stopping.id);
      toast.success("已停用");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notifyApiError(err, "停用失败");
    } finally {
      setStopping(null);
    }
  }

  function reset() {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setCurrent(1);
  }

  const records = page?.records ?? [];
  const total = page?.total ?? 0;

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-page-title font-semibold">流程设计</h1>
        <Button onClick={() => onDesign(null)} size="sm" className="ml-auto">
          <Plus className="h-4 w-4" />
          新增流程
        </Button>
      </div>

      {/* 筛选：分类 tabs（全部 + PROCESS_TYPES 注册表）+ 搜索 */}
      <div className="flex flex-wrap items-center gap-2">
        <Tabs
          value={category}
          onValueChange={(v) => {
            setCategory(v);
            setCurrent(1);
          }}
        >
          <TabsList>
            {/* min-w-20 统一最小宽度：名称长短不一（全部/OA vs 默认分类）时 tab 仍对齐。 */}
            <TabsTrigger value="" className="min-w-20">全部</TabsTrigger>
            {PROCESS_TYPES.map((t) => (
              <TabsTrigger key={t.type} value={t.type} className="min-w-20">
                {t.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative ml-auto">
          <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="搜索流程名称"
            className="h-9 w-56 pl-8"
          />
        </div>
        <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground">
          <RotateCcw className="h-4 w-4" />
          重置
        </Button>
      </div>

      {/* 表格 */}
      <div className="flex-1 min-h-0 overflow-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>名称</TableHead>
              <TableHead className="hidden lg:table-cell">分类</TableHead>
              <TableHead className="hidden lg:table-cell">描述</TableHead>
              <TableHead>版本</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="hidden lg:table-cell">更新时间</TableHead>
              <TableHead className="w-40 text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j} className={j === 1 || j === 2 || j === 5 ? "hidden lg:table-cell" : ""}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="h-40 text-center text-sm text-muted-foreground">
                  {search || category
                    ? "没有匹配的流程，试试调整分类或搜索词"
                    : "还没有流程，点右上角「新增流程」开始"}
                </TableCell>
              </TableRow>
            ) : (
              records.map((p) => {
                const status = p.status ?? "0";
                return (
                  <TableRow key={p.id} className="group">
                    <TableCell className="max-w-64">
                      <div className="truncate text-sm font-medium">{p.processName || "-"}</div>
                      {p.processKey && (
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                          <span title={p.processKey} className="truncate font-mono">
                            {p.processKey}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              navigator.clipboard
                                .writeText(p.processKey!)
                                .then(() => toast.success("已复制流程 Key"))
                                .catch(() => toast.error("复制失败"))
                            }
                            aria-label="复制流程 Key"
                            title="复制流程 Key"
                            className="shrink-0 rounded p-0.5 opacity-60 transition-opacity hover:bg-accent hover:text-foreground hover:opacity-100"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="hidden max-w-40 truncate text-xs text-muted-foreground lg:table-cell">
                      {categoryLabel(p.processCategory)}
                    </TableCell>
                    <TableCell className="hidden max-w-64 truncate text-xs text-muted-foreground lg:table-cell">
                      {p.processDescription || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.version || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS[status]?.variant ?? "secondary"}>
                        {STATUS[status]?.label ?? status}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground lg:table-cell tabular-nums">
                      {p.updateTime || "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                        {/* 查看：全状态可看（只读视图） */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => p.id != null && onView(p.id)}
                          aria-label="查看"
                          title="查看"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {/* 版本历史/回滚：已发布过（非纯新建草稿） */}
                        {(status !== "0" || p.deletable === false) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setVersionsFor(p)}
                            aria-label="版本历史"
                            title="版本历史"
                          >
                            <History className="h-4 w-4" />
                          </Button>
                        )}
                        {/* 编辑：草稿 / 已停用 */}
                        {(status === "0" || status === "-1") && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => p.id != null && onDesign(p.id)}
                            aria-label="编辑"
                            title="编辑"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {/* 删除：仅从未发布过的草稿（按 deletable 判定，缺省兼容旧数据） */}
                        {status === "0" && p.deletable !== false && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleting(p)}
                            aria-label="删除"
                            title="删除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                        {/* 停用：仅已发布 */}
                        {status === "1" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setStopping(p)}
                            aria-label="停用"
                            title="停用"
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        )}
                        {/* 发布：草稿 / 已停用 */}
                        {(status === "0" || status === "-1") && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setPublishing(p)}
                            aria-label="发布"
                            title="发布"
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* 分页 */}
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

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除「{deleting?.processName}」？</AlertDialogTitle>
            <AlertDialogDescription>此操作不可撤销。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!publishing} onOpenChange={(o) => !o && setPublishing(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认发布「{publishing?.processName}」？</AlertDialogTitle>
            <AlertDialogDescription>发布后流程对外可用，发布态不可再编辑。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeploy}>发布</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!stopping} onOpenChange={(o) => !o && setStopping(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认停用「{stopping?.processName}」？</AlertDialogTitle>
            <AlertDialogDescription>停用后流程不可再使用，可重新发布。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={confirmStop}>停用</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ProcessVersionsDialog
        process={versionsFor}
        onOpenChange={(open) => {
          if (!open) setVersionsFor(null);
        }}
        onViewVersion={(id, version) => onView(id, version)}
        onRolledBack={() => setRefreshKey((k) => k + 1)}
      />

      {/* 发布强校验失败弹窗：消费 /deploy 400 的结构化 errors/warnings，一键跳设计器定位修复 */}
      <Dialog open={!!deployFailure} onOpenChange={(o) => !o && setDeployFailure(null)}>
        <DialogContent className="flex max-h-[82vh] flex-col sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              发布校验未通过
              {deployFailure?.process.processName ? ` · ${deployFailure.process.processName}` : ""}
            </DialogTitle>
            <DialogDescription className="flex flex-wrap items-center gap-2 pt-1">
              {deployFailure && deployFailure.errors.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-error/12 px-2 py-0.5 text-xs font-medium text-error">
                  <AlertCircle className="h-3 w-3" />
                  {deployFailure.errors.length} 项错误（阻断发布）
                </span>
              )}
              {deployFailure && deployFailure.warnings.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning">
                  <AlertTriangle className="h-3 w-3" />
                  {deployFailure.warnings.length} 项警告
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          {deployFailure && (
            <div className="min-h-0 flex-1 overflow-y-auto rounded-md border">
              <ProcessValidationIssuesList
                errors={deployFailure.errors}
                warnings={deployFailure.warnings}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeployFailure(null)}>
              关闭
            </Button>
            {deployFailure?.process.id != null && (
              <Button
                onClick={() => {
                  const targetId = deployFailure.process.id!;
                  setDeployFailure(null);
                  onDesign(targetId, { autoValidate: true });
                }}
              >
                <Pencil className="h-4 w-4" />
                前往编辑修复
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

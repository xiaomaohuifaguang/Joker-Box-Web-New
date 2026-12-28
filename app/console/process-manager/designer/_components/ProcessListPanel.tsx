"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  ChevronRight,
  Copy,
  Eye,
  GitBranch,
  History,
  Pencil,
  PencilRuler,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";
import { notifyApiError } from "@/lib/api";
import {
  deployProcessDefinition,
  extractProcessValidationFailure,
  removeProcessDefinition,
  stopProcessDefinition,
} from "@/lib/api/process";
import { useAccess } from "@/hooks/useAccess";
import { useProcessDefinitionPage } from "@/hooks/useProcessDefinitionPage";
import { PERM } from "@/lib/permission-codes";
import { PROCESS_TYPES } from "@/lib/process-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PERMISSION_SCOPE, type ProcessDefinition, type ProcessValidationIssue } from "@/types";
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

// 版本号仅对纯数字（含小数点）补 v 前缀；DRAFT 等非数字占位值原样展示，避免出现 vDRAFT。
function formatVersion(v?: string): string {
  if (!v) return "-";
  return /^\d+(\.\d+)*$/.test(v) ? `v${v}` : v;
}

// 列表操作列次要图标按钮（统一 Tooltip、尺寸与悬停态）。
function RowIconAction({
  icon: Icon,
  label,
  className,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  className?: string;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={className ?? "h-7 w-7 text-muted-foreground hover:text-foreground"}
          onClick={onClick}
          aria-label={label}
        >
          <Icon className="h-4 w-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

// 流程定义列表：方案 C 操作列（双文字钮 + 竖分隔线 + 图标组）+ 名称可点击直进 + Tooltip。
// 操作：草稿/停用=[设计][发布] | 查看 / 历史(曾发布) / 删除(未发布草稿)；已发布=[查看] | 历史 / 停用。
export function ProcessListPanel({
  onDesign,
  onView,
}: {
  onDesign: (id: number | null, opts?: { autoValidate?: boolean }) => void;
  onView: (id: number, version?: string) => void;
}) {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.process.definition.add);
  const canSave = hasPerm(PERM.process.definition.save);
  const canDeploy = hasPerm(PERM.process.definition.deploy);
  const canToggle = hasPerm(PERM.process.definition.toggle);
  const canDeletePerm = hasPerm(PERM.process.definition.delete);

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
      <ConsolePageHeader
        defaultTitle="流程设计"
        icon={GitBranch}
        defaultSubtitle={`共 ${total.toLocaleString()} 条流程定义 · 支持版本回滚与发布预校验`}
        actions={
          canAdd ? (
            <Button onClick={() => onDesign(null)} size="sm" className="h-8">
              <Plus className="size-3.5" />
              新增流程
            </Button>
          ) : undefined
        }
      />

      <ConsoleTableCard
        toolbar={
          <>
            <Tabs
              value={category}
              onValueChange={(v) => {
                setCategory(v);
                setCurrent(1);
              }}
            >
              <TabsList className="h-8">
                {/* min-w-16 统一最小宽度：名称长短不一时 tab 仍对齐。 */}
                <TabsTrigger value="" className="h-6 min-w-16 text-xs">全部</TabsTrigger>
                {PROCESS_TYPES.map((t) => (
                  <TabsTrigger key={t.type} value={t.type} className="h-6 min-w-16 text-xs">
                    {t.name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className="relative ml-auto">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="搜索流程名称"
                className="h-8 w-56 bg-background/60 pl-8 text-xs focus-visible:bg-surface"
              />
            </div>
            <Button variant="ghost" size="sm" onClick={reset} className="h-8 text-xs text-muted-foreground">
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
        <TooltipProvider delayDuration={220}>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>名称</TableHead>
                <TableHead className="hidden lg:table-cell">分类</TableHead>
                <TableHead className="hidden xl:table-cell">描述</TableHead>
                <TableHead>版本</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="hidden lg:table-cell">更新时间</TableHead>
                <TableHead className="w-56 text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell
                        key={j}
                        className={
                          j === 2
                            ? "hidden xl:table-cell"
                            : j === 1 || j === 5
                              ? "hidden lg:table-cell"
                              : ""
                        }
                      >
                        <Skeleton className="h-6 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : records.length === 0 ? (
                <TableEmptyRow
                  colSpan={7}
                  title={search || category ? "没有匹配的流程" : "还没有流程"}
                  description={
                    search || category
                      ? "试试调整分类或搜索词。"
                      : canAdd
                        ? "点右上角「新增流程」开始设计。"
                        : "当前暂无流程定义。"
                  }
                />
              ) : (
                records.map((p) => {
                  const status = p.status ?? "0";
                  const isPublished = status === "1";
                  const canEdit = status === "0" || status === "-1";
                  const canDesign = canEdit && canSave;
                  const showDeploy = canEdit && canDeploy;
                  const hasHistory = status !== "0" || p.deletable === false;
                  const showStop = isPublished && canToggle;
                  const showDelete = status === "0" && p.deletable !== false && canDeletePerm;
                  const hasRightIcons = canDesign || hasHistory || showStop || showDelete;
                  return (
                    <TableRow key={p.id} className="group">
                      <TableCell className="max-w-64">
                        <button
                          type="button"
                          onClick={() => {
                            if (p.id == null) return;
                            if (canDesign) onDesign(p.id);
                            else onView(p.id);
                          }}
                          className="group/name inline-flex max-w-full items-center gap-1 text-left text-sm font-medium transition-colors hover:text-brand"
                        >
                          <span className="truncate">{p.processName || "-"}</span>
                          <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover/name:translate-x-0.5 group-hover/name:text-brand" />
                        </button>
                        {p.processKey && (
                          <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            <span title={p.processKey} className="truncate font-mono">
                              {p.processKey}
                            </span>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigator.clipboard
                                      .writeText(p.processKey!)
                                      .then(() => toast.success("已复制流程 Key"))
                                      .catch(() => toast.error("复制失败"))
                                  }
                                  aria-label="复制流程 Key"
                                  className="shrink-0 rounded p-0.5 text-muted-foreground/80 transition-colors hover:bg-accent hover:text-foreground"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent side="top">复制流程 Key</TooltipContent>
                            </Tooltip>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="hidden max-w-36 truncate text-xs text-muted-foreground lg:table-cell">
                        {categoryLabel(p.processCategory)}
                      </TableCell>
                      <TableCell className="hidden max-w-64 truncate text-xs text-muted-foreground xl:table-cell">
                        {p.processDescription || "-"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {formatVersion(p.version)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS[status]?.variant ?? "secondary"}>
                          {STATUS[status]?.label ?? status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden text-xs tabular-nums text-muted-foreground lg:table-cell">
                        {p.updateTime || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="flex items-center gap-1">
                            {canDesign ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 shrink-0 gap-1 border-brand/30 bg-brand/5 px-2.5 text-xs font-medium text-brand hover:border-brand/50 hover:bg-brand/12 hover:text-brand"
                                onClick={() => p.id != null && onDesign(p.id)}
                              >
                                <PencilRuler className="size-3.5" />
                                设计
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 shrink-0 gap-1 border-brand/30 bg-brand/5 px-2.5 text-xs font-medium text-brand hover:border-brand/50 hover:bg-brand/12 hover:text-brand"
                                onClick={() => p.id != null && onView(p.id)}
                              >
                                <Eye className="size-3.5" />
                                查看
                              </Button>
                            )}
                            {showDeploy && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 shrink-0 gap-1 px-2.5 text-xs hover:border-success/50 hover:bg-success/10 hover:text-success"
                                onClick={() => setPublishing(p)}
                              >
                                <Send className="size-3.5" />
                                发布
                              </Button>
                            )}
                          </div>
                          {hasRightIcons && (
                            <>
                              <span className="h-4 w-px bg-border/80" aria-hidden />
                              <div className="flex items-center gap-0.5">
                                {canDesign && (
                                  <RowIconAction
                                    icon={Eye}
                                    label="只读查看"
                                    onClick={() => p.id != null && onView(p.id)}
                                  />
                                )}
                                {hasHistory && (
                                  <RowIconAction
                                    icon={History}
                                    label="版本历史"
                                    onClick={() => setVersionsFor(p)}
                                  />
                                )}
                                {showStop && (
                                  <RowIconAction
                                    icon={Ban}
                                    label="停用流程"
                                    className="h-7 w-7 text-muted-foreground hover:text-warning"
                                    onClick={() => setStopping(p)}
                                  />
                                )}
                                {showDelete && (
                                  <RowIconAction
                                    icon={Trash2}
                                    label="删除流程"
                                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                    onClick={() => setDeleting(p)}
                                  />
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TooltipProvider>
      </ConsoleTableCard>

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`确认删除「${deleting?.processName ?? ""}」？`}
        description="删除后该流程定义将无法恢复。"
        onConfirm={confirmDelete}
      />

      <ObsidianConfirmDialog
        open={!!publishing}
        onOpenChange={(o) => !o && setPublishing(null)}
        icon={Send}
        destructive={false}
        title={`确认发布「${publishing?.processName ?? ""}」？`}
        subtitle="发布后生成对外可用版本"
        description="发布后流程对外可用，发布态不可再编辑。"
        confirmLabel="发布"
        onConfirm={confirmDeploy}
      />

      <ObsidianConfirmDialog
        open={!!stopping}
        onOpenChange={(o) => !o && setStopping(null)}
        icon={Ban}
        title={`确认停用「${stopping?.processName ?? ""}」？`}
        subtitle="可随时重新发布恢复"
        description="停用后流程不可再使用，可重新发布。"
        confirmLabel="停用"
        onConfirm={confirmStop}
      />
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
        <ObsidianDialogContent
          icon={AlertCircle}
          title={
            `发布校验未通过${deployFailure?.process.processName ? ` · ${deployFailure.process.processName}` : ""}`
          }
          description="请先修复阻断性错误后再重新发布"
          className="max-h-[82vh] sm:max-w-xl"
          bodyClassName="flex flex-col gap-3 overflow-y-auto"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setDeployFailure(null)}>
                关闭
              </Button>
              {canSave && deployFailure?.process.id != null && (
                <Button
                  size="sm"
                  onClick={() => {
                    const targetId = deployFailure.process.id!;
                    setDeployFailure(null);
                    onDesign(targetId, { autoValidate: true });
                  }}
                >
                  <Pencil className="size-3.5" />
                  前往编辑修复
                </Button>
              )}
            </>
          }
        >
          {deployFailure && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {deployFailure.errors.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-error/12 px-2 py-0.5 text-xs font-medium text-error">
                    <AlertCircle className="h-3 w-3" />
                    {deployFailure.errors.length} 项错误（阻断发布）
                  </span>
                )}
                {deployFailure.warnings.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning">
                    <AlertTriangle className="h-3 w-3" />
                    {deployFailure.warnings.length} 项警告
                  </span>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-border/70">
                <ProcessValidationIssuesList
                  errors={deployFailure.errors}
                  warnings={deployFailure.warnings}
                />
              </div>
            </>
          )}
        </ObsidianDialogContent>
      </Dialog>
    </div>
  );
}

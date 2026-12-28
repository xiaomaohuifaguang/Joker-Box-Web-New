"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Ban, Eye, FileSpreadsheet, Link2, Pencil, Plus, RotateCcw, Search, Send, Trash2 } from "lucide-react";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { useAccess } from "@/hooks/useAccess";
import { deployDynamicForm, removeDynamicForm, stopDynamicForm } from "@/lib/api/dynamicForm";
import { notifyApiError } from "@/lib/api";
import { PERM } from "@/lib/permission-codes";
import { useDynamicFormPage } from "@/hooks/useDynamicFormPage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PERMISSION_SCOPE, type DynamicForm } from "@/types";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

const STATUS: Record<string, { label: string; variant: "success" | "secondary" | "outline" }> = {
  "0": { label: "草稿", variant: "secondary" },
  "1": { label: "已发布", variant: "success" },
  "-1": { label: "停用", variant: "outline" },
};

// 复制文本到剪贴板（优先 Clipboard API，非 HTTPS 内网环境回退 execCommand）。
async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    const ok = document.execCommand("copy");
    if (!ok) throw new Error("copy failed");
  } finally {
    document.body.removeChild(textarea);
  }
}

// 表单模板列表：标题 + 搜索 + 表格 + 分页。布局对齐其它后台页（h1 + flex h-full flex-col gap-4）。
// 操作列按状态开放：草稿=编辑/删除/发布；已发布=查看/复制填表链接/停用；停用=编辑/发布。
export function FormListPanel({
  onDesign,
  onView,
}: {
  onDesign: (id: string | null) => void;
  onView: (form: DynamicForm) => void;
}) {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.form.design.add);
  const canEdit = hasPerm(PERM.form.design.edit);
  const canDeploy = hasPerm(PERM.form.design.deploy);
  const canToggle = hasPerm(PERM.form.design.toggle);
  const canDelete = hasPerm(PERM.form.design.delete);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const [deleting, setDeleting] = useState<DynamicForm | null>(null);
  const [publishing, setPublishing] = useState<DynamicForm | null>(null);
  const [stopping, setStopping] = useState<DynamicForm | null>(null);
  const { page, loading } = useDynamicFormPage({ search, current, size, refreshKey });

  // 搜索防抖。
  useEffect(() => {
    if (searchInput === search) return;
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, search]);

  async function confirmDelete() {
    if (!deleting?.id) return;
    try {
      await removeDynamicForm(deleting.id);
      toast.success("已删除");
      setDeleting(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  async function confirmDeploy() {
    if (!publishing?.id) return;
    try {
      await deployDynamicForm(publishing.id);
      toast.success("已发布");
      setPublishing(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notifyApiError(err, "发布失败");
    }
  }

  async function confirmStop() {
    if (!stopping?.id) return;
    try {
      await stopDynamicForm(stopping.id);
      toast.success("已停用");
      setStopping(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notifyApiError(err, "停用失败");
    }
  }

  async function copyFillLink(f: DynamicForm) {
    if (!f.id) return;
    const query = f.version
      ? `formId=${encodeURIComponent(f.id)}&version=${encodeURIComponent(f.version)}`
      : `formId=${encodeURIComponent(f.id)}`;
    const url = `${window.location.origin}/dynamicForm?${query}`;
    try {
      await copyText(url);
      toast.success("已复制填表链接");
    } catch {
      toast.error("复制失败");
    }
  }

  function reset() {
    setSearchInput("");
    setSearch("");
    setCurrent(1);
  }

  const records = page?.records ?? [];
  const total = page?.total ?? 0;

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="表单设计"
        icon={FileSpreadsheet}
        defaultSubtitle={`共 ${total.toLocaleString()} 套表单定义 · 支持版本发布与链接分发`}
        actions={
          canAdd ? (
            <Button onClick={() => onDesign(null)} size="sm" className="h-8">
              <Plus className="size-3.5" />
              新增表单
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
                placeholder="搜索表单名称"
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
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>名称</TableHead>
              <TableHead className="hidden lg:table-cell">描述</TableHead>
              <TableHead>版本</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="hidden lg:table-cell">更新时间</TableHead>
              <TableHead className="w-32 text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j} className={j === 1 || j === 4 ? "hidden lg:table-cell" : ""}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow
                colSpan={6}
                title={canAdd ? "还没有表单，点右上角「新增表单」开始" : "暂无表单"}
              />
            ) : (
              records.map((f) => (
                <TableRow key={f.id} className="group">
                  <TableCell className="text-sm font-medium">{f.name}</TableCell>
                  <TableCell className="hidden max-w-64 truncate text-xs text-muted-foreground lg:table-cell">
                    {f.description || "-"}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{f.version || "-"}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS[f.status ?? "0"]?.variant ?? "secondary"}>
                      {STATUS[f.status ?? "0"]?.label ?? f.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground lg:table-cell tabular-nums">
                    {f.updateTime || "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                      {/* 草稿：编辑（无编辑权则查看） / 删除 / 发布 */}
                      {(f.status ?? "0") === "0" && (
                        <>
                          {canEdit ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => f.id && onDesign(f.id)}
                              aria-label="编辑"
                              title="编辑"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => onView(f)}
                              aria-label="查看"
                              title="查看"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => setDeleting(f)}
                              aria-label="删除"
                              title="删除"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                          {canDeploy && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setPublishing(f)}
                              aria-label="发布"
                              title="发布"
                            >
                              <Send className="h-4 w-4" />
                            </Button>
                          )}
                        </>
                      )}
                      {/* 已发布：查看 / 复制填表链接 / 停用 */}
                      {f.status === "1" && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => onView(f)}
                            aria-label="查看"
                            title="查看"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => void copyFillLink(f)}
                            aria-label="复制填表链接"
                            title="复制填表链接"
                          >
                            <Link2 className="h-4 w-4" />
                          </Button>
                          {canToggle && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setStopping(f)}
                              aria-label="停用"
                              title="停用"
                            >
                              <Ban className="h-4 w-4" />
                            </Button>
                          )}
                        </>
                      )}
                      {/* 停用：编辑（无编辑权则查看） / 发布 */}
                      {f.status === "-1" && (
                        <>
                          {canEdit ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => f.id && onDesign(f.id)}
                              aria-label="编辑"
                              title="编辑"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => onView(f)}
                              aria-label="查看"
                              title="查看"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                          {canDeploy && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setPublishing(f)}
                              aria-label="发布"
                              title="发布"
                            >
                              <Send className="h-4 w-4" />
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </ConsoleTableCard>

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`确认删除「${deleting?.name ?? ""}」？`}
        description="删除后该表单将无法恢复。"
        onConfirm={confirmDelete}
      />

      <ObsidianConfirmDialog
        open={!!publishing}
        onOpenChange={(o) => !o && setPublishing(null)}
        icon={Send}
        destructive={false}
        title={`确认发布「${publishing?.name ?? ""}」？`}
        subtitle="发布后生成对外可用版本"
        description="发布后表单对外可用，发布态不可再编辑。"
        confirmLabel="发布"
        onConfirm={confirmDeploy}
      />

      <ObsidianConfirmDialog
        open={!!stopping}
        onOpenChange={(o) => !o && setStopping(null)}
        icon={Ban}
        title={`确认停用「${stopping?.name ?? ""}」？`}
        subtitle="可随时重新发布恢复"
        description="停用后表单不可再使用，可重新发布。"
        confirmLabel="停用"
        onConfirm={confirmStop}
      />
    </div>
  );
}

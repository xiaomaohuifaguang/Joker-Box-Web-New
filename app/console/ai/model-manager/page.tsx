"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, RotateCcw, Search, Sparkles, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ConsoleTableCard } from "@/components/console/ConsoleTableCard";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { useAccess } from "@/hooks/useAccess";
import { useAiModelPage } from "@/hooks/useAiModelPage";
import { removeAiModel, setDefaultModel, clearDefaultModel } from "@/lib/api/aiModel";
import { notifyApiError } from "@/lib/api";
import { PERM } from "@/lib/permission-codes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AI_MODEL_TYPE_LABELS, PERMISSION_SCOPE, type AiModel, type AiModelType } from "@/types";
import { AiModelFormDialog } from "./_components/AiModelFormDialog";
import { DataPagination } from "@/components/DataPagination";
import { TableEmptyRow } from "@/components/TableEmptyRow";

// 类型 tab：__all=全部（分页不传 type），其余按枚举值筛选。
// Radix ToggleGroup 空串 value 有歧义（点击已选项会回传 ""），故「全部」用哨兵 __all。
type TypeTab = AiModelType | "__all";
const TYPE_TABS: { value: TypeTab; label: string }[] = [
  { value: "__all", label: "全部" },
  { value: "CHAT", label: AI_MODEL_TYPE_LABELS.CHAT },
  { value: "EMBEDDING", label: AI_MODEL_TYPE_LABELS.EMBEDDING },
];

// AI 模型管理：扁平列表 + 分页 + 搜索。CRUD：新增/编辑（AiModelFormDialog，编辑走 info 回填）、
// 删除（AlertDialog 二次确认）。无分组/树。
export default function ModelManagerPage() {
  const { hasPerm } = useAccess(PERMISSION_SCOPE.ADMIN);
  const canAdd = hasPerm(PERM.ai.model.add);
  const canEdit = hasPerm(PERM.ai.model.edit);
  const canDelete = hasPerm(PERM.ai.model.delete);
  const canToggle = hasPerm(PERM.ai.model.toggle);
  const showActions = canToggle || canEdit || canDelete;
  const colSpan = showActions ? 7 : 6;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState<TypeTab>("__all");
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AiModel | null>(null);
  const [deleting, setDeleting] = useState<AiModel | null>(null);
  const [settingDefault, setSettingDefault] = useState<AiModel | null>(null);
  const [clearingDefault, setClearingDefault] = useState<AiModel | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setCurrent(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { page, defaults, loading } = useAiModelPage({
    search,
    type: type === "__all" ? "" : type,
    current,
    size,
    refreshKey,
  });

  // 唯一权威派生：该行是否其类型的默认模型（不存行内冗余标志）。
  function isDefault(r: AiModel): boolean {
    return defaults?.[r.type]?.id === r.id;
  }

  const records = page?.records ?? [];
  const total = page?.total ?? 0;

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(record: AiModel) {
    setEditing(record);
    setFormOpen(true);
  }
  function handleMutated() {
    setRefreshKey((k) => k + 1);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await removeAiModel(deleting.id);
      toast.success("已删除");
      setDeleting(null);
      handleMutated();
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  async function confirmSetDefault() {
    if (!settingDefault) return;
    try {
      await setDefaultModel(settingDefault.type, settingDefault.id);
      toast.success("已设为默认");
      setSettingDefault(null);
      handleMutated();
    } catch (err) {
      notifyApiError(err, "设置默认失败");
    }
  }

  async function confirmClearDefault() {
    if (!clearingDefault) return;
    try {
      await clearDefaultModel(clearingDefault.type);
      toast.success("已解除默认");
      setClearingDefault(null);
      handleMutated();
    } catch (err) {
      notifyApiError(err, "解除默认失败");
    }
  }

  function reset() {
    setSearchInput("");
    setSearch("");
    setType("__all");
    setCurrent(1);
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="模型管理"
        icon={Sparkles}
        defaultSubtitle={`共 ${total.toLocaleString()} 个模型 · 支持设置默认对话/向量模型`}
        actions={
          <>
            <ToggleGroup
              type="single"
              value={type}
              onValueChange={(v) => {
                if (!v) return; // 点击已选项回传 ""，忽略以保持单选
                setType(v as TypeTab);
                setCurrent(1);
              }}
              className="rounded-lg border border-white/15 bg-white/[0.06] p-0.5"
            >
              {TYPE_TABS.map((t) => (
                <ToggleGroupItem
                  key={t.value}
                  value={t.value}
                  className="h-7 px-3 text-xs text-(--ink-muted) hover:bg-white/10 hover:text-(--ink-fg) data-[state=on]:bg-white/16 data-[state=on]:text-(--ink-fg) data-[state=on]:shadow-none"
                >
                  {t.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {canAdd && (
              <Button onClick={openAdd} size="sm" className="h-8">
                <Plus className="size-3.5" />
                新增模型
              </Button>
            )}
          </>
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
                placeholder="搜索名称/模型"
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
              <TableHead>模型</TableHead>
              <TableHead>类型</TableHead>
              <TableHead className="hidden md:table-cell">
                供应商
              </TableHead>
              <TableHead className="hidden md:table-cell">
                渠道
              </TableHead>
              <TableHead className="hidden lg:table-cell">描述</TableHead>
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
                      className={j === 3 || j === 4 ? "hidden md:table-cell" : j === 5 ? "hidden lg:table-cell" : ""}
                    >
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : records.length === 0 ? (
              <TableEmptyRow
                colSpan={colSpan}
                title="暂无模型"
                description={canAdd ? "调整搜索条件，或点右上角新增。" : "调整搜索条件后再试。"}
              />
            ) : (
              records.map((record) => (
                <TableRow key={record.id} className="group">
                  <TableCell className="text-sm font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      {record.name}
                      {isDefault(record) && (
                        <Badge
                          className="gap-1 border text-brand"
                          style={{
                            borderColor:
                              "color-mix(in oklab, var(--brand) 30%, transparent)",
                            backgroundColor:
                              "color-mix(in oklab, var(--brand) 10%, transparent)",
                          }}
                        >
                          <Star className="h-3 w-3 fill-current" />
                          {AI_MODEL_TYPE_LABELS[record.type].replace("模型", "")}
                          默认
                        </Badge>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{record.model}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {AI_MODEL_TYPE_LABELS[record.type] ?? record.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {record.providerName || "-"}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {record.channelName || "-"}
                  </TableCell>
                  <TableCell className="hidden max-w-64 truncate text-xs text-muted-foreground lg:table-cell">
                    {record.description || "-"}
                  </TableCell>
                  {showActions && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                        {canToggle &&
                          (isDefault(record) ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-brand"
                              onClick={() => setClearingDefault(record)}
                              aria-label="解除默认"
                              title="解除默认"
                            >
                              <Star className="h-4 w-4 fill-current" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setSettingDefault(record)}
                              aria-label="设为默认"
                              title="设为默认"
                            >
                              <Star className="h-4 w-4" />
                            </Button>
                          ))}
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

      <AiModelFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSuccess={handleMutated}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`确认删除「${deleting?.name ?? ""}」？`}
        description="删除后该模型配置将无法恢复。"
        onConfirm={confirmDelete}
      />

      <ObsidianConfirmDialog
        open={!!settingDefault}
        onOpenChange={(o) => !o && setSettingDefault(null)}
        icon={Star}
        destructive={false}
        title={`设为${settingDefault ? AI_MODEL_TYPE_LABELS[settingDefault.type] : ""}默认`}
        subtitle="同类型当前默认将被替换"
        description={
          <>
            将「{settingDefault?.name}」设为
            {settingDefault ? AI_MODEL_TYPE_LABELS[settingDefault.type] : ""}
            默认？
          </>
        }
        confirmLabel="设为默认"
        onConfirm={confirmSetDefault}
      />

      <ObsidianConfirmDialog
        open={!!clearingDefault}
        onOpenChange={(o) => !o && setClearingDefault(null)}
        icon={Star}
        destructive={false}
        title={`解除${clearingDefault ? AI_MODEL_TYPE_LABELS[clearingDefault.type] : ""}默认`}
        subtitle="解除后该类型暂无默认模型"
        description={
          <>
            解除「{clearingDefault?.name}」的
            {clearingDefault ? AI_MODEL_TYPE_LABELS[clearingDefault.type] : ""}
            默认？
          </>
        }
        confirmLabel="解除默认"
        onConfirm={confirmClearDefault}
      />
    </div>
  );
}

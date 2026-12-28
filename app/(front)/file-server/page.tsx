"use client";

import { useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpLeft,
  ChevronRight,
  FolderPlus,
  HardDrive,
  LayoutGrid,
  List,
  PanelRight,
  Search,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Container } from "@/components/Container";
import { MenuIcon } from "@/components/menuIcons";
import { RequirePermission } from "@/components/RequirePermission";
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
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAccess } from "@/hooks/useAccess";
import { useActiveMenu } from "@/hooks/useActiveMenu";
import { useFileList } from "@/hooks/useFileList";
import { notifyApiError } from "@/lib/api";
import {
  createFolder,
  deleteFile,
  downloadFile,
  renameFile,
  uploadFile,
} from "@/lib/api/file";
import { PERM } from "@/lib/permission-codes";
import { cn, randomId } from "@/lib/utils";
import { PERMISSION_SCOPE, type FileItem } from "@/types";
import { FileCard } from "./_components/FileCard";
import { FileInspector } from "./_components/FileInspector";
import {
  CATEGORY_OPTIONS,
  formatBytes,
  getCategoryCounts,
  getDirectoryStats,
  getFileCategory,
  type FileCategory,
} from "./_components/fileMeta";
import { FileRow } from "./_components/FileRow";
import { NameDialog } from "./_components/NameDialog";
import {
  UploadQueueBar,
  type UploadTask,
} from "./_components/UploadQueueBar";

type ViewMode = "card" | "list";
type SortKey = "name" | "size" | "time";

// 空白区右键菜单包装：仅当存在上传或新建权限时包裹 ContextMenu，避免渲染空菜单。
function BlankAreaContextMenu({
  canUpload,
  canAdd,
  onUpload,
  onCreateFolder,
  children,
}: {
  canUpload: boolean;
  canAdd: boolean;
  onUpload: () => void;
  onCreateFolder: () => void;
  children: ReactNode;
}) {
  if (!canUpload && !canAdd) return <>{children}</>;
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent>
        {canUpload && (
          <ContextMenuItem onClick={onUpload}>
            <Upload className="size-4" />
            上传文件
          </ContextMenuItem>
        )}
        {canAdd && (
          <ContextMenuItem onClick={onCreateFolder}>
            <FolderPlus className="size-4" />
            新建文件夹
          </ContextMenuItem>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}

// 云盘（方案 C1 · 三栏检视云盘）：
// 导航页，RequirePermission（前台菜单树）守卫；优先带入菜单名称与图标。
// 地址栏 + 类型筛选 + 单击选中/双击打开 + 右侧属性检视栏 + 真实上传队列 + 拖拽上传 + 右键菜单。
export default function FileServerPage() {
  return (
    <RequirePermission>
      <FileServer />
    </RequirePermission>
  );
}

function FileServer() {
  const activeMenu = useActiveMenu(PERMISSION_SCOPE.FRONT);
  const { hasPerm } = useAccess(PERMISSION_SCOPE.FRONT);
  const canUpload = hasPerm(PERM.file.object.upload);
  const canAdd = hasPerm(PERM.file.object.add);
  const canEdit = hasPerm(PERM.file.object.edit);
  const canDelete = hasPerm(PERM.file.object.delete);
  const hasBlankMenu = canUpload || canAdd;

  const menuTitle = activeMenu?.name?.trim() || "码头";
  const menuIcon = activeMenu?.icon;

  const [path, setPath] = useState<{ id: string; name: string }[]>([
    { id: "0", name: "" },
  ]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>("card");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [category, setCategory] = useState<FileCategory>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);

  const [folderOpen, setFolderOpen] = useState(false);
  const [renameItem, setRenameItem] = useState<FileItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<FileItem | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const currentId = path[path.length - 1].id;
  const currentName =
    path.length === 1 ? menuTitle : path[path.length - 1].name;
  const { items, loading } = useFileList(currentId, refreshKey);

  const allItems = items ?? [];
  const counts = getCategoryCounts(allItems);
  const stats = getDirectoryStats(allItems);
  const q = search.trim().toLowerCase();

  // 文件夹始终置顶；组内按当前筛选、搜索、sortKey/sortDir 排序。字段可能为 null，兜底防崩。
  const sorted = [...allItems]
    .filter((item) => {
      if (category !== "all" && getFileCategory(item) !== category) return false;
      if (q && !(item.filename ?? "").toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === "folder" ? -1 : 1;
      let cmp = 0;
      if (sortKey === "name")
        cmp = (a.filename ?? "").localeCompare(b.filename ?? "");
      else if (sortKey === "size") cmp = (a.size ?? 0) - (b.size ?? 0);
      else cmp = (a.updateTime ?? "").localeCompare(b.updateTime ?? "");
      return sortDir === "asc" ? cmp : -cmp;
    });

  const folders = sorted.filter((i) => i.type === "folder");
  const files = sorted.filter((i) => i.type === "file");
  const selectedItem = allItems.find((i) => i.id === selectedId) ?? null;

  function resetViewFilter() {
    setCategory("all");
    setSearch("");
    setSelectedId(null);
  }

  function openFolder(folder: FileItem) {
    setPath((p) => [...p, { id: folder.id, name: folder.filename }]);
    resetViewFilter();
  }

  function navigateTo(i: number) {
    if (i === path.length - 1) return;
    setPath((p) => p.slice(0, i + 1));
    resetViewFilter();
  }

  function goUp() {
    if (path.length <= 1) return;
    setPath((p) => p.slice(0, -1));
    resetViewFilter();
  }

  function refresh() {
    setRefreshKey((k) => k + 1);
  }

  async function uploadFiles(list: File[]) {
    if (!list.length) return;
    const queued: UploadTask[] = list.map((f) => ({
      id: randomId(),
      name: f.name,
      size: f.size,
      status: "pending",
    }));
    setUploadTasks(queued);
    setUploading(true);
    let ok = 0;
    let fail = 0;
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      const taskId = queued[i].id;
      setUploadTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: "uploading" } : t)),
      );
      try {
        await uploadFile(f, currentId);
        ok++;
        setUploadTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, status: "done" } : t)),
        );
      } catch {
        fail++;
        setUploadTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, status: "error" } : t)),
        );
      }
    }
    setUploading(false);
    refresh();
    if (fail === 0) toast.success(`已上传 ${ok} 个文件`);
    else toast.error(`上传完成：成功 ${ok}，失败 ${fail}`);
  }

  function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    void uploadFiles(Array.from(e.target.files ?? []));
    e.target.value = "";
  }

  function handleDragOver(e: DragEvent) {
    if (!canUpload) return;
    e.preventDefault();
    if (!dragOver) setDragOver(true);
  }

  function handleDragLeave(e: DragEvent) {
    if (!canUpload) return;
    // 只在离开容器（而非进入子元素）时收起浮层
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragOver(false);
    }
  }

  function handleDrop(e: DragEvent) {
    if (!canUpload) return;
    e.preventDefault();
    setDragOver(false);
    void uploadFiles(Array.from(e.dataTransfer.files ?? []));
  }

  async function doCreateFolder(name: string) {
    await createFolder(currentId, name);
    toast.success("文件夹已创建");
    refresh();
  }

  async function doRename(name: string) {
    if (!renameItem) return;
    await renameFile(renameItem.id, name);
    toast.success("已重命名");
    refresh();
  }

  async function doDelete() {
    if (!deleteItem) return;
    try {
      await deleteFile(deleteItem.id);
      toast.success("已删除");
      if (selectedId === deleteItem.id) setSelectedId(null);
      setDeleteItem(null);
      refresh();
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  async function handleDownload(item: FileItem) {
    try {
      await downloadFile(item.id, item.filename);
    } catch (err) {
      notifyApiError(err, "下载失败");
    }
  }

  const itemHandlers = (item: FileItem) => ({
    selected: selectedId === item.id,
    canRename: canEdit,
    canDelete,
    onSelect: () => setSelectedId(item.id),
    onOpen: () => openFolder(item),
    onRename: () => setRenameItem(item),
    onDelete: () => setDeleteItem(item),
    onDownload: () => handleDownload(item),
  });

  const hasActiveFilter = category !== "all" || q.length > 0;

  return (
    <Container className="max-w-[1440px] flex-1 py-6 md:py-8">
      <h1 className="sr-only">{menuTitle}</h1>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-sm">
        {/* 顶栏：返回上级 + 地址栏 + 搜索 + 主操作 */}
        <header className="flex flex-wrap items-center gap-2.5 border-b border-border/75 bg-background/70 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8 shrink-0 rounded-lg bg-background"
              disabled={path.length <= 1}
              onClick={goUp}
              title="返回上一级"
              aria-label="返回上一级"
            >
              <ArrowUpLeft className="size-4" />
            </Button>

            <nav
              aria-label="当前路径"
              className="flex h-8 min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-lg border border-border/70 bg-background px-2.5 text-xs"
            >
              {menuIcon ? (
                <MenuIcon name={menuIcon} className="size-3.5 shrink-0 text-brand" />
              ) : (
                <HardDrive className="size-3.5 shrink-0 text-brand" />
              )}
              {path.map((seg, i) => {
                const label = i === 0 ? menuTitle : seg.name;
                const last = i === path.length - 1;
                return (
                  <span
                    key={seg.id}
                    className="inline-flex shrink-0 items-center gap-1"
                  >
                    {i > 0 && (
                      <ChevronRight className="size-3.5 text-muted-foreground/55" />
                    )}
                    <button
                      type="button"
                      onClick={() => navigateTo(i)}
                      className={cn(
                        "rounded px-1.5 py-0.5 transition-colors",
                        last
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      {label}
                    </button>
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索当前目录…"
                className="h-8 w-44 rounded-lg border border-border/70 bg-background pr-7 pl-8 text-xs outline-none focus:border-brand/55"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="清空搜索"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            {canUpload && (
              <input
                ref={uploadInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleUpload}
              />
            )}
            {canAdd && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-lg bg-background px-3 text-xs"
                onClick={() => setFolderOpen(true)}
              >
                <FolderPlus className="size-3.5" />
                新建文件夹
              </Button>
            )}
            {canUpload && (
              <Button
                type="button"
                size="sm"
                className="h-8 rounded-lg px-3.5 text-xs"
                onClick={() => uploadInputRef.current?.click()}
                disabled={uploading}
              >
                <Upload className="size-3.5" />
                {uploading ? "上传中…" : "上传文件"}
              </Button>
            )}
          </div>
        </header>

        {/* 二级工具条：类型筛选胶囊 + 排序 + 视图切换 + 检视栏开关 */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/65 bg-surface px-4 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {CATEGORY_OPTIONS.filter(
              (opt) => opt.id === "all" || counts[opt.id] > 0,
            ).map((opt) => {
              const active = category === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] transition-colors",
                    active
                      ? "bg-brand/14 font-medium text-foreground ring-1 ring-brand/30"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <span>{opt.label}</span>
                  <span className="text-[10px] opacity-70 tabular-nums">
                    {counts[opt.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <Select
              value={sortKey}
              onValueChange={(v) => setSortKey(v as SortKey)}
            >
              <SelectTrigger className="h-7 w-28 rounded-lg bg-background text-[11px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                <SelectItem value="name" className="text-xs">
                  名称
                </SelectItem>
                <SelectItem value="size" className="text-xs">
                  大小
                </SelectItem>
                <SelectItem value="time" className="text-xs">
                  修改时间
                </SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-7 rounded-lg bg-background"
              onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
              title={sortDir === "asc" ? "当前升序" : "当前降序"}
              aria-label="切换排序方向"
            >
              {sortDir === "asc" ? (
                <ArrowUp className="size-3.5" />
              ) : (
                <ArrowDown className="size-3.5" />
              )}
            </Button>

            <div className="inline-flex h-7 items-center divide-x divide-border/70 overflow-hidden rounded-lg border border-border/70 bg-background">
              <button
                type="button"
                onClick={() => setViewMode("card")}
                aria-label="卡片视图"
                title="卡片视图"
                className={cn(
                  "flex h-full w-7 items-center justify-center transition-colors",
                  viewMode === "card"
                    ? "bg-brand/12 text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="列表视图"
                title="列表视图"
                className={cn(
                  "flex h-full w-7 items-center justify-center transition-colors",
                  viewMode === "list"
                    ? "bg-brand/12 text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="size-3.5" />
              </button>
            </div>

            <Button
              type="button"
              variant={inspectorOpen ? "secondary" : "outline"}
              size="icon"
              className={cn(
                "hidden size-7 rounded-lg lg:inline-flex",
                inspectorOpen
                  ? "bg-brand/12 text-foreground hover:bg-brand/18"
                  : "bg-background",
              )}
              onClick={() => setInspectorOpen((v) => !v)}
              title={inspectorOpen ? "收起详情面板" : "展开详情面板"}
              aria-label="切换详情面板"
            >
              <PanelRight className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* 主体：文件区（右键菜单 + 拖拽上传） + 右侧属性检视栏 */}
        <div className="relative flex min-h-[46vh] bg-background/40">
          <BlankAreaContextMenu
            canUpload={canUpload}
            canAdd={canAdd}
            onUpload={() => uploadInputRef.current?.click()}
            onCreateFolder={() => setFolderOpen(true)}
          >
            <div
              className="relative min-w-0 flex-1 overflow-y-auto p-4"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={(e) => {
                if (e.target === e.currentTarget) setSelectedId(null);
              }}
            >
              {loading ? (
                viewMode === "card" ? (
                  <div
                    className={cn(
                      "grid grid-cols-1 gap-2.5 sm:grid-cols-2",
                      inspectorOpen
                        ? "xl:grid-cols-3"
                        : "lg:grid-cols-3 xl:grid-cols-4",
                    )}
                  >
                    {Array.from({ length: 9 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-xl" />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full rounded-lg" />
                    ))}
                  </div>
                )
              ) : allItems.length === 0 ? (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                  <p className="font-medium text-foreground/85">空空如也</p>
                  <p className="text-xs">
                    {hasBlankMenu
                      ? "上传文件、新建文件夹，或直接把文件拖到这里。"
                      : "当前目录暂无文件。"}
                  </p>
                  {hasBlankMenu && (
                    <div className="mt-2 flex items-center gap-2">
                      {canUpload && (
                        <Button
                          type="button"
                          size="sm"
                          className="h-8 rounded-lg text-xs"
                          onClick={() => uploadInputRef.current?.click()}
                        >
                          <Upload className="size-3.5" />
                          上传文件
                        </Button>
                      )}
                      {canAdd && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-lg bg-surface text-xs"
                          onClick={() => setFolderOpen(true)}
                        >
                          <FolderPlus className="size-3.5" />
                          新建文件夹
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ) : sorted.length === 0 && hasActiveFilter ? (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-2 text-center text-xs text-muted-foreground">
                  <p className="text-sm font-medium text-foreground/85">
                    没有匹配的文件
                  </p>
                  <p>试试切换类型筛选或清空搜索关键词。</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2 h-8 rounded-lg bg-surface text-xs"
                    onClick={resetViewFilter}
                  >
                    清空筛选
                  </Button>
                </div>
              ) : viewMode === "card" ? (
                <div
                  className="space-y-5"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setSelectedId(null);
                  }}
                >
                  {folders.length > 0 && (
                    <section className="space-y-2">
                      <div className="flex items-center justify-between px-0.5 text-[11px] font-medium text-muted-foreground">
                        <span>文件夹（单击选中 · 双击打开）</span>
                        <span className="tabular-nums">{folders.length}</span>
                      </div>
                      <div
                        className={cn(
                          "grid grid-cols-1 gap-2.5 sm:grid-cols-2",
                          inspectorOpen
                            ? "xl:grid-cols-3"
                            : "lg:grid-cols-3 xl:grid-cols-4",
                        )}
                      >
                        {folders.map((folder) => (
                          <FileCard
                            key={folder.id}
                            item={folder}
                            {...itemHandlers(folder)}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {files.length > 0 && (
                    <section className="space-y-2">
                      <div className="flex items-center justify-between px-0.5 text-[11px] font-medium text-muted-foreground">
                        <span>文件（单击选中 · 双击下载）</span>
                        <span className="tabular-nums">{files.length}</span>
                      </div>
                      <div
                        className={cn(
                          "grid grid-cols-1 gap-2.5 sm:grid-cols-2",
                          inspectorOpen
                            ? "xl:grid-cols-3"
                            : "lg:grid-cols-3 xl:grid-cols-4",
                        )}
                      >
                        {files.map((file) => (
                          <FileCard
                            key={file.id}
                            item={file}
                            {...itemHandlers(file)}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-border/70 bg-surface">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-background/55 hover:bg-background/55">
                        <TableHead className="pl-4">名称</TableHead>
                        <TableHead className="w-24">类型</TableHead>
                        <TableHead className="w-24">大小</TableHead>
                        <TableHead className="w-40">修改时间</TableHead>
                        <TableHead className="w-28 pr-4 text-right">
                          操作
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sorted.map((item) => (
                        <FileRow
                          key={item.id}
                          item={item}
                          {...itemHandlers(item)}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* 拖拽上传浮层 */}
              {canUpload && dragOver && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center border-2 border-dashed border-brand bg-background/75 backdrop-blur-sm">
                  <div className="flex flex-col items-center gap-2 text-brand">
                    <span className="flex size-14 items-center justify-center rounded-2xl bg-brand/12">
                      <Upload className="size-7" />
                    </span>
                    <p className="font-brand text-lg font-semibold text-foreground">
                      释放以上传到「{currentName}」
                    </p>
                  </div>
                </div>
              )}
            </div>
          </BlankAreaContextMenu>

          {inspectorOpen && (
            <FileInspector
              selectedItem={selectedItem}
              currentName={currentName}
              stats={stats}
              canRename={canEdit}
              canDelete={canDelete}
              onOpen={openFolder}
              onDownload={handleDownload}
              onRename={setRenameItem}
              onDelete={setDeleteItem}
            />
          )}
        </div>

        {/* 真实上传队列条 */}
        <UploadQueueBar
          tasks={uploadTasks}
          onClose={() => setUploadTasks([])}
        />

        {/* 底部状态条 */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-background/60 px-4 py-2 text-[11px] text-muted-foreground">
          <span className="tabular-nums">
            {stats.folderCount} 个文件夹 · {stats.fileCount} 个文件 · 共{" "}
            {formatBytes(stats.totalBytes)}
          </span>
          <span>
            {canUpload
              ? "支持拖拽文件投递上传 · 右键菜单快捷操作"
              : "双击打开文件夹或下载文件"}
          </span>
        </footer>
      </div>

      {/* 新建文件夹 */}
      <NameDialog
        open={folderOpen}
        onOpenChange={setFolderOpen}
        title="新建文件夹"
        initialValue=""
        confirmText="创建"
        onConfirm={doCreateFolder}
      />
      {/* 重命名 */}
      <NameDialog
        open={!!renameItem}
        onOpenChange={(o) => !o && setRenameItem(null)}
        title="重命名"
        initialValue={renameItem?.filename ?? ""}
        confirmText="保存"
        onConfirm={doRename}
      />

      {/* 删除确认 */}
      <AlertDialog
        open={!!deleteItem}
        onOpenChange={(o) => !o && setDeleteItem(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除？</AlertDialogTitle>
            <AlertDialogDescription>
              将删除「{deleteItem?.filename}」
              {deleteItem?.type === "folder" ? "（仅支持删除空文件夹）" : ""}
              ，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Container>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Layers } from "lucide-react";
import { toast } from "sonner";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { addMenu, getMenuApiPathTree, saveMenuWithApi } from "@/lib/api/menuManage";
import { notifyApiError } from "@/lib/api";
import { apiPathKey, menuTypeLabel } from "@/types";
import type { MenuApiPathServer, MenuNode } from "@/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IconPicker } from "./IconPicker";
import { ApiPathBindingTree } from "@/components/ApiPathBindingTree";
import { buildApiPathSaveTree } from "@/lib/apiPathTree";

type MenuEditTab = "basic" | "api";

// 扁平化菜单树为 Select 选项（全角空格缩进表示层级），excludeIds 中的节点及其子树跳过。
function flattenMenuOptions(
  nodes: MenuNode[],
  depth = 0,
  acc: { id: number; label: string }[] = [],
  excludeIds: Set<number> = new Set(),
): { id: number; label: string }[] {
  for (const n of nodes) {
    if (excludeIds.has(n.id)) continue;
    acc.push({ id: n.id, label: `${"　".repeat(depth)}${n.name}` });
    if (n.children?.length)
      flattenMenuOptions(n.children, depth + 1, acc, excludeIds);
  }
  return acc;
}

// 收集 node 子树所有 id（含自身），用于编辑时排除自身及子孙作为父级（防环）。
function collectSubtreeIds(node: MenuNode, acc = new Set<number>()): Set<number> {
  acc.add(node.id);
  if (node.children) for (const c of node.children) collectSubtreeIds(c, acc);
  return acc;
}

function findNode(nodes: MenuNode[], id: number): MenuNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children?.length) {
      const r = findNode(n.children, id);
      if (r) return r;
    }
  }
  return null;
}

// 新增 sort 默认值（从 1 排，追加到末尾 = 同级数量 + 1）：parentId 非真实节点 id（-1 根标记）取顶级数。
function nextSort(nodes: MenuNode[], parentId: number): number {
  if (parentId < 0) return nodes.length + 1;
  return (findNode(nodes, parentId)?.children?.length ?? 0) + 1;
}

// 由选中集合 + api 树构建保存回传的 apiPathTree：见 lib/apiPathTree.ts buildApiPathSaveTree。

type FormState = {
  name: string;
  path: string;
  parentId: number;
  icon: string;
  sort: number;
  whiteList: string;
  description: string;
};

const EMPTY: FormState = {
  name: "",
  path: "",
  parentId: -1,
  icon: "",
  sort: 0,
  whiteList: "0",
  description: "",
};

// 新增 / 编辑菜单。editing 非 null 时为编辑（加载并保存 api 绑定）。
// 新增走 /menu/add（仅字段，菜单尚不存在无法绑定）；编辑走 /menu/save（字段 + 绑定）。
export function MenuFormDialog({
  open,
  onOpenChange,
  menuType,
  tree,
  editing,
  defaultParentId,
  defaultSort,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  menuType: number;
  tree: MenuNode[];
  editing: MenuNode | null;
  defaultParentId: number;
  defaultSort: number;
  onSuccess: () => void;
}) {
  const isEdit = !!editing;
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [apiTree, setApiTree] = useState<MenuApiPathServer[] | null>(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [initialSelected, setInitialSelected] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<MenuEditTab>("basic");

  // 打开/换菜单时回填字段 + 重置 api 绑定状态（render 期内条件 setState，避免 effect 内 sync setState）。
  const editingId = editing?.id ?? null;
  const [prev, setPrev] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: null,
  });
  if (prev.open !== open || prev.id !== editingId) {
    setPrev({ open, id: editingId });
    if (open) {
      setTab("basic");
      setForm(
        editing
          ? {
              name: editing.name,
              path: editing.path,
              parentId: editing.parentId < 0 ? menuType : editing.parentId,
              icon: editing.icon,
              sort: editing.sort,
              whiteList: editing.whiteList,
              description: editing.description ?? "",
            }
          : { ...EMPTY, parentId: defaultParentId, sort: defaultSort },
      );
      if (editing) {
        setApiLoading(true);
        setApiTree(null);
        setSelected(new Set());
        setInitialSelected(new Set());
      } else {
        setApiTree(null);
        setApiLoading(false);
        setSelected(new Set());
        setInitialSelected(new Set());
      }
    }
  }

  // 编辑时加载关联 api 树 + 初始化选中（roleBind=true）。effect 内只在异步回调 setState。
  useEffect(() => {
    if (!open || !editing) return;
    let cancelled = false;
    getMenuApiPathTree(String(editing.id))
      .then((t) => {
        if (cancelled) return;
        setApiTree(t);
        const init = new Set<string>();
        for (const svc of t)
          for (const grp of svc.groups)
            for (const ap of grp.apiPaths)
              if (ap.roleBind) init.add(apiPathKey(ap.server, ap.path));
        setSelected(init);
        setInitialSelected(new Set(init));
      })
      .catch(() => {
        if (!cancelled) setApiTree([]);
      })
      .finally(() => {
        if (!cancelled) setApiLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, editing]);

  const excludeIds = isEdit && editing ? collectSubtreeIds(editing) : new Set<number>();
  const parentOptions = flattenMenuOptions(tree, 0, [], excludeIds);
  const typeLabel = menuTypeLabel(menuType);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    const name = form.name.trim();
    const path = form.path.trim();
    if (!name) {
      setTab("basic");
      toast.error("请输入菜单名称");
      return;
    }
    if (!path) {
      setTab("basic");
      toast.error("请输入路径");
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        await saveMenuWithApi({
          menu: {
            id: editing.id,
            parentId: form.parentId,
            path,
            name,
            icon: form.icon,
            sort: form.sort,
            menuType,
            whiteList: form.whiteList,
            description: form.description.trim() || undefined,
          },
          apiPathTree: buildApiPathSaveTree(apiTree ?? [], selected),
        });
        toast.success("已保存");
      } else {
        await addMenu({
          parentId: form.parentId,
          path,
          name,
          icon: form.icon,
          sort: form.sort,
          menuType,
          whiteList: form.whiteList,
          description: form.description.trim() || undefined,
        });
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
        icon={Layers}
        title={isEdit ? "编辑菜单" : "新增菜单"}
        description={isEdit ? "修改菜单信息与关联 API。" : "新建一个菜单。"}
        className={isEdit ? "sm:max-w-5xl" : "sm:max-w-lg"}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button size="sm" onClick={submit} disabled={busy}>
              {busy ? "保存中…" : "保存"}
            </Button>
          </>
        }
      >

        {isEdit && editing ? (
          <div className="py-1">
            <Tabs value={tab} onValueChange={(v) => setTab(v as MenuEditTab)}>
              <TabsList>
                <TabsTrigger value="basic">基本信息</TabsTrigger>
                <TabsTrigger value="api">
                  关联 api
                  <span className="ml-1 font-mono text-xs text-muted-foreground">
                    {selected.size}
                  </span>
                </TabsTrigger>
              </TabsList>

              <div className="mt-3 h-[58vh] min-h-[380px] max-h-[620px]">
                {/* 基本信息：不设 overflow-hidden，避免 IconPicker 内联下拉面板被裁剪 */}
                <TabsContent
                  value="basic"
                  forceMount
                  className="mt-0 h-full data-[state=inactive]:hidden"
                >
                  <div className="grid max-w-3xl grid-cols-1 gap-x-8 gap-y-4 pt-2 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label className="text-sm text-muted-foreground">
                        菜单名称
                      </Label>
                      <Input
                        value={form.name}
                        onChange={(e) => set("name", e.target.value)}
                        placeholder="如 机构管理"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label className="text-sm text-muted-foreground">
                        类型
                      </Label>
                      <div className="flex h-9 items-center rounded-md border bg-muted/30 px-3 text-sm font-medium">
                        {typeLabel}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                      <Label className="text-sm text-muted-foreground">
                        路径
                      </Label>
                      <Input
                        value={form.path}
                        onChange={(e) => set("path", e.target.value)}
                        placeholder="/console/authority/org-manager"
                        className="font-mono text-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label className="text-sm text-muted-foreground">
                        父级菜单
                      </Label>
                      <Select
                        value={String(form.parentId)}
                        onValueChange={(v) => {
                          const pid = Number(v);
                          setForm((f) => ({ ...f, parentId: pid }));
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="选择父级" />
                        </SelectTrigger>
                        <SelectContent position="popper">
                          <SelectItem value={String(menuType)}>
                            （顶级）
                          </SelectItem>
                          {parentOptions.map((o) => (
                            <SelectItem key={o.id} value={String(o.id)}>
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label className="text-sm text-muted-foreground">
                        图标
                      </Label>
                      <IconPicker
                        value={form.icon}
                        onChange={(v) => set("icon", v)}
                        disabled={busy}
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label className="text-sm text-muted-foreground">
                        排序
                      </Label>
                      <Input
                        type="number"
                        value={form.sort}
                        onChange={(e) => set("sort", Number(e.target.value))}
                        className="w-32"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label className="text-sm text-muted-foreground">
                        白名单
                      </Label>
                      <div className="flex h-9 items-center gap-2.5">
                        <Switch
                          checked={form.whiteList === "1"}
                          onCheckedChange={(c) =>
                            set("whiteList", c ? "1" : "0")
                          }
                        />
                        <span className="text-xs text-muted-foreground">
                          白名单菜单无需鉴权（未登录可见）
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                      <Label className="text-sm text-muted-foreground">
                        描述
                      </Label>
                      <Input
                        value={form.description}
                        onChange={(e) => set("description", e.target.value)}
                        placeholder="选填，配置后优先作为页面描述展示"
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* 关联 api：双栏 Master-Detail 绑定树 */}
                <TabsContent
                  value="api"
                  forceMount
                  className="mt-0 h-full data-[state=inactive]:hidden"
                >
                  <ApiPathBindingTree
                    key={editing.id}
                    tree={apiTree}
                    loading={apiLoading}
                    selected={selected}
                    initialSelected={initialSelected}
                    onSelectedChange={setSelected}
                    className="h-full"
                  />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        ) : (
          <div className="grid grid-cols-[72px_1fr] items-center gap-x-4 gap-y-3 py-1">
            <Label className="text-sm text-muted-foreground">类型</Label>
            <span className="text-sm font-medium">{typeLabel}</span>

            <Label className="text-sm text-muted-foreground">菜单名称</Label>
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="如 机构管理"
            />

            <Label className="text-sm text-muted-foreground">路径</Label>
            <Input
              value={form.path}
              onChange={(e) => set("path", e.target.value)}
              placeholder="/console/authority/org-manager"
              className="font-mono text-sm"
            />

            <Label className="text-sm text-muted-foreground">父级菜单</Label>
            <Select
              value={String(form.parentId)}
              onValueChange={(v) => {
                const pid = Number(v);
                // 新增模式下换父级：sort 默认值随新同级数量重算
                setForm((f) => ({
                  ...f,
                  parentId: pid,
                  sort: nextSort(tree, pid),
                }));
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择父级" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value={String(menuType)}>（顶级）</SelectItem>
                {parentOptions.map((o) => (
                  <SelectItem key={o.id} value={String(o.id)}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Label className="text-sm text-muted-foreground">图标</Label>
            <IconPicker
              value={form.icon}
              onChange={(v) => set("icon", v)}
              disabled={busy}
            />

            <Label className="text-sm text-muted-foreground">排序</Label>
            <Input
              type="number"
              value={form.sort}
              onChange={(e) => set("sort", Number(e.target.value))}
              className="w-28"
            />

            <Label className="text-sm text-muted-foreground">白名单</Label>
            <div className="flex items-center gap-2">
              <Switch
                checked={form.whiteList === "1"}
                onCheckedChange={(c) => set("whiteList", c ? "1" : "0")}
              />
              <span className="text-xs text-muted-foreground">
                白名单菜单无需鉴权（未登录可见）
              </span>
            </div>

            <Label className="text-sm text-muted-foreground">描述</Label>
            <Input
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="选填，配置后优先作为页面描述展示"
            />
          </div>
        )}
      </ObsidianDialogContent>
    </Dialog>
  );
}

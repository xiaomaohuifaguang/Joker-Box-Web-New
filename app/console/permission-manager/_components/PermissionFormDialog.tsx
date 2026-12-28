"use client";

import { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { toast } from "sonner";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { ApiPathBindingTree } from "@/components/ApiPathBindingTree";
import {
  addPermission,
  getPermissionApiPathTree,
  getPermissionInfo,
  savePermissionWithApi,
} from "@/lib/api/permission";
import { notifyApiError } from "@/lib/api";
import { buildApiPathSaveTree } from "@/lib/apiPathTree";
import { invalidateAccessCache } from "@/hooks/useAccess";
import {
  ACCESS_MODE_OPTIONS,
  PERMISSION_SCOPE,
  PERMISSION_TYPE_OPTIONS,
  allowedChildTypes,
  apiPathKey,
  canAcceptPermissionChild,
  permissionScopeLabel,
  type AccessMode,
  type ApiPathBindServer,
  type PermissionStatus,
  type PermissionTreeNode,
  type PermissionType,
  type PermissionScope,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { IconPicker } from "./IconPicker";

type EditTab = "basic" | "api";

interface ParentOption {
  id: number;
  label: string;
  type: PermissionType;
}

function flattenParentOptions(
  nodes: PermissionTreeNode[],
  depth = 0,
  acc: ParentOption[] = [],
  excludeIds: Set<number> = new Set(),
): ParentOption[] {
  for (const n of nodes) {
    if (excludeIds.has(n.id) || n.type === "BUTTON") continue;
    acc.push({ id: n.id, label: `${"　".repeat(depth)}${n.name}`, type: n.type });
    if (n.children?.length) {
      flattenParentOptions(n.children, depth + 1, acc, excludeIds);
    }
  }
  return acc;
}

function collectSubtreeIds(
  node: PermissionTreeNode,
  acc = new Set<number>(),
): Set<number> {
  acc.add(node.id);
  if (node.children) for (const c of node.children) collectSubtreeIds(c, acc);
  return acc;
}

function findNode(
  nodes: PermissionTreeNode[],
  id: number,
): PermissionTreeNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children?.length) {
      const r = findNode(n.children, id);
      if (r) return r;
    }
  }
  return null;
}

function nextSort(nodes: PermissionTreeNode[], parentId: number): number {
  if (parentId === 0) return nodes.length + 1;
  return (findNode(nodes, parentId)?.children?.length ?? 0) + 1;
}

// 判断某节点是否可以改为 nextType（必须兼容其所有已有子节点）。
function typeCompatibleWithChildren(
  nextType: PermissionType,
  children: PermissionTreeNode[] | undefined,
): boolean {
  if (!children?.length) return true;
  return children.every((c) => canAcceptPermissionChild(nextType, c.type));
}

type FormState = {
  type: PermissionType;
  name: string;
  code: string;
  path: string;
  activeMenu: string;
  parentId: number;
  icon: string;
  sort: number;
  accessMode: AccessMode;
  status: PermissionStatus;
  description: string;
};

const EMPTY: FormState = {
  type: "MENU",
  name: "",
  code: "",
  path: "",
  activeMenu: "",
  parentId: 0,
  icon: "",
  sort: 1,
  accessMode: "ROLE",
  status: "1",
  description: "",
};

// 新增 / 编辑权限节点（支持 DIR / MENU / ROUTE / BUTTON）。
// - scope=ADMIN 自动隐藏 PUBLIC 策略选项；
// - DIR 不绑定 API；
// - 保存成功后失效对应 scope 的 myAccess 缓存。
export function PermissionFormDialog({
  open,
  onOpenChange,
  scope,
  tree,
  editing,
  defaultParentId,
  defaultSort,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scope: PermissionScope;
  tree: PermissionTreeNode[];
  editing: PermissionTreeNode | null;
  defaultParentId: number;
  defaultSort: number;
  onSuccess: () => void;
}) {
  const isEdit = !!editing;
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState(false);
  const [infoReloadKey, setInfoReloadKey] = useState(0);
  const [apiTree, setApiTree] = useState<ApiPathBindServer[] | null>(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState(false);
  const [apiReloadKey, setApiReloadKey] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [initialSelected, setInitialSelected] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<EditTab>("basic");

  const editingId = editing?.id ?? null;
  const [prev, setPrev] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: null,
  });
  if (prev.open !== open || prev.id !== editingId) {
    setPrev({ open, id: editingId });
    if (open) {
      setTab("basic");
      if (editing) {
        setForm(EMPTY);
        setInfoLoading(true);
        setInfoError(false);
        setApiLoading(editing.type !== "DIR");
        setApiError(false);
        setApiTree(null);
        setSelected(new Set());
        setInitialSelected(new Set());
      } else {
        const parentType =
          defaultParentId > 0
            ? (findNode(tree, defaultParentId)?.type ?? null)
            : null;
        const allowed = allowedChildTypes(parentType);
        const initType: PermissionType =
          parentType === "ROUTE"
            ? "BUTTON"
            : allowed.includes("MENU")
              ? "MENU"
              : (allowed[0] ?? "MENU");
        setForm({
          ...EMPTY,
          type: initType,
          parentId: defaultParentId,
          sort: defaultSort,
        });
        setInfoLoading(false);
        setInfoError(false);
        setApiTree(null);
        setApiLoading(false);
        setApiError(false);
        setSelected(new Set());
        setInitialSelected(new Set());
      }
    }
  }

  useEffect(() => {
    if (!open || editingId == null) return;
    let cancelled = false;
    getPermissionInfo(editingId)
      .then((d) => {
        if (cancelled) return;
        const safeAccessMode: AccessMode =
          scope === PERMISSION_SCOPE.ADMIN && d.accessMode === "PUBLIC"
            ? "ROLE"
            : (d.accessMode ?? "ROLE");
        setForm({
          type: d.type ?? "MENU",
          name: d.name ?? "",
          code: d.code ?? "",
          path: d.path ?? "",
          activeMenu: d.activeMenu ?? "",
          parentId: d.parentId ?? 0,
          icon: d.icon ?? "",
          sort: d.sort ?? 0,
          accessMode: safeAccessMode,
          status: d.status === "0" ? "0" : "1",
          description: d.description ?? "",
        });
      })
      .catch((err) => {
        if (!cancelled) {
          notifyApiError(err, "加载权限节点详情失败");
          setInfoError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setInfoLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, editingId, scope, infoReloadKey]);

  const canBindApi = isEdit && form.type !== "DIR";
  useEffect(() => {
    if (!open || editingId == null || !canBindApi || apiTree !== null || apiError) return;
    let cancelled = false;
    getPermissionApiPathTree(editingId)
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
      .catch((err) => {
        if (!cancelled) {
          notifyApiError(err, "加载关联 API 失败");
          setApiError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setApiLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, editingId, canBindApi, apiTree, apiError, apiReloadKey]);

  const excludeIds =
    isEdit && editing ? collectSubtreeIds(editing) : new Set<number>();
  const allParentOptions = flattenParentOptions(tree, 0, [], excludeIds);
  const currentParentType =
    form.parentId > 0 ? (findNode(tree, form.parentId)?.type ?? null) : null;
  const availableTypes = PERMISSION_TYPE_OPTIONS.filter(
    (opt) =>
      canAcceptPermissionChild(currentParentType, opt.value) &&
      typeCompatibleWithChildren(opt.value, editing?.children),
  );
  const compatibleParents = allParentOptions.filter((opt) =>
    canAcceptPermissionChild(opt.type, form.type),
  );
  const allowRootForType = canAcceptPermissionChild(null, form.type);

  // ADMIN 端隐藏 PUBLIC。
  const accessOptions =
    scope === PERMISSION_SCOPE.ADMIN
      ? ACCESS_MODE_OPTIONS.filter((o) => o.value !== "PUBLIC")
      : ACCESS_MODE_OPTIONS;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleParentChange(raw: string) {
    const pid = Number(raw);
    const parentType = pid > 0 ? (findNode(tree, pid)?.type ?? null) : null;
    const nextAllowed = allowedChildTypes(parentType).filter((t) =>
      typeCompatibleWithChildren(t, editing?.children),
    );
    const nextType = nextAllowed.includes(form.type)
      ? form.type
      : (nextAllowed[0] ?? form.type);
    if (isEdit && nextType !== "DIR" && apiTree === null && !apiError) {
      setApiLoading(true);
    }
    setForm((f) => ({
      ...f,
      parentId: pid,
      type: nextType,
      sort: isEdit ? f.sort : nextSort(tree, pid),
    }));
  }

  async function submit() {
    const name = form.name.trim();
    const code = form.code.trim();
    const path = form.path.trim();
    const activeMenu = form.activeMenu.trim();
    const description = form.description.trim();

    if (!name) {
      setTab("basic");
      toast.error("请输入节点名称");
      return;
    }
    if ((form.type === "MENU" || form.type === "ROUTE") && !path) {
      setTab("basic");
      toast.error("菜单与非菜单路由必须填写路径");
      return;
    }
    if (form.type === "BUTTON" && !code) {
      setTab("basic");
      toast.error("按钮节点必须填写权限码");
      return;
    }
    if (!canAcceptPermissionChild(currentParentType, form.type)) {
      setTab("basic");
      toast.error("当前父节点不允许挂载该类型节点");
      return;
    }

    const bodyBase = {
      parentId: form.parentId,
      scope,
      type: form.type,
      name,
      code: code || null,
      path: form.type === "BUTTON" ? null : path || null,
      activeMenu: form.type === "ROUTE" ? activeMenu || null : null,
      icon: form.type === "BUTTON" ? null : form.icon.trim() || null,
      sort: Number.isFinite(form.sort) ? form.sort : 0,
      accessMode:
        scope === PERMISSION_SCOPE.ADMIN && form.accessMode === "PUBLIC"
          ? "ROLE"
          : form.accessMode,
      status: form.status,
      description: description || null,
    };

    setBusy(true);
    try {
      if (editing) {
        await savePermissionWithApi({
          permission: { id: editing.id, ...bodyBase },
          apiPathTree:
            form.type === "DIR"
              ? []
              : buildApiPathSaveTree(apiTree ?? [], selected),
        });
        toast.success("已保存");
      } else {
        await addPermission(bodyBase);
        toast.success("已新增");
      }
      invalidateAccessCache(scope);
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      notifyApiError(err, "操作失败");
    } finally {
      setBusy(false);
    }
  }

  const showPath = form.type !== "BUTTON";
  const showActiveMenu = form.type === "ROUTE";
  const showIcon = form.type !== "BUTTON";

  const basicFormFields = (
    <div className="grid max-w-3xl grid-cols-1 gap-x-8 gap-y-4 pb-8 pt-1 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label className="text-xs text-muted-foreground">节点类型</Label>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {PERMISSION_TYPE_OPTIONS.map((opt) => {
            const allowed = availableTypes.some((a) => a.value === opt.value);
            const active = form.type === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={!allowed}
                onClick={() => {
                  set("type", opt.value);
                  if (opt.value === "DIR") {
                    if (tab === "api") setTab("basic");
                  } else if (isEdit && apiTree === null && !apiError) {
                    setApiLoading(true);
                  }
                }}
                title={allowed ? opt.hint : "受当前父节点或已有子节点约束不可选"}
                className={cn(
                  "flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-colors",
                  active
                    ? "border-brand bg-brand/10 text-brand"
                    : "border-border bg-background text-foreground hover:bg-muted/60",
                  !allowed && "cursor-not-allowed opacity-40 hover:bg-background",
                )}
              >
                <span className="text-xs font-semibold">{opt.label}</span>
                <span className="font-mono text-[10px] opacity-75">{opt.value}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">
          节点名称 <span className="text-destructive">*</span>
        </Label>
        <Input
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder={form.type === "BUTTON" ? "如 新增用户" : "如 用户管理"}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">所属端</Label>
        <div className="flex h-9 items-center rounded-md border bg-muted/30 px-3 text-xs font-medium">
          {permissionScopeLabel(scope)}
          <span className="ml-2 font-mono text-[11px] text-muted-foreground">
            {scope}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">父级节点</Label>
        <Select
          value={String(form.parentId)}
          onValueChange={handleParentChange}
        >
          <SelectTrigger>
            <SelectValue placeholder="选择父级" />
          </SelectTrigger>
          <SelectContent position="popper">
            {allowRootForType && (
              <SelectItem value="0">（顶级根节点）</SelectItem>
            )}
            {compatibleParents.map((o) => (
              <SelectItem key={o.id} value={String(o.id)}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">
          权限标识码{" "}
          {form.type === "BUTTON" ? (
            <span className="text-destructive">*</span>
          ) : (
            <span className="text-[11px] opacity-70">（选填）</span>
          )}
        </Label>
        <Input
          value={form.code}
          onChange={(e) => set("code", e.target.value)}
          placeholder={
            form.type === "BUTTON"
              ? "如 system:user:add"
              : "如 system:user（选填）"
          }
          className="font-mono text-xs"
        />
      </div>

      {showPath && (
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label className="text-xs text-muted-foreground">
            路由路径{" "}
            {form.type === "MENU" || form.type === "ROUTE" ? (
              <span className="text-destructive">*</span>
            ) : (
              <span className="text-[11px] opacity-70">（目录可选）</span>
            )}
          </Label>
          <Input
            value={form.path}
            onChange={(e) => set("path", e.target.value)}
            placeholder="/console/authority/user-manager"
            className="font-mono text-xs"
          />
        </div>
      )}

      {showActiveMenu && (
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label className="text-xs text-muted-foreground">
            侧边栏高亮菜单（activeMenu，选填）
          </Label>
          <Input
            value={form.activeMenu}
            onChange={(e) => set("activeMenu", e.target.value)}
            placeholder="留空则由后端自动回溯最近 MENU 祖先路径"
            className="font-mono text-xs"
          />
        </div>
      )}

      {showIcon && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">图标</Label>
          <IconPicker
            value={form.icon}
            onChange={(v) => set("icon", v)}
            disabled={busy}
          />
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">同级排序</Label>
        <Input
          type="number"
          value={form.sort}
          onChange={(e) => set("sort", Number(e.target.value))}
          className="w-32 font-mono text-xs"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">访问策略</Label>
        <Select
          value={form.accessMode}
          onValueChange={(v) => set("accessMode", v as AccessMode)}
        >
          <SelectTrigger>
            <SelectValue placeholder="选择访问策略" />
          </SelectTrigger>
          <SelectContent position="popper">
            {accessOptions.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                <span>{o.label}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-[11px] text-muted-foreground">
          {accessOptions.find((o) => o.value === form.accessMode)?.hint}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs text-muted-foreground">启用状态</Label>
        <div className="flex h-9 items-center gap-2.5">
          <Switch
            checked={form.status === "1"}
            onCheckedChange={(c) => set("status", c ? "1" : "0")}
          />
          <span className="text-xs text-muted-foreground">
            {form.status === "1" ? "启用" : "停用（停用后整棵子树运行期失效）"}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label className="text-xs text-muted-foreground">备注说明</Label>
        <Input
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="选填，菜单/路由配后优先作为页面描述展示"
        />
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ObsidianDialogContent
        icon={Shield}
        title={isEdit ? "编辑权限节点" : "新增权限节点"}
        description={
          isEdit
            ? "维护目录、菜单、路由或按钮属性及其关联 API。"
            : "新建一个权限节点，遵循目录 / 菜单 / 路由 / 按钮层级约束。"
        }
        className={isEdit ? "sm:max-w-5xl" : "sm:max-w-2xl"}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button
              size="sm"
              onClick={submit}
              disabled={
                busy ||
                (isEdit &&
                  (infoLoading ||
                    infoError ||
                    (canBindApi && (apiLoading || apiError))))
              }
            >
              {busy ? "保存中…" : "保存"}
            </Button>
          </>
        }
      >
        {isEdit && editing ? (
          <div className="py-1">
            <Tabs value={tab} onValueChange={(v) => setTab(v as EditTab)}>
              <TabsList>
                <TabsTrigger value="basic">基本信息</TabsTrigger>
                {canBindApi && (
                  <TabsTrigger value="api">
                    关联 API
                    <span className="ml-1 font-mono text-xs text-muted-foreground">
                      {selected.size}
                    </span>
                  </TabsTrigger>
                )}
              </TabsList>

              <div className="mt-3 h-[58vh] min-h-[380px] max-h-[620px]">
                {/* 基本信息：IconPicker 为 Dialog 内联面板（非 portal），展开时自动滚入视野；底部留白避让 */}
                <TabsContent
                  value="basic"
                  forceMount
                  className="mt-0 h-full overflow-y-auto pr-1 data-[state=inactive]:hidden"
                >
                  {infoLoading ? (
                    <div className="grid max-w-3xl grid-cols-1 gap-x-8 gap-y-4 pt-2 sm:grid-cols-2">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <Skeleton key={i} className="h-9 w-full" />
                      ))}
                    </div>
                  ) : infoError ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3">
                      <p className="text-sm text-muted-foreground">
                        加载权限节点详情失败
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setInfoError(false);
                          setInfoLoading(true);
                          setInfoReloadKey((k) => k + 1);
                        }}
                      >
                        重试
                      </Button>
                    </div>
                  ) : (
                    basicFormFields
                  )}
                </TabsContent>

                {canBindApi && (
                  <TabsContent
                    value="api"
                    forceMount
                    className="mt-0 h-full data-[state=inactive]:hidden"
                  >
                    {apiError ? (
                      <div className="flex h-full flex-col items-center justify-center gap-3">
                        <p className="text-sm text-muted-foreground">
                          加载关联 API 失败
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setApiError(false);
                            setApiLoading(true);
                            setApiReloadKey((k) => k + 1);
                          }}
                        >
                          重试
                        </Button>
                      </div>
                    ) : (
                      <ApiPathBindingTree
                        key={editing.id}
                        tree={apiTree}
                        loading={apiLoading}
                        selected={selected}
                        initialSelected={initialSelected}
                        onSelectedChange={setSelected}
                        className="h-full"
                      />
                    )}
                  </TabsContent>
                )}
              </div>
            </Tabs>
          </div>
        ) : (
          <div className="max-h-[68vh] overflow-y-auto py-1 pr-1">
            {basicFormFields}
          </div>
        )}
      </ObsidianDialogContent>
    </Dialog>
  );
}

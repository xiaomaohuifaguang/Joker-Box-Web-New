"use client";

import { useEffect, useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import {
  addRole,
  getRoleApiPathTree,
  getRoleInfo,
  saveRole,
} from "@/lib/api/roleManage";
import {
  getPermissionTree,
  getRolePermissionChoose,
} from "@/lib/api/permission";
import { notifyApiError } from "@/lib/api";
import { buildApiPathSaveTree } from "@/lib/apiPathTree";
import { invalidateAccessCache } from "@/hooks/useAccess";
import {
  PERMISSION_SCOPE,
  apiPathKey,
  type ApiPathBindServer,
  type PermissionTreeNode,
  type RoleRecord,
  type SelectOption,
} from "@/types";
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
import { Skeleton } from "@/components/ui/skeleton";
import { ApiPathBindingTree } from "@/components/ApiPathBindingTree";
import { PermissionCheckboxTree } from "./PermissionCheckboxTree";

type Tab = "console" | "front" | "api";

// 从树中收集所有「ROLE 实质节点」（MENU / ROUTE / ACTION），过滤掉 DIR 与 PUBLIC/LOGIN 节点。
function collectSubstantiveRoleIds(
  nodes: PermissionTreeNode[],
  acc = new Set<number>(),
): Set<number> {
  for (const n of nodes) {
    if (n.type !== "DIR" && n.accessMode === "ROLE") acc.add(n.id);
    if (n.children?.length) collectSubstantiveRoleIds(n.children, acc);
  }
  return acc;
}

// 新增 / 编辑角色。editing 非 null 时为编辑（加载并保存前后台权限树 + API 兜底树）。
// permissionReadonly=true（系统全权限内置角色）时置灰权限树、API 树与 admin 开关，仅允许改名保存。
export function RoleFormDialog({
  open,
  onOpenChange,
  editing,
  roles,
  readOnly = false,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: RoleRecord | null;
  roles: SelectOption[];
  readOnly?: boolean;
  onSuccess: () => void;
}) {
  const isEdit = !!editing;
  const [name, setName] = useState("");
  const [admin, setAdmin] = useState("0");
  const [permissionReadonly, setPermissionReadonly] = useState(false);
  const effectiveReadonly = permissionReadonly || readOnly;
  const [withRole, setWithRole] = useState<number | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [apiTree, setApiTree] = useState<ApiPathBindServer[] | null>(null);
  const [apiSelected, setApiSelected] = useState<Set<string>>(new Set());
  const [apiInitialSelected, setApiInitialSelected] = useState<Set<string>>(
    new Set(),
  );
  const [frontTree, setFrontTree] = useState<PermissionTreeNode[]>([]);
  const [frontSelected, setFrontSelected] = useState<Set<number>>(new Set());
  const [consoleTree, setConsoleTree] = useState<PermissionTreeNode[]>([]);
  const [consoleSelected, setConsoleSelected] = useState<Set<number>>(new Set());
  const [tab, setTab] = useState<Tab>("console");

  const editingId = editing?.id ?? null;
  const [prev, setPrev] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: null,
  });
  if (prev.open !== open || prev.id !== editingId) {
    setPrev({ open, id: editingId });
    if (open) {
      setTab("console");
      setWithRole(undefined);
      setName("");
      setAdmin("0");
      setPermissionReadonly(editing?.permissionReadonly === true);
      setLoadError(false);
      setLoading(!!editing);
      setApiTree(null);
      setApiSelected(new Set());
      setApiInitialSelected(new Set());
      setFrontTree([]);
      setFrontSelected(new Set());
      setConsoleTree([]);
      setConsoleSelected(new Set());
    }
  }

  useEffect(() => {
    if (!open || editingId == null) return;
    let cancelled = false;
    Promise.all([
      getRoleInfo(editingId),
      getRoleApiPathTree(editingId),
      getPermissionTree(PERMISSION_SCOPE.FRONT, false),
      getPermissionTree(PERMISSION_SCOPE.ADMIN, false),
      getRolePermissionChoose(editingId, PERMISSION_SCOPE.FRONT),
      getRolePermissionChoose(editingId, PERMISSION_SCOPE.ADMIN),
    ])
      .then(([info, apiT, frontT, consoleT, frontChoose, consoleChoose]) => {
        if (cancelled) return;
        setName(info.name ?? "");
        setAdmin(info.admin ?? "0");
        setPermissionReadonly(info.permissionReadonly === true);
        setApiTree(apiT);
        const sel = new Set<string>();
        for (const svc of apiT)
          for (const grp of svc.groups)
            for (const ap of grp.apiPaths)
              if (ap.roleBind) sel.add(apiPathKey(ap.server, ap.path));
        setApiSelected(sel);
        setApiInitialSelected(new Set(sel));
        setFrontTree(frontT);
        setConsoleTree(consoleT);
        // 仅回显实质 ROLE 节点（DIR 由子孙计算三态，PUBLIC/LOGIN 免勾）。
        const frontValid = collectSubstantiveRoleIds(frontT);
        const consoleValid = collectSubstantiveRoleIds(consoleT);
        setFrontSelected(
          new Set(frontChoose.checkedIds.filter((id) => frontValid.has(id))),
        );
        setConsoleSelected(
          new Set(consoleChoose.checkedIds.filter((id) => consoleValid.has(id))),
        );
      })
      .catch((err) => {
        if (!cancelled) {
          notifyApiError(err, "加载角色详情失败");
          setLoadError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, editingId, reloadKey]);

  async function submit() {
    if (readOnly) return;
    const n = name.trim();
    if (!n) {
      toast.error("请输入角色名称");
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        await saveRole({
          role: { id: editing.id, name: n, admin },
          apiPathTree: buildApiPathSaveTree(apiTree ?? [], apiSelected),
          permissionIds: [...frontSelected, ...consoleSelected],
        });
        toast.success("已保存");
        invalidateAccessCache();
      } else {
        await addRole(n, withRole);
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
        icon={ShieldCheck}
        title={isEdit ? (readOnly ? "查看角色" : "编辑角色") : "新增角色"}
        description={
          isEdit
            ? readOnly
              ? "查看角色名称、后台管理标记与前后台权限资源。"
              : "配置角色名称、后台管理标记与前后台权限资源。"
            : "新建一个角色。"
        }
        className={isEdit ? "sm:max-w-5xl" : "sm:max-w-md"}
        footer={
          readOnly ? (
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              关闭
            </Button>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button
                size="sm"
                onClick={submit}
                disabled={busy || (isEdit && (loading || loadError))}
              >
                {busy ? "保存中…" : "保存"}
              </Button>
            </>
          )
        }
      >
        {isEdit && loadError ? (
          <div className="flex h-[58vh] min-h-[380px] max-h-[620px] flex-col items-center justify-center gap-3">
            <p className="text-sm text-muted-foreground">加载角色详情失败</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setLoadError(false);
                setLoading(true);
                setReloadKey((k) => k + 1);
              }}
            >
              重试
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {isEdit && permissionReadonly && !readOnly && !loading && (
              <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-warning">
                <Lock className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  系统全权限内置角色仅支持修改角色名称；权限树、API 绑定与后台管理开关已锁定为只读。
                </span>
              </div>
            )}

            {isEdit ? (
              loading ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
                  <Skeleton className="h-9 max-w-xs flex-1" />
                  <Skeleton className="h-6 w-48" />
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
                  <div className="flex flex-1 items-center gap-3">
                    <Label className="w-16 shrink-0 text-sm text-muted-foreground">
                      角色名称
                    </Label>
                    <Input
                      value={name}
                      disabled={readOnly}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="如 管理员"
                      className="max-w-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Label className="text-sm text-muted-foreground">
                      后台管理
                    </Label>
                    <Switch
                      checked={admin === "1"}
                      disabled={effectiveReadonly}
                      onCheckedChange={(c) => setAdmin(c ? "1" : "0")}
                    />
                    <span className="text-xs text-muted-foreground">
                      标记为后台管理的角色可进入后台
                    </span>
                  </div>
                </div>
              )
            ) : (
              <div className="grid grid-cols-[72px_1fr] items-center gap-x-4 gap-y-3">
                <Label className="text-sm text-muted-foreground">角色名称</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="如 管理员"
                />
                <Label className="text-sm text-muted-foreground">
                  复制权限自
                </Label>
                <Select
                  value={withRole === undefined ? "__none" : String(withRole)}
                  onValueChange={(v) =>
                    setWithRole(v === "__none" ? undefined : Number(v))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="不复制" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="__none">（不复制）</SelectItem>
                    {roles.map((r) => (
                      <SelectItem key={r.key} value={r.key}>
                        {r.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 权限（仅编辑）：三 tab - 后台权限 / 前台权限 / API 兜底权限 */}
            {isEdit && editing && (
              <div className="flex flex-col gap-2 border-t pt-3">
                <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
                  <TabsList>
                    <TabsTrigger value="console">
                      后台权限
                      <span className="ml-1 font-mono text-xs text-muted-foreground">
                        {consoleSelected.size}
                      </span>
                    </TabsTrigger>
                    <TabsTrigger value="front">
                      前台权限
                      <span className="ml-1 font-mono text-xs text-muted-foreground">
                        {frontSelected.size}
                      </span>
                    </TabsTrigger>
                    <TabsTrigger value="api">
                      API 兜底权限
                      <span className="ml-1 font-mono text-xs text-muted-foreground">
                        {apiSelected.size}
                      </span>
                    </TabsTrigger>
                  </TabsList>

                  <div className="mt-2 h-[58vh] min-h-[380px] max-h-[620px]">
                    <TabsContent
                      value="console"
                      forceMount
                      className="mt-0 h-full data-[state=inactive]:hidden"
                    >
                      <div className="h-full overflow-hidden rounded-lg border bg-surface p-3">
                        {loading ? (
                          <div className="flex flex-col gap-2">
                            {Array.from({ length: 6 }).map((_, i) => (
                              <Skeleton key={i} className="h-6 w-full" />
                            ))}
                          </div>
                        ) : (
                          <PermissionCheckboxTree
                            tree={consoleTree}
                            selected={consoleSelected}
                            disabled={effectiveReadonly}
                            onSelectedChange={setConsoleSelected}
                          />
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent
                      value="front"
                      forceMount
                      className="mt-0 h-full data-[state=inactive]:hidden"
                    >
                      <div className="h-full overflow-hidden rounded-lg border bg-surface p-3">
                        {loading ? (
                          <div className="flex flex-col gap-2">
                            {Array.from({ length: 6 }).map((_, i) => (
                              <Skeleton key={i} className="h-6 w-full" />
                            ))}
                          </div>
                        ) : (
                          <PermissionCheckboxTree
                            tree={frontTree}
                            selected={frontSelected}
                            disabled={effectiveReadonly}
                            onSelectedChange={setFrontSelected}
                          />
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent
                      value="api"
                      forceMount
                      className="mt-0 h-full data-[state=inactive]:hidden"
                    >
                      <ApiPathBindingTree
                        key={editing.id}
                        tree={apiTree}
                        loading={loading}
                        selected={apiSelected}
                        initialSelected={apiInitialSelected}
                        disabled={effectiveReadonly}
                        onSelectedChange={setApiSelected}
                        className="h-full"
                      />
                    </TabsContent>
                  </div>
                </Tabs>
              </div>
            )}
          </div>
        )}
      </ObsidianDialogContent>
    </Dialog>
  );
}

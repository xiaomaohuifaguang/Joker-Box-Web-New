"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import {
  addRole,
  getRoleApiPathTree,
  getRoleInfo,
  getRoleMenuChoose,
  saveRole,
} from "@/lib/api/roleManage";
import { getMenuTreeAll } from "@/lib/api/menuManage";
import { notifyApiError } from "@/lib/api";
import { buildApiPathSaveTree } from "@/lib/apiPathTree";
import { MENU_TYPE, apiPathKey } from "@/types";
import type { MenuApiPathServer, MenuNode, RoleRecord, SelectOption } from "@/types";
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
import { MenuCheckboxTree } from "./MenuCheckboxTree";

type Tab = "api" | "front" | "console";

// 新增 / 编辑角色。editing 非 null 时为编辑（加载并保存 apiPath + 菜单权限）。
// 新增走 /role/add（仅 name，可选复制源 withRole）；编辑走 /role/save（role + apiPathTree + menuChoose 前后台合并）。
// roles 供新增时"复制权限自"选择（页面级拉取一次，避免弹窗重挂载重复请求）。
export function RoleFormDialog({
  open,
  onOpenChange,
  editing,
  roles,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: RoleRecord | null;
  roles: SelectOption[];
  onSuccess: () => void;
}) {
  const isEdit = !!editing;
  const [name, setName] = useState("");
  const [admin, setAdmin] = useState("0");
  const [withRole, setWithRole] = useState<number | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  // 编辑态：详情与权限数据
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [apiTree, setApiTree] = useState<MenuApiPathServer[] | null>(null);
  const [apiSelected, setApiSelected] = useState<Set<string>>(new Set());
  const [apiInitialSelected, setApiInitialSelected] = useState<Set<string>>(
    new Set(),
  );
  const [frontTree, setFrontTree] = useState<MenuNode[]>([]);
  const [frontSelected, setFrontSelected] = useState<Set<number>>(new Set());
  const [consoleTree, setConsoleTree] = useState<MenuNode[]>([]);
  const [consoleSelected, setConsoleSelected] = useState<Set<number>>(new Set());
  const [tab, setTab] = useState<Tab>("api");

  // 打开/换角色时重置状态（render 期内条件 setState，避免 effect 内 sync setState）。
  // 编辑模式下先清旧值置 loading，effect 并行拉取 /role/info 与全部权限树。
  const editingId = editing?.id ?? null;
  const [prev, setPrev] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: null,
  });
  if (prev.open !== open || prev.id !== editingId) {
    setPrev({ open, id: editingId });
    if (open) {
      setTab("api");
      setWithRole(undefined);
      setName("");
      setAdmin("0");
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

  // 编辑时并行加载：角色详情 + apiPath 关系树 + 前后台菜单树 + 前后台已选菜单。effect 内只在异步回调 setState。
  useEffect(() => {
    if (!open || editingId == null) return;
    let cancelled = false;
    Promise.all([
      getRoleInfo(editingId),
      getRoleApiPathTree(editingId),
      getMenuTreeAll(MENU_TYPE.FRONT),
      getMenuTreeAll(MENU_TYPE.CONSOLE),
      getRoleMenuChoose(editingId, MENU_TYPE.FRONT),
      getRoleMenuChoose(editingId, MENU_TYPE.CONSOLE),
    ])
      .then(([info, apiT, frontT, consoleT, frontChoose, consoleChoose]) => {
        if (cancelled) return;
        setName(info.name ?? "");
        setAdmin(info.admin ?? "0");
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
        setFrontSelected(new Set(frontChoose));
        setConsoleSelected(new Set(consoleChoose));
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
          menuChoose: [...frontSelected, ...consoleSelected],
        });
        toast.success("已保存");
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
        title={isEdit ? "编辑角色" : "新增角色"}
        description={
          isEdit ? "配置角色名称、后台管理标记与权限。" : "新建一个角色。"
        }
        className={isEdit ? "sm:max-w-5xl" : "sm:max-w-md"}
        footer={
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
          {/* 字段 */}
          {isEdit ? (
            loading ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
                <Skeleton className="h-9 flex-1 max-w-xs" />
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
                  onChange={(e) => setName(e.target.value)}
                  placeholder="如 管理员"
                  className="max-w-xs"
                />
              </div>
              <div className="flex items-center gap-2.5">
                <Label className="text-sm text-muted-foreground">后台管理</Label>
                <Switch
                  checked={admin === "1"}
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
              <Label className="text-sm text-muted-foreground">复制权限自</Label>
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

          {/* 权限（仅编辑）：三 tab - apiPath / 前台菜单 / 后台菜单 */}
          {isEdit && editing && (
            <div className="flex flex-col gap-2 border-t pt-3">
              <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
                <TabsList>
                  <TabsTrigger value="api">
                    apiPath 权限
                    <span className="ml-1 font-mono text-xs text-muted-foreground">
                      {apiSelected.size}
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="front">
                    前台菜单
                    <span className="ml-1 font-mono text-xs text-muted-foreground">
                      {frontSelected.size}
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="console">
                    后台菜单
                    <span className="ml-1 font-mono text-xs text-muted-foreground">
                      {consoleSelected.size}
                    </span>
                  </TabsTrigger>
                </TabsList>

                <div className="mt-2 h-[58vh] min-h-[380px] max-h-[620px]">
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
                      onSelectedChange={setApiSelected}
                      className="h-full"
                    />
                  </TabsContent>

                  <TabsContent
                    value="front"
                    forceMount
                    className="mt-0 h-full data-[state=inactive]:hidden"
                  >
                    <div className="h-full overflow-y-auto rounded-lg border bg-surface p-3">
                      {loading ? (
                        <div className="flex flex-col gap-2">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} className="h-6 w-full" />
                          ))}
                        </div>
                      ) : (
                        <MenuCheckboxTree
                          tree={frontTree}
                          selected={frontSelected}
                          onSelectedChange={setFrontSelected}
                        />
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent
                    value="console"
                    forceMount
                    className="mt-0 h-full data-[state=inactive]:hidden"
                  >
                    <div className="h-full overflow-y-auto rounded-lg border bg-surface p-3">
                      {loading ? (
                        <div className="flex flex-col gap-2">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} className="h-6 w-full" />
                          ))}
                        </div>
                      ) : (
                        <MenuCheckboxTree
                          tree={consoleTree}
                          selected={consoleSelected}
                          onSelectedChange={setConsoleSelected}
                        />
                      )}
                    </div>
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

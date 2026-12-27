"use client";

import { useState } from "react";
import { Layers, Plus } from "lucide-react";
import { toast } from "sonner";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { ObsidianConfirmDialog } from "@/components/console/ObsidianConfirmDialog";
import { useMenuTreeAll } from "@/hooks/useMenuTreeAll";
import { removeMenu, updateMenu } from "@/lib/api/menuManage";
import { notifyApiError } from "@/lib/api";
import { MENU_TYPE, MENU_TYPES } from "@/types";
import type { MenuNode } from "@/types";
import { Button } from "@/components/ui/button";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { MenuTreeTable } from "./_components/MenuTreeTable";
import { MenuFormDialog } from "./_components/MenuFormDialog";

// 菜单管理：前台/后台分段 + 树形表格（拖拽排序/改挂）+ 新增/编辑/删除。
// 树形不分页（菜单量级小，层级是核心结构真相）。编辑走 /menu/save（字段+绑定），
// 新增走 /menu/add（仅字段），拖拽走 /menu/update（仅字段，逐个被移动菜单）。
export default function MenuManagerPage() {
  const [menuType, setMenuType] = useState<number>(MENU_TYPE.CONSOLE);
  const { tree, loading, refresh } = useMenuTreeAll(menuType);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MenuNode | null>(null);
  const [defaultParentId, setDefaultParentId] = useState(-1);
  const [defaultSort, setDefaultSort] = useState(0);
  const [deleting, setDeleting] = useState<MenuNode | null>(null);

  function openAddTop() {
    setEditing(null);
    // 后台顶级根为 -1、前台顶级根为 -2，与 menuType 一致
    setDefaultParentId(menuType);
    // sort 从 1 排：同级数量 + 1 即追加到末尾的值
    setDefaultSort((tree?.length ?? 0) + 1);
    setFormOpen(true);
  }
  function openAddChild(parent: MenuNode) {
    setEditing(null);
    setDefaultParentId(parent.id);
    setDefaultSort((parent.children?.length ?? 0) + 1);
    setFormOpen(true);
  }
  function openEdit(node: MenuNode) {
    setEditing(node);
    setFormOpen(true);
  }

  // 拖拽落定后：逐个更新被移动菜单（仅字段），全部成功后刷新树。
  // 失败则抛错让表格回滚乐观更新。
  async function handleReorder(changed: MenuNode[]) {
    await Promise.all(
      changed.map((n) =>
        updateMenu({
          id: n.id,
          parentId: n.parentId,
          path: n.path,
          name: n.name,
          icon: n.icon,
          sort: n.sort,
          menuType,
          whiteList: n.whiteList,
          description: n.description,
        }),
      ),
    );
    await refresh(true);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await removeMenu(deleting.id);
      toast.success("已删除");
      setDeleting(null);
      refresh();
    } catch (err) {
      notifyApiError(err, "删除失败");
    }
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="菜单管理"
        icon={Layers}
        defaultSubtitle={`当前共 ${tree?.length ?? 0} 个顶级节点 · 支持拖拽排序与改挂`}
        actions={
          <>
            <ToggleGroup
              type="single"
              value={String(menuType)}
              onValueChange={(v) => v && setMenuType(Number(v))}
              className="rounded-lg border border-white/15 bg-white/[0.06] p-0.5"
            >
              {MENU_TYPES.map((t) => (
                <ToggleGroupItem
                  key={t.value}
                  value={String(t.value)}
                  className="h-7 px-3 text-xs text-(--ink-muted) hover:bg-white/10 hover:text-(--ink-fg) data-[state=on]:bg-white/16 data-[state=on]:text-(--ink-fg) data-[state=on]:shadow-none"
                >
                  {t.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Button onClick={openAddTop} size="sm" className="h-8">
              <Plus className="size-3.5" />
              新增顶级菜单
            </Button>
          </>
        }
      />

      <MenuTreeTable
        key={menuType}
        rootParentId={menuType}
        tree={tree}
        loading={loading}
        onEdit={openEdit}
        onAddChild={openAddChild}
        onDelete={setDeleting}
        onReorder={handleReorder}
      />

      <MenuFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        menuType={menuType}
        tree={tree ?? []}
        editing={editing}
        defaultParentId={defaultParentId}
        defaultSort={defaultSort}
        onSuccess={refresh}
      />

      <ObsidianConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="确认删除菜单？"
        description={
          <>将删除菜单「{deleting?.name}」，此操作不可撤销。若其下有子菜单，后端可能拒绝。</>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}

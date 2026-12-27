"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { useOrgTree } from "@/hooks/useOrgTree";
import { getRoleSelector } from "@/lib/api/apiPath";
import { OrgTreePanel } from "@/app/console/authority/_components/OrgTreePanel";
import { UserListPanel } from "./_components/UserListPanel";
import type { SelectOption } from "@/types";

// 用户管理：左机构树（选中机构 -> 按 orgId 过滤用户；虚拟根「全部」= 全部用户）
// + 右列表（搜索 + 角色筛选 + 表格 + 分页）。行操作：编辑（绑定角色/机构）/ 重置密码 / 删除。
// 列表面板 key=selectedId：切换机构时重挂载，重置分页/搜索（与 org-manager 一致）。
// 角色选择器在页面级拉取一次，避免面板重挂载时重复请求。
// 与 org-manager 不同：用户增删不改机构树，故 handleMutated 仅刷新列表。
export default function UserManagerPage() {
  const { tree, loading: treeLoading } = useOrgTree();
  const [selectedId, setSelectedId] = useState<number>(-1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [roles, setRoles] = useState<SelectOption[]>([]);

  useEffect(() => {
    getRoleSelector()
      .then(setRoles)
      .catch(() => setRoles([]));
  }, []);

  function handleMutated() {
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="用户管理"
        icon={Users}
        defaultSubtitle="按组织机构检索成员、绑定角色与重置密码"
      />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[272px_1fr]">
        <div className="min-h-0 overflow-hidden rounded-2xl border border-border/75 bg-surface shadow-xs">
          <OrgTreePanel
            tree={tree}
            loading={treeLoading}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>
        <div className="min-h-0 min-w-0 overflow-hidden rounded-2xl border border-border/75 bg-surface shadow-xs">
          <UserListPanel
            key={selectedId}
            orgId={selectedId}
            refreshKey={refreshKey}
            tree={tree ?? []}
            roles={roles}
            onSelectOrg={setSelectedId}
            onMutated={handleMutated}
          />
        </div>
      </div>
    </div>
  );
}

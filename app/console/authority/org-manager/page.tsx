"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";
import { ConsolePageHeader } from "@/components/console/ConsolePageHeader";
import { useOrgTree } from "@/hooks/useOrgTree";
import { OrgTreePanel } from "@/app/console/authority/_components/OrgTreePanel";
import { OrgListPanel } from "./_components/OrgListPanel";

// 机构管理：左机构树 + 右列表。树根为后端虚拟节点「全部」(id=-1)，默认选中它查顶级机构。
// 选中任意节点（树或列表面包屑）-> 列表查该节点的子机构。增删改后同时刷新树与列表。
export default function OrgManagerPage() {
  const { tree, loading: treeLoading, refresh: refreshTree } = useOrgTree();
  const [selectedId, setSelectedId] = useState<number>(-1);
  const [listRefreshKey, setListRefreshKey] = useState(0);

  function handleMutated() {
    refreshTree();
    setListRefreshKey((k) => k + 1);
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ConsolePageHeader
        defaultTitle="机构管理"
        icon={Building2}
        defaultSubtitle="维护组织架构层级与子机构归属"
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
          {/* key 随选中节点变化 -> 重挂载，重置分页/搜索，避免脏状态 */}
          <OrgListPanel
            key={selectedId}
            parentId={selectedId}
            refreshKey={listRefreshKey}
            tree={tree ?? []}
            onSelect={setSelectedId}
            onMutated={handleMutated}
          />
        </div>
      </div>
    </div>
  );
}

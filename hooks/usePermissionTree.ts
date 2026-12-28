"use client";

import { useCallback, useEffect, useState } from "react";
import { getPermissionTree } from "@/lib/api/permission";
import type { PermissionScope, PermissionTreeNode } from "@/types";

// 权限资源管理树（完整四类节点）。scope / includeDisabled 变化重拉；refresh 供增删改/拖拽/启停后刷新。
export function usePermissionTree(
  scope: PermissionScope,
  includeDisabled = true,
) {
  const [tree, setTree] = useState<PermissionTreeNode[] | null>(null);
  const [loading, setLoading] = useState(true);

  const [prevKey, setPrevKey] = useState(`${scope}:${includeDisabled}`);
  const curKey = `${scope}:${includeDisabled}`;
  if (prevKey !== curKey) {
    setPrevKey(curKey);
    setLoading(true);
    setTree(null);
  }

  const fetchTree = useCallback(
    (alive: () => boolean, silent = false): Promise<void> =>
      getPermissionTree(scope, includeDisabled)
        .then((data) => {
          if (alive()) setTree(data ?? []);
        })
        .catch(() => {
          if (alive() && !silent) setTree([]);
        })
        .finally(() => {
          if (alive()) setLoading(false);
        }),
    [scope, includeDisabled],
  );

  const refresh = useCallback(
    (silent = false): Promise<void> => {
      if (!silent) setLoading(true);
      return fetchTree(() => true, silent);
    },
    [fetchTree],
  );

  useEffect(() => {
    let cancelled = false;
    fetchTree(() => !cancelled);
    return () => {
      cancelled = true;
    };
  }, [fetchTree]);

  return { tree, loading, refresh };
}

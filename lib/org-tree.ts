import { useEffect, useState } from "react";
import { getOrgTree } from "@/lib/api/org";
import { getToken } from "@/lib/auth";
import type { OrgDisplayItem, OrgTree } from "@/types";

// 虚拟根节点 ID（后端固定为 -1「全部」）。
export const VIRTUAL_ROOT_ORG_ID = -1;

// 组织树索引结构：供本地 UNDER_ORG 判定、全路径拼装、叶子判定、多根森林构造共用。
export interface OrgTreeIndex {
  roots: OrgTree[];
  nodeMap: Map<number, OrgTree>;
  parentMap: Map<number, number | null>;
  fullPathMap: Map<number, string>;
  leafSet: Set<number>;
}

const EMPTY_INDEX: OrgTreeIndex = {
  roots: [],
  nodeMap: new Map(),
  parentMap: new Map(),
  fullPathMap: new Map(),
  leafSet: new Set(),
};

export function indexOrgTree(roots: OrgTree[]): OrgTreeIndex {
  const nodeMap = new Map<number, OrgTree>();
  const parentMap = new Map<number, number | null>();
  const fullPathMap = new Map<number, string>();
  const leafSet = new Set<number>();

  const walk = (nodes: OrgTree[], parentId: number | null, pathPrefix: string[]) => {
    for (const n of nodes) {
      nodeMap.set(n.id, n);
      parentMap.set(n.id, parentId);
      const isVirtual = n.id === VIRTUAL_ROOT_ORG_ID;
      const nextPrefix = isVirtual ? pathPrefix : [...pathPrefix, n.name];
      fullPathMap.set(n.id, isVirtual ? n.name : nextPrefix.join("/"));
      const children = n.children ?? [];
      if (children.length === 0) {
        leafSet.add(n.id);
      } else {
        walk(children, n.id, nextPrefix);
      }
    }
  };
  walk(roots, null, []);
  return { roots, nodeMap, parentMap, fullPathMap, leafSet };
}

// 判定 orgId 是否等于 ancestorId 或为其任意层级子孙。
export function isOrgDescendantOrSelf(
  orgId: number,
  ancestorId: number,
  parentMap: Map<number, number | null>,
): boolean {
  if (orgId === ancestorId) return true;
  let cur: number | null | undefined = parentMap.get(orgId);
  const visited = new Set<number>([orgId]);
  while (cur != null && !visited.has(cur)) {
    if (cur === ancestorId) return true;
    visited.add(cur);
    cur = parentMap.get(cur);
  }
  return false;
}

// 判定 orgId 是否在目标部门集合内（includeSubOrg=true 含子孙，false 仅精确匹配）。
export function isOrgInScope(
  orgId: number,
  targetOrgIds: number[],
  includeSubOrg: boolean,
  parentMap: Map<number, number | null>,
): boolean {
  if (targetOrgIds.length === 0) return false;
  if (!includeSubOrg) return targetOrgIds.includes(orgId);
  return targetOrgIds.some((t) => isOrgDescendantOrSelf(orgId, t, parentMap));
}

// 多根祖孙去重：若集合中同时存在父部门与子部门，仅保留最高祖先根，防止多根森林重复渲染。
export function dedupeAncestorOrgIds(
  orgIds: number[],
  parentMap: Map<number, number | null>,
): number[] {
  const unique = Array.from(new Set(orgIds));
  return unique.filter(
    (id) =>
      !unique.some(
        (other) => other !== id && isOrgDescendantOrSelf(id, other, parentMap),
      ),
  );
}

// 按 rootOrgId / excludeVirtualRoot / 当前用户部门构造可选部门树根列表（支持多根森林）。
export function getScopedOrgRoots(
  index: OrgTreeIndex,
  options: {
    rootOrgId?: number | "CURRENT_USER_ORG";
    userOrgIds?: number[];
    excludeVirtualRoot?: boolean;
  },
): OrgTree[] {
  const { rootOrgId = VIRTUAL_ROOT_ORG_ID, userOrgIds = [], excludeVirtualRoot = true } = options;

  if (rootOrgId === "CURRENT_USER_ORG") {
    const valid = userOrgIds.filter(
      (id) =>
        index.nodeMap.has(id) &&
        (!excludeVirtualRoot || id !== VIRTUAL_ROOT_ORG_ID),
    );
    const deduped = dedupeAncestorOrgIds(valid, index.parentMap);
    return deduped
      .map((id) => index.nodeMap.get(id))
      .filter((n): n is OrgTree => n != null);
  }

  if (typeof rootOrgId === "number" && rootOrgId !== VIRTUAL_ROOT_ORG_ID) {
    const node = index.nodeMap.get(rootOrgId);
    return node ? [node] : [];
  }

  // 全组织（rootOrgId === -1）：excludeVirtualRoot=true 时直接展开虚拟根子节点。
  if (excludeVirtualRoot) {
    const out: OrgTree[] = [];
    for (const r of index.roots) {
      if (r.id === VIRTUAL_ROOT_ORG_ID) {
        out.push(...(r.children ?? []));
      } else {
        out.push(r);
      }
    }
    return out;
  }
  return index.roots;
}

// 按定稿 4.2 规则过滤当前用户的有效机构 ID（供设计器本地预览动态默认值模拟用）。
export function filterUserOrgIdsForDefault(
  userOrgIds: number[],
  index: OrgTreeIndex,
  options: {
    rootOrgId?: number | "CURRENT_USER_ORG";
    excludeVirtualRoot?: boolean;
  },
): number[] {
  const { rootOrgId = VIRTUAL_ROOT_ORG_ID, excludeVirtualRoot = true } = options;
  const seen = new Set<number>();
  const filtered: number[] = [];
  for (const id of userOrgIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    if (excludeVirtualRoot && id === VIRTUAL_ROOT_ORG_ID) continue;
    if (
      typeof rootOrgId === "number" &&
      rootOrgId !== VIRTUAL_ROOT_ORG_ID &&
      !isOrgDescendantOrSelf(id, rootOrgId, index.parentMap)
    ) {
      continue;
    }
    filtered.push(id);
  }
  return filtered;
}

// 从组织树索引构造 OrgDisplayItem（用于本地回显兜底）。
export function orgDisplayFromIndex(id: number, index: OrgTreeIndex): OrgDisplayItem {
  const node = index.nodeMap.get(id);
  if (!node) {
    return {
      id,
      name: `已删除部门(ID:${id})`,
      parentId: null,
      fullPath: `已删除部门(ID:${id})`,
      deleted: true,
    };
  }
  return {
    id: node.id,
    name: node.name,
    parentId: node.parentId,
    fullPath: index.fullPathMap.get(id) ?? node.name,
    deleted: false,
  };
}

// ---- 模块级组织树缓存（按 token 隔离，Promise 去重）----

let cachedToken: string | null = null;
let cachedIndex: OrgTreeIndex | null = null;
let inflight: Promise<OrgTreeIndex> | null = null;

export function getCachedOrgTreeIndex(): OrgTreeIndex | null {
  const token = getToken() ?? "";
  return cachedToken === token ? cachedIndex : null;
}

export async function loadOrgTreeIndex(): Promise<OrgTreeIndex> {
  const token = getToken() ?? "";
  if (cachedToken === token && cachedIndex) return cachedIndex;
  if (cachedToken === token && inflight) return inflight;

  cachedToken = token;
  cachedIndex = null;
  inflight = getOrgTree()
    .then((roots) => {
      const idx = indexOrgTree(roots);
      if (cachedToken === token) cachedIndex = idx;
      return idx;
    })
    .finally(() => {
      if (cachedToken === token) inflight = null;
    });
  return inflight;
}

// React hook：按需拉取并订阅缓存的组织树索引。enabled=false 时不发请求。
export function useOrgTreeIndex(enabled = true): {
  index: OrgTreeIndex;
  loading: boolean;
} {
  const initial = enabled ? getCachedOrgTreeIndex() : null;
  const [index, setIndex] = useState<OrgTreeIndex>(() => initial ?? EMPTY_INDEX);
  const [loaded, setLoaded] = useState<boolean>(() => initial != null);

  useEffect(() => {
    if (!enabled) return;
    const hit = getCachedOrgTreeIndex();
    if (hit) {
      void Promise.resolve().then(() => {
        setIndex(hit);
        setLoaded(true);
      });
      return;
    }
    let cancelled = false;
    loadOrgTreeIndex()
      .then((idx) => {
        if (!cancelled) {
          setIndex(idx);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { index, loading: enabled && !loaded };
}

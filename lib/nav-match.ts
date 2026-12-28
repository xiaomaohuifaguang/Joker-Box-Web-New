import type { PermissionNavNode, PermissionRoute } from "@/types";

// 导航匹配与路由守卫匹配（基于 myAccess 的 menus 与 routes）。

export interface MenuLeaf {
  menu: PermissionNavNode;
  /** 祖先导航节点名（从顶级到直接父级） */
  parents: string[];
}

/** 规范化 query 串（非空且不以 ? 开头时自动补 ?）。 */
function normalizeSearch(search?: string): string {
  const s = search?.trim() ?? "";
  if (!s) return "";
  return s.startsWith("?") ? s : `?${s}`;
}

/** 拆分可能包含 ? 的路径为 [pathname, search]。 */
function splitRoutePath(fullPath: string): [string, string] {
  const idx = fullPath.indexOf("?");
  if (idx < 0) return [fullPath, ""];
  return [fullPath.slice(0, idx), fullPath.slice(idx)];
}

/** 把导航菜单树拍平成有真实路径的叶子节点（跳过 path 为空的 DIR 分组）。 */
export function flattenMenuLeaves(
  items: PermissionNavNode[],
  parents: string[] = [],
): MenuLeaf[] {
  return items.flatMap((item) => {
    if (item.children?.length) {
      return flattenMenuLeaves(item.children, [...parents, item.name]);
    }
    if (!item.path) return [];
    return [{ menu: item, parents }];
  });
}

/**
 * 精确匹配已授权路由（MENU + ROUTE）：
 * 1) 带 query 时优先匹配含 `?` 的路由（`pathname + search === r.path`）；
 * 2) 否则匹配不含 `?` 的路由（`pathname === r.path`）。
 */
export function matchAuthorizedRoute(
  routes: readonly PermissionRoute[],
  pathname: string,
  search?: string,
): PermissionRoute | undefined {
  const query = normalizeSearch(search);
  if (query) {
    const full = `${pathname}${query}`;
    const exactQuery = routes.find((r) => r.path.includes("?") && r.path === full);
    if (exactQuery) return exactQuery;
  }
  return routes.find((r) => !r.path.includes("?") && r.path === pathname);
}

/** 当前 URL 是否在已授权 routes 集合内（前台/后台守卫共用）。 */
export function hasRouteAccess(
  routes: readonly PermissionRoute[],
  pathname: string,
  search?: string,
): boolean {
  return matchAuthorizedRoute(routes, pathname, search) !== undefined;
}

/**
 * 当前路由在导航菜单树中命中的叶子条目：
 * 1) 带 query 时优先精确匹配 `pathname + search`；
 * 2) 否则对不含 `?` 的叶子路径做 `pathname === path || pathname.startsWith(path + "/")` 最长匹配。
 */
export function findActiveLeafEntry(
  items: PermissionNavNode[],
  pathname: string,
  search?: string,
): MenuLeaf | undefined {
  const leaves = flattenMenuLeaves(items);
  const query = normalizeSearch(search);
  if (query) {
    const full = `${pathname}${query}`;
    const exact = leaves.find((leaf) => leaf.menu.path === full);
    if (exact) return exact;
  }
  return leaves
    .filter((leaf) => {
      const p = leaf.menu.path;
      if (!p || p.includes("?")) return false;
      return pathname === p || pathname.startsWith(p + "/");
    })
    .sort((a, b) => (b.menu.path?.length ?? 0) - (a.menu.path?.length ?? 0))[0];
}

/** 当前路由在导航菜单树中命中的叶子路径（最长匹配）。 */
export function findActiveLeaf(
  items: PermissionNavNode[],
  pathname: string,
  search?: string,
): string | undefined {
  return findActiveLeafEntry(items, pathname, search)?.menu.path ?? undefined;
}

/** 当前路由在导航菜单树中命中的菜单对象。 */
export function findActiveMenu(
  items: PermissionNavNode[],
  pathname: string,
  search?: string,
): PermissionNavNode | undefined {
  return findActiveLeafEntry(items, pathname, search)?.menu;
}

/**
 * 结合 routes[].activeMenu 解析侧边栏/顶栏应高亮的菜单路径：
 * ROUTE 非菜单路由命中后自动高亮其 activeMenu（或最近 MENU 祖先）。
 */
export function resolveActiveMenuPath(
  menus: PermissionNavNode[],
  routes: readonly PermissionRoute[],
  pathname: string,
  search?: string,
): string | undefined {
  const route = matchAuthorizedRoute(routes, pathname, search);
  if (route) {
    const target = route.activeMenu || route.path;
    const [tPath, tSearch] = splitRoutePath(target);
    return findActiveLeaf(menus, tPath, tSearch) ?? target;
  }
  return findActiveLeaf(menus, pathname, search);
}

/** 菜单项自身或其后代是否命中 activePath。 */
export function menuContains(
  item: PermissionNavNode,
  activePath: string | undefined,
): boolean {
  if (!activePath) return false;
  return item.children?.length
    ? item.children.some((child) => menuContains(child, activePath))
    : item.path === activePath;
}

/** 当前路由在菜单树中的完整面包屑路径链；未命中返回空数组。 */
function findMenuTrail(
  items: PermissionNavNode[],
  pathname: string,
  search?: string,
): string[] {
  const leaf = findActiveLeafEntry(items, pathname, search);
  return leaf ? [...leaf.parents, leaf.menu.name] : [];
}

/** 结合 routes 与 activeMenu 计算完整面包屑路径链（ROUTE 会追加自身名称）。 */
export function findNavTrail(
  menus: PermissionNavNode[],
  routes: readonly PermissionRoute[],
  pathname: string,
  search?: string,
): string[] {
  const route = matchAuthorizedRoute(routes, pathname, search);
  if (route) {
    if (route.type === "ROUTE") {
      const baseTrail = route.activeMenu
        ? (() => {
            const [tPath, tSearch] = splitRoutePath(route.activeMenu);
            return findMenuTrail(menus, tPath, tSearch);
          })()
        : [];
      if (baseTrail.length === 0) return [route.name];
      return baseTrail[baseTrail.length - 1] === route.name
        ? baseTrail
        : [...baseTrail, route.name];
    }
    const [tPath, tSearch] = splitRoutePath(route.path);
    const trail = findMenuTrail(menus, tPath, tSearch);
    return trail.length > 0 ? trail : [route.name];
  }
  return findMenuTrail(menus, pathname, search);
}

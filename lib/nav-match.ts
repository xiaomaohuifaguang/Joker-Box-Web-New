import type { Menu } from "@/types";

// 导航匹配（前台顶栏/侧栏、后台侧栏、移动菜单、全局搜索共用）。

export interface MenuLeaf {
  menu: Menu;
  /** 祖先菜单名（从顶级到直接父级） */
  parents: string[];
}

/** 把菜单树拍平成叶子节点（父级通常没有真实页面，不作为导航目标）。 */
export function flattenMenuLeaves(items: Menu[], parents: string[] = []): MenuLeaf[] {
  return items.flatMap((item) =>
    item.children?.length
      ? flattenMenuLeaves(item.children, [...parents, item.name])
      : [{ menu: item, parents }],
  );
}

/** 规范化 query 串（非空且不以 ? 开头时自动补 ?）。 */
function normalizeSearch(search?: string): string {
  const s = search?.trim() ?? "";
  if (!s) return "";
  return s.startsWith("?") ? s : `?${s}`;
}

/**
 * 当前路由命中的叶子条目：
 * 1) 带 query 时优先精确匹配 `pathname + search`（解决动态表单等「同 path 不同 query」场景）；
 * 2) 否则对不含 `?` 的叶子路径做 `pathname === path || pathname.startsWith(path + "/")` 最长匹配；
 * 3) 完全相同的重复路由按菜单树排序第一条生效。
 */
export function findActiveLeafEntry(
  items: Menu[],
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
      if (p.includes("?")) return false;
      return pathname === p || pathname.startsWith(p + "/");
    })
    .sort((a, b) => b.menu.path.length - a.menu.path.length)[0];
}

/**
 * 当前路由命中的叶子路径：取最长匹配。
 * 菜单路径可能互为前缀（/process/application 与 /process/application/oa），
 * 裸 startsWith 会同时点亮两项，所以只认最具体的一项。
 */
export function findActiveLeaf(items: Menu[], pathname: string, search?: string): string | undefined {
  return findActiveLeafEntry(items, pathname, search)?.menu.path;
}

/** 当前路由命中的菜单对象（供动态标题/图标/副标题/浏览器页签复用）。 */
export function findActiveMenu(
  items: Menu[],
  pathname: string,
  search?: string,
): Menu | undefined {
  return findActiveLeafEntry(items, pathname, search)?.menu;
}

/** 菜单项自身或其后代是否命中 activePath。 */
export function menuContains(item: Menu, activePath: string | undefined): boolean {
  if (!activePath) return false;
  return item.children?.length
    ? item.children.some((child) => menuContains(child, activePath))
    : item.path === activePath;
}

/** 当前路由在菜单树中的完整面包屑路径链（从顶级到当前叶子）；未命中返回空数组。 */
export function findMenuTrail(items: Menu[], pathname: string, search?: string): string[] {
  const leaf = findActiveLeafEntry(items, pathname, search);
  return leaf ? [...leaf.parents, leaf.menu.name] : [];
}

/** 菜单树（任意层级）中是否有 path 完全等于 pathname 的项。路由守卫（前台/后台）共用。 */
export function hasMenuPath(menus: Menu[], pathname: string): boolean {
  return menus.some(
    (m) => m.path === pathname || (!!m.children?.length && hasMenuPath(m.children, pathname)),
  );
}

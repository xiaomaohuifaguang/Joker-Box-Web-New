// 统一权限资源体系类型（对应 /permission/* 与角色权限绑定接口）。
// 彻底替代旧 types/menu.ts 与 types/menu-manager.ts；前端零 superAdmin 感知，统一按后端快照驱动。

/** 所属端：ADMIN 后台管理端 / FRONT 前台应用端。 */
export const PERMISSION_SCOPE = {
  ADMIN: "ADMIN",
  FRONT: "FRONT",
} as const;
export type PermissionScope = (typeof PERMISSION_SCOPE)[keyof typeof PERMISSION_SCOPE];

/** 所属端选项（配置驱动）。 */
export const PERMISSION_SCOPES: { value: PermissionScope; label: string }[] = [
  { value: PERMISSION_SCOPE.FRONT, label: "前台权限" },
  { value: PERMISSION_SCOPE.ADMIN, label: "后台权限" },
];

/** 取 scope 的显示标签。 */
export function permissionScopeLabel(scope: PermissionScope): string {
  return PERMISSION_SCOPES.find((s) => s.value === scope)?.label ?? "权限";
}

/** 节点类型：DIR 目录 / MENU 菜单页 / ROUTE 非菜单路由 / BUTTON 按钮权限点。 */
export type PermissionType = "DIR" | "MENU" | "ROUTE" | "BUTTON";

/** 访问策略：ROLE 按角色授权 / LOGIN 已登录放行 / PUBLIC 匿名公开（ADMIN 端禁配 PUBLIC）。 */
export type AccessMode = "ROLE" | "LOGIN" | "PUBLIC";

/** 状态："1" 启用 / "0" 停用。 */
export type PermissionStatus = "1" | "0";

export const PERMISSION_TYPE_OPTIONS: {
  value: PermissionType;
  label: string;
  hint: string;
}[] = [
  { value: "DIR", label: "目录", hint: "导航分组容器，不直接对应页面，不绑定 API" },
  { value: "MENU", label: "菜单", hint: "出现在侧边栏/顶栏，并受路由守卫管控" },
  { value: "ROUTE", label: "路由", hint: "非菜单页面（详情/设计器），支持高亮归属菜单" },
  { value: "BUTTON", label: "按钮", hint: "严格叶子节点，以权限码控权并绑定写操作 API" },
];

export const ACCESS_MODE_OPTIONS: {
  value: AccessMode;
  label: string;
  hint: string;
}[] = [
  { value: "ROLE", label: "按角色授权", hint: "需在角色管理中显式勾选授权" },
  { value: "LOGIN", label: "登录后放行", hint: "已登录用户即可访问（后台端仍需后台身份）" },
  { value: "PUBLIC", label: "匿名公开", hint: "未登录也可访问（仅前台端可配）" },
];

/** 合法父子约束（单一真相源，供权限树拖拽与表单校验共用）。parentType 为 null 表示根节点 parentId=0。 */
export function canAcceptPermissionChild(
  parentType: PermissionType | null,
  childType: PermissionType,
): boolean {
  if (parentType === null) return childType !== "BUTTON";
  if (parentType === "DIR") return childType !== "BUTTON";
  if (parentType === "MENU") return childType !== "DIR";
  if (parentType === "ROUTE") return childType === "ROUTE" || childType === "BUTTON";
  return false;
}

/** 返回某父节点类型下允许创建的子节点类型列表。 */
export function allowedChildTypes(parentType: PermissionType | null): PermissionType[] {
  return PERMISSION_TYPE_OPTIONS.map((o) => o.value).filter((t) =>
    canAcceptPermissionChild(parentType, t),
  );
}

// ---- 运行态快照（GET /permission/myAccess?scope=ADMIN|FRONT） ----

/** 侧边栏/顶栏导航树节点（后端已裁剪空目录）。 */
export interface PermissionNavNode {
  id: number;
  parentId: number;
  type: "DIR" | "MENU";
  name: string;
  path: string | null;
  icon?: string | null;
  description?: string | null;
  sort: number;
  children?: PermissionNavNode[];
}

/** 已授权路由项（MENU + ROUTE），供守卫匹配、activeMenu 高亮与页头元信息复用。 */
export interface PermissionRoute {
  id: number;
  parentId: number;
  type: "MENU" | "ROUTE";
  name: string;
  path: string;
  activeMenu?: string | null;
  icon?: string | null;
  description?: string | null;
}

/** 当前用户按端访问权限快照（不含 superAdmin）。 */
export interface UserAccess {
  scope: PermissionScope;
  menus: PermissionNavNode[];
  routes: PermissionRoute[];
  buttonCodes: string[];
}

// ---- 权限资源管理（/permission/*） ----

/** 权限节点详情（/permission/info 与分页 records 元素）。 */
export interface PermissionRecord {
  id: number;
  parentId: number;
  scope: PermissionScope;
  type: PermissionType;
  name: string;
  code?: string | null;
  path?: string | null;
  activeMenu?: string | null;
  icon?: string | null;
  sort: number;
  accessMode: AccessMode;
  status: PermissionStatus;
  description?: string | null;
  createBy?: number | null;
  createTime: string;
  updateTime: string;
}

/** 权限管理树节点（/permission/tree 元素）。 */
export interface PermissionTreeNode extends PermissionRecord {
  /** 有效启用状态（自身及全部祖先均为启用时为 true）。 */
  effectiveEnabled: boolean;
  children?: PermissionTreeNode[];
}

/** 新增权限节点入参（POST /permission/add）。 */
export interface PermissionCreatePayload {
  parentId?: number;
  scope?: PermissionScope;
  type: PermissionType;
  name: string;
  code?: string | null;
  path?: string | null;
  activeMenu?: string | null;
  icon?: string | null;
  sort?: number;
  accessMode?: AccessMode;
  status?: PermissionStatus;
  description?: string | null;
}

/** 修改权限节点入参（POST /permission/update）。 */
export interface PermissionUpdatePayload extends PermissionCreatePayload {
  id: number;
}

/** 批量排序/改挂单项。 */
export interface PermissionSortItem {
  id: number;
  parentId: number;
  sort: number;
}

/** POST /permission/batchSort 请求体。 */
export interface PermissionBatchSortPayload {
  items: PermissionSortItem[];
}

/** GET /permission/roleChoose 返回 data。 */
export interface RolePermissionChoose {
  checkedIds: number[];
  halfCheckedIds: number[];
}

// ---- 权限节点 / 角色 ↔ API 路径绑定树 ----

/** 绑定树中的 api 路径（加载，/permission/apiPathTree 与 /role/apiPathTreeWithRole 返回）。 */
export interface ApiPathBindItem {
  path: string;
  server: string;
  /** "1" 是 / "0" 否（白名单 api 无需绑定，前端禁用勾选） */
  whiteList: string;
  name: string;
  groupName: string;
  roleBind: boolean;
  createTime?: string;
  updateTime?: string;
  whiteListStr?: string;
}

/** 绑定树中的分组（加载）。 */
export interface ApiPathBindGroup {
  groupName: string;
  apiPaths: ApiPathBindItem[];
}

/** 绑定树中的服务（加载）。 */
export interface ApiPathBindServer {
  server: string;
  groups: ApiPathBindGroup[];
}

/** 保存时回传的 api 路径项。 */
export interface ApiPathSaveItem {
  path: string;
  server: string;
  roleBind?: boolean;
}

/** 保存时回传的分组。 */
export interface ApiPathSaveGroup {
  groupName: string;
  apiPaths: ApiPathSaveItem[];
}

/** 保存时回传的服务。 */
export interface ApiPathSaveServer {
  server: string;
  groups: ApiPathSaveGroup[];
}

/** POST /permission/save 请求体。 */
export interface PermissionSavePayload {
  permission: PermissionUpdatePayload;
  apiPathTree: ApiPathSaveServer[];
}

/** api 路径在选中集合中的唯一 key。 */
export function apiPathKey(server: string, path: string): string {
  return `${server}||${path}`;
}

import { api } from "@/lib/api";
import type {
  ApiPathBindServer,
  PermissionCreatePayload,
  PermissionRecord,
  PermissionSavePayload,
  PermissionScope,
  PermissionSortItem,
  PermissionStatus,
  PermissionTreeNode,
  PermissionUpdatePayload,
  RolePermissionChoose,
  UserAccess,
} from "@/types";

// 统一权限资源接口（/permission/*），彻底替代旧 /menu/*。

// 当前用户按端访问权限快照：GET /permission/myAccess?scope=ADMIN|FRONT（免登录白名单）。
export async function getMyAccess(
  scope: PermissionScope = "FRONT",
): Promise<UserAccess> {
  const { data } = await api.get<UserAccess>("/permission/myAccess", { scope });
  return {
    scope: data?.scope ?? scope,
    menus: data?.menus ?? [],
    routes: data?.routes ?? [],
    buttonCodes: data?.buttonCodes ?? [],
  };
}

// 权限资源管理树（完整四类节点）：GET /permission/tree?scope=&includeDisabled=。
export async function getPermissionTree(
  scope: PermissionScope = "ADMIN",
  includeDisabled = true,
): Promise<PermissionTreeNode[]> {
  const { data } = await api.get<PermissionTreeNode[]>("/permission/tree", {
    scope,
    includeDisabled,
  });
  return data ?? [];
}

// 权限节点详情：GET /permission/info?id=。
export async function getPermissionInfo(id: number): Promise<PermissionRecord> {
  const { data } = await api.get<PermissionRecord>("/permission/info", { id });
  return data;
}

// 权限节点关联 API 路径关系树：GET /permission/apiPathTree?permissionId=。
export async function getPermissionApiPathTree(
  permissionId: number,
): Promise<ApiPathBindServer[]> {
  const { data } = await api.get<ApiPathBindServer[]>(
    "/permission/apiPathTree",
    { permissionId },
  );
  return data ?? [];
}

// 角色已选权限节点集合：GET /permission/roleChoose?roleId=&scope=。
export async function getRolePermissionChoose(
  roleId: number,
  scope: PermissionScope,
): Promise<RolePermissionChoose> {
  const { data } = await api.get<RolePermissionChoose>(
    "/permission/roleChoose",
    { roleId, scope },
  );
  return {
    checkedIds: data?.checkedIds ?? [],
    halfCheckedIds: data?.halfCheckedIds ?? [],
  };
}

// 新增权限节点：POST /permission/add，返回新节点 ID。
export async function addPermission(
  payload: PermissionCreatePayload,
): Promise<number> {
  const { data } = await api.post<number>("/permission/add", { body: payload });
  return data;
}

// 修改权限节点基础信息：POST /permission/update。
export async function updatePermission(
  payload: PermissionUpdatePayload,
): Promise<void> {
  await api.post<unknown>("/permission/update", { body: payload });
}

// 保存权限节点及关联 API：POST /permission/save。
export async function savePermissionWithApi(
  payload: PermissionSavePayload,
): Promise<void> {
  await api.post<unknown>("/permission/save", { body: payload });
}

// 批量拖拽排序/改挂：POST /permission/batchSort，请求体 { items: [{ id, parentId, sort }] }。
export async function batchSortPermissions(
  items: PermissionSortItem[],
): Promise<void> {
  await api.post<unknown>("/permission/batchSort", { body: { items } });
}

// 切换节点启用/停用状态（仅改自身，不级联覆写子节点）：POST /permission/toggleStatus?id=&status=。
export async function togglePermissionStatus(
  id: number,
  status: PermissionStatus,
): Promise<void> {
  await api.post<unknown>("/permission/toggleStatus", {
    params: { id, status },
  });
}

// 删除权限节点：POST /permission/remove?id=(&cascadeButtons=true)。
export async function removePermission(
  id: number,
  cascadeButtons?: boolean,
): Promise<void> {
  await api.post<unknown>("/permission/remove", {
    params: cascadeButtons === undefined ? { id } : { id, cascadeButtons },
  });
}

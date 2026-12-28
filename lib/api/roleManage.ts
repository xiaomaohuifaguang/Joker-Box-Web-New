import { api } from "@/lib/api";
import type {
  ApiPathBindServer,
  Page,
  RoleRecord,
  RolePageParam,
  RoleSavePayload,
} from "@/types";

// 角色管理接口（/role/*）。角色 = 权限包：API 兜底权限 + 权限节点集合（分前后台合并保存）。
// 用户绑定归 user-manager（/user/addRole 等），此处不涉及。

// 角色列表分页：POST /role/queryPage，body 传参。
export async function queryRolePage(
  params: RolePageParam,
): Promise<Page<RoleRecord>> {
  const { data } = await api.post<Page<RoleRecord>>("/role/queryPage", {
    body: params,
  });
  return data;
}

// 新增角色：POST /role/add?roleName=&withRole=，query 传参。withRole 可选（复制源角色 id）。
export async function addRole(roleName: string, withRole?: number): Promise<void> {
  await api.post<unknown>("/role/add", {
    params: { roleName, withRole },
  });
}

// 删除角色（软）：POST /role/delete?roleId=。有绑定（用户/权限/api）则失败。
export async function deleteRole(roleId: number): Promise<void> {
  await api.post<unknown>("/role/delete", { params: { roleId } });
}

// 强制删除（级联删绑定）：POST /role/destroy?roleId=。
export async function destroyRole(roleId: number): Promise<void> {
  await api.post<unknown>("/role/destroy", { params: { roleId } });
}

// 角色详情：GET /role/info?roleId=。返回 RoleRecord（含 builtIn / permissionReadonly）。
export async function getRoleInfo(roleId: number): Promise<RoleRecord> {
  const { data } = await api.get<RoleRecord>("/role/info", { roleId });
  return data;
}

// 角色关联 api 路径关系树：GET /role/apiPathTreeWithRole?roleId=。
export async function getRoleApiPathTree(
  roleId: number,
): Promise<ApiPathBindServer[]> {
  const { data } = await api.get<ApiPathBindServer[]>(
    "/role/apiPathTreeWithRole",
    { roleId },
  );
  return data ?? [];
}

// 角色保存：POST /role/save，body { role, apiPathTree, permissionIds }。
// permissionIds 为前后台选中权限节点 id 合并提交。
export async function saveRole(payload: RoleSavePayload): Promise<void> {
  await api.post<unknown>("/role/save", { body: payload });
}

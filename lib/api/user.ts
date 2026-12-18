import { api } from "@/lib/api";
import type {
  Page,
  SelectorUser,
  UserOrgItem,
  UserRecord,
  UserRole,
  UserScopeSelectorParam,
} from "@/types";

// 用户管理接口（/user/*）。区别于 lib/api/auth.ts 的当前登录用户接口（/auth/*）。

// 用户列表分页：POST /user/queryPage，body 传参。orgId 为空（虚拟根 -1）时省略 = 全部用户。
export async function queryUserPage(params: {
  search?: string;
  roleId?: number;
  orgId?: number;
  current: number;
  size: number;
}): Promise<Page<UserRecord>> {
  const { data } = await api.post<Page<UserRecord>>("/user/queryPage", {
    body: params,
  });
  return data;
}

// 用户详情：GET /user/userInfo?userId=，query 传参。
// 不命名 getUserInfo，以免与 lib/api/auth.ts 的当前登录用户接口（/auth/userInfo）撞名。
export async function getUserDetail(userId: number | string): Promise<UserRecord> {
  const { data } = await api.get<UserRecord>("/user/userInfo", { userId });
  return data;
}

// 删除用户：POST /user/delete?userId=，判断 code 即可。
export async function deleteUser(userId: number | string): Promise<void> {
  await api.post<unknown>("/user/delete", { params: { userId } });
}

// 重置密码：POST /user/resetPassword?userId=，判断 code 即可。
export async function resetPassword(userId: number | string): Promise<void> {
  await api.post<unknown>("/user/resetPassword", { params: { userId } });
}

// 用户已绑定角色：GET /user/roles?userId=。
export async function getUserRoles(userId: number | string): Promise<UserRole[]> {
  const { data } = await api.get<UserRole[]>("/user/roles", { userId });
  return data;
}

// 添加角色绑定：POST /user/addRole?userId=&roleId=，判断 code 即可。
export async function addUserRole(
  userId: number | string,
  roleId: number | string,
): Promise<void> {
  await api.post<unknown>("/user/addRole", { params: { userId, roleId } });
}

// 删除角色绑定：POST /user/deleteRole?userId=&roleId=，判断 code 即可。
export async function removeUserRole(
  userId: number | string,
  roleId: number | string,
): Promise<void> {
  await api.post<unknown>("/user/deleteRole", { params: { userId, roleId } });
}

// 用户已绑定机构：GET /user/orgs?userId=。
export async function getUserOrgs(userId: number | string): Promise<UserOrgItem[]> {
  const { data } = await api.get<UserOrgItem[]>("/user/orgs", { userId });
  return data;
}

// 添加机构绑定：POST /user/addOrg?userId=&orgId=，判断 code 即可。
export async function addUserOrg(
  userId: number | string,
  orgId: number | string,
): Promise<void> {
  await api.post<unknown>("/user/addOrg", { params: { userId, orgId } });
}

// 删除机构绑定：POST /user/deleteOrg?userId=&orgId=，判断 code 即可。
export async function removeUserOrg(
  userId: number | string,
  orgId: number | string,
): Promise<void> {
  await api.post<unknown>("/user/deleteOrg", { params: { userId, orgId } });
}

// 动态人员选择器（搜索）：GET /user/selectorUserWithInfo?search=，query 传参。
// search 可为空/不传，返回默认前 10 条。
export async function selectorUserWithInfo(search?: string): Promise<SelectorUser[]> {
  const { data } = await api.get<SelectorUser[]>("/user/selectorUserWithInfo", {
    search,
  });
  return data ?? [];
}

// 动态人员选择器初始化（按已存 ids 拉回展示名及所属部门）：POST /user/selectorInitByIds，body List<Integer>。
export async function selectorInitByIds(ids: number[]): Promise<SelectorUser[]> {
  if (ids.length === 0) return [];
  const { data } = await api.post<SelectorUser[]>("/user/selectorInitByIds", {
    body: ids,
  });
  return data ?? [];
}

// 按部门/角色/关键字范围筛选人员选择器：POST /user/selectorByScope，body UserScopeSelectorParam。
export async function selectorUserByScope(
  params: UserScopeSelectorParam,
): Promise<SelectorUser[]> {
  const { data } = await api.post<SelectorUser[]>("/user/selectorByScope", {
    body: params,
  });
  return data ?? [];
}

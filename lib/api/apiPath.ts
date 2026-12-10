import { api } from "@/lib/api";
import type { ApiPath, Cascade, Page, SelectOption } from "@/types";

// api 列表分页：POST /apiPath/queryPage，body 传参。
export async function queryApiPathPage(params: {
  search?: string;
  roleId?: number;
  server?: string;
  groupName?: string;
  size: number;
  current: number;
}): Promise<Page<ApiPath>> {
  const { data } = await api.post<Page<ApiPath>>("/apiPath/queryPage", {
    body: params,
  });
  return data;
}

// api 信息：GET /apiPath/info?server=&path=，query 传参。
export async function getApiPathInfo(
  server: string,
  path: string,
): Promise<ApiPath> {
  const { data } = await api.get<ApiPath>("/apiPath/info", { server, path });
  return data;
}

// api 更新（仅白名单）：POST /apiPath/update，body 传参。判断 code 即可。
export async function updateApiPath(params: {
  server: string;
  path: string;
  whiteList: string;
}): Promise<void> {
  await api.post<unknown>("/apiPath/update", { body: params });
}

// 角色选择器：GET /role/selector，无参。
// 后端 SelectOption.key 可能为数字 ID，统一归一化为 string 供下拉组件与比对使用。
export async function getRoleSelector(): Promise<SelectOption[]> {
  const { data } = await api.get<{ key: unknown; value: string }[]>("/role/selector");
  return (data ?? []).map((item) => ({
    key: String(item.key),
    value: item.value,
  }));
}

// 服务->分组级联：GET /apiPath/cascadeServerGroup，无参。
// 第一层=服务，子层=分组。
export async function cascadeServerGroup(): Promise<Cascade[]> {
  const { data } = await api.get<Cascade[]>("/apiPath/cascadeServerGroup");
  return data;
}

// 扫描并同步当前服务 API 路径：POST /apiPath/sync，无参。返回同步条数。
export async function syncApiPaths(): Promise<number> {
  const { data } = await api.post<number>("/apiPath/sync");
  return data ?? 0;
}

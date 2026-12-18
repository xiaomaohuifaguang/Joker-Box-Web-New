import { api } from "@/lib/api";
import type { Org, OrgDetail, OrgDisplayItem, OrgTree, Page } from "@/types";

// 分页查询机构：POST /org/queryPage。
// parentId 为虚拟根 id（-1）时查顶级机构。
export async function queryOrgPage(params: {
  parentId?: number | null;
  size: number;
  current: number;
  search?: string;
}): Promise<Page<Org>> {
  const { data } = await api.post<Page<Org>>("/org/queryPage", {
    body: {
      parentId: params.parentId ?? -1,
      size: params.size,
      current: params.current,
      search: params.search,
    },
  });
  return data;
}

// 机构树：GET /org/getOrgTree，无参。
// 后端返回单个虚拟根节点（id=-1, name="全部"），作为树的第一层单节点（[data]）；兼容直接返回数组。
export async function getOrgTree(): Promise<OrgTree[]> {
  const { data } = await api.get<OrgTree | OrgTree[]>("/org/getOrgTree");
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
}

// 新增：POST /org/add。parentId=-1 表示根级。
export async function addOrg(params: {
  parentId: number;
  name: string;
}): Promise<void> {
  await api.post<unknown>("/org/add", { body: params });
}

// 删除：POST /org/remove?id=，query 传参，判断 code 即可（无 data）。
export async function removeOrg(id: number): Promise<void> {
  await api.post<unknown>("/org/remove", { params: { id } });
}

// 修改：POST /org/update。
export async function updateOrg(params: {
  id: number;
  parentId: number;
  name: string;
}): Promise<void> {
  await api.post<unknown>("/org/update", { body: params });
}

// 详情：GET /org/info?id=，query 传参。
export async function getOrgInfo(id: number): Promise<OrgDetail> {
  const { data } = await api.get<OrgDetail>("/org/info", { id });
  return data;
}

// 组织机构选择器按 ID 批量回显：POST /org/selectorInitByIds，body List<Integer>。
export async function selectorOrgInitByIds(ids: number[]): Promise<OrgDisplayItem[]> {
  if (ids.length === 0) return [];
  const { data } = await api.post<OrgDisplayItem[]>("/org/selectorInitByIds", {
    body: ids,
  });
  return data ?? [];
}

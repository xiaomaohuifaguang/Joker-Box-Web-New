import { api } from "@/lib/api";
import type { Page, WebsitePageParam, WebsiteRecord } from "@/types";

// 网站收藏管理接口（/website/*）。分组无实体，groupName 是网站字段。

// 网站分页：POST /website/queryPage，body 传参。
export async function queryWebsitePage(
  params: WebsitePageParam,
): Promise<Page<WebsiteRecord>> {
  const { data } = await api.post<Page<WebsiteRecord>>("/website/queryPage", {
    body: params,
  });
  return data;
}

// 详情：GET /website/info?id=，query 传参。
export async function getWebsiteInfo(id: number): Promise<WebsiteRecord> {
  const { data } = await api.get<WebsiteRecord>("/website/info", { id });
  return data;
}

// 新增收藏：POST /website/add，body 传 WebsiteCreateDTO，返回新 ID。
export async function addWebsite(
  website: Omit<WebsiteRecord, "id" | "createTime" | "updateTime">,
): Promise<number> {
  const { data } = await api.post<number>("/website/add", { body: website });
  return data;
}

// 删除收藏：POST /website/delete?id=，query 传参。
export async function deleteWebsite(id: number): Promise<void> {
  await api.post<unknown>("/website/delete", { params: { id } });
}

// 修改收藏：POST /website/update，body 传 WebsiteUpdateDTO（含 id）。
export async function updateWebsite(
  website: Omit<WebsiteRecord, "createTime" | "updateTime">,
): Promise<void> {
  await api.post<unknown>("/website/update", { body: website });
}

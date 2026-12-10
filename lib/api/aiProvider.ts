import { api } from "@/lib/api";
import type {
  AiProvider,
  AiProviderCreateInput,
  AiProviderPageParam,
  AiProviderUpdateInput,
  Page,
} from "@/types";

/** ai供应商分页查询：POST /ai/provider/queryPage */
export async function queryAiProviderPage(
  params: AiProviderPageParam,
): Promise<Page<AiProvider>> {
  const { data } = await api.post<Page<AiProvider>>("/ai/provider/queryPage", {
    body: params,
  });
  return data;
}

/** ai供应商新增：POST /ai/provider/add */
export async function addAiProvider(
  aiProvider: AiProviderCreateInput,
): Promise<void> {
  await api.post<unknown>("/ai/provider/add", { body: aiProvider });
}

/** ai供应商删除：POST /ai/provider/remove?id=，query 传参 */
export async function removeAiProvider(id: number): Promise<void> {
  await api.post<unknown>("/ai/provider/remove", { params: { id } });
}

/** ai供应商修改：POST /ai/provider/update */
export async function updateAiProvider(
  aiProvider: AiProviderUpdateInput,
): Promise<void> {
  await api.post<unknown>("/ai/provider/update", { body: aiProvider });
}

/** ai供应商获取详情：GET /ai/provider/info?id=，query 传参 */
export async function getAiProviderInfo(id: number): Promise<AiProvider> {
  const { data } = await api.get<AiProvider>("/ai/provider/info", { id });
  return data;
}
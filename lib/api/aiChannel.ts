import { api } from "@/lib/api";
import type {
  AiChannel,
  AiChannelInput,
  AiChannelModel,
  AiChannelPageParam,
  AiChannelProbeInput,
  AiChannelUpdateInput,
  Page,
} from "@/types";

/** ai模型渠道分页查询：POST /ai/channel/queryPage */
export async function queryAiChannelPage(
  params: AiChannelPageParam,
): Promise<Page<AiChannel>> {
  const { data } = await api.post<Page<AiChannel>>("/ai/channel/queryPage", {
    body: params,
  });
  return data;
}

/** ai模型渠道新增：POST /ai/channel/add */
export async function addAiChannel(aiChannel: AiChannelInput): Promise<void> {
  await api.post<unknown>("/ai/channel/add", { body: aiChannel });
}

/** 测试渠道连通性：POST /ai/channel/test（编辑态传 channelId 可复用已加密密钥） */
export async function testAiChannel(probe: AiChannelProbeInput): Promise<boolean> {
  const { data } = await api.post<boolean>("/ai/channel/test", { body: probe });
  return data === true;
}

/** 拉取远端渠道可用模型：POST /ai/channel/models（编辑态传 channelId 可复用已加密密钥） */
export async function getAiChannelModels(
  probe: AiChannelProbeInput,
): Promise<AiChannelModel[]> {
  const { data } = await api.post<AiChannelModel[]>("/ai/channel/models", {
    body: probe,
  });
  return data ?? [];
}

/** ai模型渠道删除：POST /ai/channel/remove?id=，query 传参 */
export async function removeAiChannel(id: number): Promise<void> {
  await api.post<unknown>("/ai/channel/remove", { params: { id } });
}

/** ai模型渠道修改：POST /ai/channel/update */
export async function updateAiChannel(
  aiChannel: AiChannelUpdateInput,
): Promise<void> {
  await api.post<unknown>("/ai/channel/update", { body: aiChannel });
}

/** ai模型渠道获取详情：GET /ai/channel/info?id=，query 传参 */
export async function getAiChannelInfo(id: number): Promise<AiChannel> {
  const { data } = await api.get<AiChannel>("/ai/channel/info", { id });
  return data;
}
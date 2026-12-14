
import type { AiModel } from "./ai-model";

/** ai模型渠道（后端 VO 不返回明文 apiKey，改为 apiKeyMasked + hasApiKey） */
export interface AiChannel {
  /** 渠道id */
  id: number;
  /** 渠道名称 */
  name?: string;
  /** 供应商id */
  providerId?: number;
  /** 自定义baseurl */
  baseUrl?: string;
  /** API Key 脱敏展示值 */
  apiKeyMasked?: string;
  /** 是否已配置 API Key */
  hasApiKey?: boolean;
  /** 是否自定义渠道 */
  isCustom?: boolean;
  /** 供应商名称 */
  providerName?: string;
  /** 供应商BaseUrl */
  providerBaseUrl?: string;
  /** 渠道模型列表 */
  models?: AiChannelModel[];
}

/** 渠道新增入参（/ai/channel/add） */
export interface AiChannelInput {
  name: string;
  providerId?: number;
  baseUrl?: string;
  /** 明文提交，入库前后端自动加密 */
  apiKey?: string;
  models?: AiChannelModel[];
}

/** 渠道修改入参（/ai/channel/update）。apiKey 留空/不传表示保留原密钥不变。 */
export interface AiChannelUpdateInput extends AiChannelInput {
  id: number;
}

/** 渠道探测入参（/ai/channel/test 与 /ai/channel/models）。编辑态传 channelId 且不传 apiKey 时复用已加密密钥。 */
export interface AiChannelProbeInput {
  channelId?: number;
  providerId?: number;
  baseUrl?: string;
  apiKey?: string;
}

/** 渠道可用模型：接口仅同步名称、模型标识和图形理解能力 */
export type AiChannelModel = Pick<AiModel, "name" | "model" | "vision">;

export interface AiChannelPageParam {
  search?: string;
  current: number;
  size: number;
}
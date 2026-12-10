
/** ai供应商 */
export interface AiProvider {
  /** 供应商id */
  id: number;
  /** 供应商名称 */
  name?: string;
  /** 供应商baseurl */
  baseUrl?: string;
}

/** 新增供应商入参（/ai/provider/add） */
export interface AiProviderCreateInput {
  name: string;
  baseUrl: string;
}

/** 修改供应商入参（/ai/provider/update） */
export interface AiProviderUpdateInput extends AiProviderCreateInput {
  id: number;
}

export interface AiProviderPageParam {
  search?: string;
  current: number;
  size: number;
}
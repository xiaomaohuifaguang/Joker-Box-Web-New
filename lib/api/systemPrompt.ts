import { api } from "@/lib/api";
import type {
  Page,
  SystemPrompt,
  SystemPromptPageParam,
  SystemPromptPayload,
  SystemPromptUpdatePayload,
} from "@/types";

// 系统提示（全局公告）管理接口（/systemPrompt/*）。函数名加 sys 前缀，与 aiSystemPrompt.ts
// （/ai/systemPrompt/*，AI 提示词）的同名导出区分——两者是不同功能。

// 分页查询：POST /systemPrompt/queryPage，body { search?, activeOnly?, current, size }。
export async function querySysPromptPage(
  params: SystemPromptPageParam,
): Promise<Page<SystemPrompt>> {
  const { data } = await api.post<Page<SystemPrompt>>(
    "/systemPrompt/queryPage",
    { body: params },
  );
  return data;
}

// 详情：GET /systemPrompt/info?id=（查看/编辑弹窗用）。
export async function getSysPromptInfo(id: number): Promise<SystemPrompt> {
  const { data } = await api.get<SystemPrompt>("/systemPrompt/info", { id });
  return data;
}

// 新增：POST /systemPrompt/add，body { prompt, deadTime }，返回新 ID。
export async function addSysPrompt(
  payload: SystemPromptPayload,
): Promise<number> {
  const { data } = await api.post<number>("/systemPrompt/add", {
    body: payload,
  });
  return data;
}

// 修改：POST /systemPrompt/update，body { id, prompt, deadTime }。
export async function updateSysPrompt(
  payload: SystemPromptUpdatePayload,
): Promise<void> {
  await api.post<unknown>("/systemPrompt/update", { body: payload });
}

// 前台全局公告横幅：GET /systemPrompt/active，无参（白名单接口，未登录可调）→ 生效中的公告列表。
export async function listActiveSysPrompts(opts?: {
  silent?: boolean;
}): Promise<SystemPrompt[]> {
  const { data } = await api.get<SystemPrompt[]>(
    "/systemPrompt/active",
    undefined,
    opts,
  );
  return data;
}

// 删除：POST /systemPrompt/remove?id=，query 传参。
export async function removeSysPrompt(id: number): Promise<void> {
  await api.post<unknown>("/systemPrompt/remove", { params: { id } });
}

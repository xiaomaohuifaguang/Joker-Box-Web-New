import { api, ApiError } from "@/lib/api";
import type {
  CustomFieldActionPayload,
  DynamicForm,
  DynamicFormInstance,
  DynamicFormInstancePageParam,
  DynamicFormPageParam,
  DynamicFormPublishedVersion,
  DynamicFormSavePayload,
  FieldTypeDescriptor,
  Page,
} from "@/types";

// 动态表单接口（/dynamicForm/*）。
// info / publishedForms / instance/info / fieldTypes 走 GET query；remove / deploy / stop 走 POST query；其余 POST + JSON body。

// 分页：POST /dynamicForm/queryPage。
export async function queryDynamicFormPage(
  params: DynamicFormPageParam,
): Promise<Page<DynamicForm>> {
  const { data } = await api.post<Page<DynamicForm>>(
    "/dynamicForm/queryPage",
    { body: params },
  );
  return data;
}

// 详情：GET /dynamicForm/info?id=&version=&resolveDefault=
// （编辑回显 / 发布态只读查看；version 省略时已发布取线上版、草稿/停用取 DRAFT；
//  resolveDefault=true 时后端解析动态默认值并水合默认展示信息，填报态使用）。
export async function getDynamicFormInfo(
  id: string,
  version?: string,
  resolveDefault?: boolean,
): Promise<DynamicForm> {
  const params: Record<string, string | number | undefined> = { id };
  if (version) params.version = version;
  if (resolveDefault) params.resolveDefault = "true";
  const { data } = await api.get<DynamicForm>("/dynamicForm/info", params);
  return data;
}

// 字段类型元数据：GET /dynamicForm/fieldTypes（含 19 种基础字段与全部已注册 CUSTOM 组件）。
export async function getDynamicFormFieldTypes(): Promise<FieldTypeDescriptor[]> {
  const { data } = await api.get<FieldTypeDescriptor[]>("/dynamicForm/fieldTypes");
  return data ?? [];
}

// 自定义组件字段通用后端动作：POST /dynamicForm/custom/action。
export async function invokeCustomFieldAction<T = unknown>(
  payload: CustomFieldActionPayload,
): Promise<T> {
  const { data } = await api.post<T>("/dynamicForm/custom/action", {
    body: payload,
  });
  return data;
}

// 新增草稿：POST /dynamicForm/add，body 同 SavePayload（无 id）。返回新表单 ID。
export async function addDynamicForm(
  payload: DynamicFormSavePayload,
): Promise<string> {
  const { data } = await api.post<string>("/dynamicForm/add", {
    body: payload,
  });
  return data;
}

// 修改草稿/已停用表单：POST /dynamicForm/update，body 同 SavePayload（含 id）。
export async function updateDynamicForm(
  payload: DynamicFormSavePayload,
): Promise<void> {
  await api.post<unknown>("/dynamicForm/update", { body: payload });
}

// 删除草稿态表单：POST /dynamicForm/remove?id=，query 传参。
export async function removeDynamicForm(id: string): Promise<void> {
  await api.post<unknown>("/dynamicForm/remove", { params: { id } });
}

// 发布：POST /dynamicForm/deploy?formId=，query 传参。返回新版本号。
export async function deployDynamicForm(formId: string): Promise<string> {
  const { data } = await api.post<string>("/dynamicForm/deploy", {
    params: { formId },
  });
  return data;
}

// 停用：POST /dynamicForm/stop?formId=，query 传参。
export async function stopDynamicForm(formId: string): Promise<void> {
  await api.post<unknown>("/dynamicForm/stop", { params: { formId } });
}

// 已发布版本列表：GET /dynamicForm/publishedForms?formId=。
// 不传参 → 返回所有已发布表单（含历史版本），用于流程表单绑定等的「选表单+版本」；
// 传 formId（query）→ 该表单的版本记录，编辑页版本切换用。
// data 是 List（按 formId 聚合：formId/formName/latestVersion/versions）。
export async function getPublishedForms(
  formId?: string,
): Promise<DynamicFormPublishedVersion[]> {
  const { data } = await api.get<DynamicFormPublishedVersion[]>(
    "/dynamicForm/publishedForms",
    formId ? { formId } : undefined,
  );
  return data ?? [];
}

// 实例分页：POST /dynamicForm/instance/queryPage，body { search?, current, size }。
export async function queryDynamicFormInstancePage(
  params: DynamicFormInstancePageParam,
): Promise<Page<DynamicFormInstance>> {
  const { data } = await api.post<Page<DynamicFormInstance>>(
    "/dynamicForm/instance/queryPage",
    { body: params },
  );
  return data;
}

// 实例详情：GET /dynamicForm/instance/info?formInstanceId=，query 传参。
// 响应结构同 /dynamicForm/info（fields/groups 的字段带 value 回填实例值）。
export async function getDynamicFormInstanceInfo(
  formInstanceId: string,
): Promise<DynamicForm> {
  const { data } = await api.get<DynamicForm>("/dynamicForm/instance/info", {
    formInstanceId,
  });
  return data;
}

// 提交：POST /dynamicForm/submit，JSON body。
// body = { formId, version?, data, formInstanceId? }；version 留空取最新已发布版本。响应 data = 表单实例 id。
export async function submitDynamicForm(input: {
  formId: string;
  version?: string;
  data: Record<string, unknown>;
  formInstanceId?: string;
}): Promise<string> {
  const { data } = await api.post<string>("/dynamicForm/submit", {
    body: {
      formId: input.formId,
      ...(input.version ? { version: input.version } : {}),
      data: input.data,
      ...(input.formInstanceId ? { formInstanceId: input.formInstanceId } : {}),
    },
  });
  return data;
}

// 从 POST /dynamicForm/submit 校验失败的 ApiError 中提取结构化字段错误映射（data.fieldErrors）。
// 非结构化校验错误或空映射时返回 null。
export function extractDynamicFormFieldErrors(
  err: unknown,
): Record<string, string> | null {
  if (!(err instanceof ApiError)) return null;
  const data = err.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const raw = (data as Record<string, unknown>).fieldErrors;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, string> = {};
  for (const [fieldId, msg] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof msg === "string" && msg.trim()) {
      out[fieldId] = msg.trim();
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

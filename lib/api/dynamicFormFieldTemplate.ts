import { api } from "@/lib/api";
import type {
  DynamicFormFieldTemplate,
  DynamicFormFieldTemplateCreatePayload,
  DynamicFormFieldTemplatePageParam,
  DynamicFormFieldTemplateUpdatePayload,
  Page,
} from "@/types";

// 字段模板管理接口（/dynamicFormFieldTemplate/*）。
// info 走 GET query(?id=)，remove 走 POST query(?id=)，其余 POST + JSON body。

/** 分页查询字段模板：POST /dynamicFormFieldTemplate/queryPage。 */
export async function queryDynamicFormFieldTemplatePage(
  params: DynamicFormFieldTemplatePageParam,
): Promise<Page<DynamicFormFieldTemplate>> {
  const { data } = await api.post<Page<DynamicFormFieldTemplate>>(
    "/dynamicFormFieldTemplate/queryPage",
    { body: params },
  );
  return data;
}

/** 字段模板详情：GET /dynamicFormFieldTemplate/info?id=。 */
export async function getDynamicFormFieldTemplateInfo(
  id: number,
): Promise<DynamicFormFieldTemplate> {
  const { data } = await api.get<DynamicFormFieldTemplate>(
    "/dynamicFormFieldTemplate/info",
    { id },
  );
  return data;
}

/** 新增字段模板：POST /dynamicFormFieldTemplate/add，返回新模板 ID。 */
export async function addDynamicFormFieldTemplate(
  payload: DynamicFormFieldTemplateCreatePayload,
): Promise<number> {
  const { data } = await api.post<number>("/dynamicFormFieldTemplate/add", {
    body: {
      title: payload.title,
      description: payload.description,
      fieldTemplate: payload.fieldTemplate,
    },
  });
  return data;
}

/** 修改字段模板：POST /dynamicFormFieldTemplate/update。 */
export async function updateDynamicFormFieldTemplate(
  payload: DynamicFormFieldTemplateUpdatePayload,
): Promise<void> {
  await api.post<unknown>("/dynamicFormFieldTemplate/update", {
    body: {
      id: payload.id,
      title: payload.title,
      description: payload.description,
      fieldTemplate: payload.fieldTemplate,
    },
  });
}

/** 删除字段模板：POST /dynamicFormFieldTemplate/remove?id=。 */
export async function removeDynamicFormFieldTemplate(
  id: number,
): Promise<void> {
  await api.post<unknown>("/dynamicFormFieldTemplate/remove", {
    params: { id },
  });
}
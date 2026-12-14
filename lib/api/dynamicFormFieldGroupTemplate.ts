import { api } from "@/lib/api";
import type {
  DynamicFormFieldGroupTemplate,
  DynamicFormFieldGroupTemplateCreatePayload,
  DynamicFormFieldGroupTemplatePageParam,
  DynamicFormFieldGroupTemplateUpdatePayload,
  Page,
} from "@/types";

// 字段分组模板管理接口（/dynamicFormFieldGroupTemplate/*）。
// info 走 GET query(?id=)，remove 走 POST query(?id=)，其余 POST + JSON body。

/** 分页查询字段分组模板：POST /dynamicFormFieldGroupTemplate/queryPage。 */
export async function queryDynamicFormFieldGroupTemplatePage(
  params: DynamicFormFieldGroupTemplatePageParam,
): Promise<Page<DynamicFormFieldGroupTemplate>> {
  const { data } = await api.post<Page<DynamicFormFieldGroupTemplate>>(
    "/dynamicFormFieldGroupTemplate/queryPage",
    { body: params },
  );
  return data;
}

/** 字段分组模板详情：GET /dynamicFormFieldGroupTemplate/info?id=。 */
export async function getDynamicFormFieldGroupTemplateInfo(
  id: number,
): Promise<DynamicFormFieldGroupTemplate> {
  const { data } = await api.get<DynamicFormFieldGroupTemplate>(
    "/dynamicFormFieldGroupTemplate/info",
    { id },
  );
  return data;
}

/** 新增字段分组模板：POST /dynamicFormFieldGroupTemplate/add，返回新模板 ID。 */
export async function addDynamicFormFieldGroupTemplate(
  payload: DynamicFormFieldGroupTemplateCreatePayload,
): Promise<number> {
  const { data } = await api.post<number>(
    "/dynamicFormFieldGroupTemplate/add",
    {
      body: {
        title: payload.title,
        description: payload.description,
        fieldsTemplate: payload.fieldsTemplate,
        linkageRules: payload.linkageRules,
      },
    },
  );
  return data;
}

/** 修改字段分组模板：POST /dynamicFormFieldGroupTemplate/update。 */
export async function updateDynamicFormFieldGroupTemplate(
  payload: DynamicFormFieldGroupTemplateUpdatePayload,
): Promise<void> {
  await api.post<unknown>("/dynamicFormFieldGroupTemplate/update", {
    body: {
      id: payload.id,
      title: payload.title,
      description: payload.description,
      fieldsTemplate: payload.fieldsTemplate,
      linkageRules: payload.linkageRules,
    },
  });
}

/** 删除字段分组模板：POST /dynamicFormFieldGroupTemplate/remove?id=。 */
export async function removeDynamicFormFieldGroupTemplate(
  id: number,
): Promise<void> {
  await api.post<unknown>("/dynamicFormFieldGroupTemplate/remove", {
    params: { id },
  });
}
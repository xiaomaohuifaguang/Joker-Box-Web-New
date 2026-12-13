
/** 字段模板视图对象（DynamicFormFieldTemplateVO）。 */
export interface DynamicFormFieldTemplate {
  /** 字段模板 ID */
  id: number;
  /** 模板标题 */
  title?: string;
  /** 模板描述 */
  description?: string;
  /** 字段模板（JSON.stringify 的完整 DynamicFormField，含 fieldId；消费侧插入设计器时重新生成 fieldId/sort） */
  fieldTemplate?: string;
}

/** 分页查询参数（POST /dynamicFormFieldTemplate/queryPage body）。 */
export interface DynamicFormFieldTemplatePageParam {
  search?: string;
  current: number;
  size: number;
}

/** 新增请求体（POST /dynamicFormFieldTemplate/add body）。 */
export interface DynamicFormFieldTemplateCreatePayload {
  title: string;
  description?: string;
  fieldTemplate: string;
}

/** 修改请求体（POST /dynamicFormFieldTemplate/update body）。 */
export interface DynamicFormFieldTemplateUpdatePayload
  extends DynamicFormFieldTemplateCreatePayload {
  id: number;
}
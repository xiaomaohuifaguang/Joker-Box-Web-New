
/** 字段分组模板视图对象（DynamicFormFieldGroupTemplateVO）。 */
export interface DynamicFormFieldGroupTemplate {
  /** 字段分组模板 ID */
  id: number;
  /** 分组模板标题 */
  title?: string;
  /** 分组模板描述 */
  description?: string;
  /** 字段模板集（JSON.stringify 的未分组 DynamicFormField[]；消费侧插入时重新生成 fieldId/sort） */
  fieldsTemplate?: string;
  /** 联动规则（JSON.stringify 的 DynamicFormLinkageRule[]，目标字段须在字段集内） */
  linkageRules?: string;
}

/** 分页查询参数（POST /dynamicFormFieldGroupTemplate/queryPage body）。 */
export interface DynamicFormFieldGroupTemplatePageParam {
  search?: string;
  current: number;
  size: number;
}

/** 新增请求体（POST /dynamicFormFieldGroupTemplate/add body）。 */
export interface DynamicFormFieldGroupTemplateCreatePayload {
  title: string;
  description?: string;
  fieldsTemplate: string;
  linkageRules?: string;
}

/** 修改请求体（POST /dynamicFormFieldGroupTemplate/update body）。 */
export interface DynamicFormFieldGroupTemplateUpdatePayload
  extends DynamicFormFieldGroupTemplateCreatePayload {
  id: number;
}
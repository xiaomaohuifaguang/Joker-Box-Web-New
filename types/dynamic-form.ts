// 动态表单（/dynamicForm/*）类型定义。第一版：基础字段 + 未分组/分组，不含发布/版本/联动/远程数据源。

// 字段类型（19 种基础 + CUSTOM 自定义，共 20 项）。
export type DynamicFormFieldType =
  | "INPUT"
  | "TEXTAREA"
  | "NUMBER"
  | "SELECT"
  | "MULTISELECT"
  | "RADIO"
  | "CHECKBOX"
  | "SWITCH"
  | "DATE"
  | "TIME"
  | "DATETIME"
  | "SLIDER"
  | "RATE"
  | "COLOR"
  | "UPLOAD"
  | "CASCADER"
  | "MULTICASCADER"
  | "TABLE"
  | "DATERANGE"
  | "CUSTOM";

// 内置自定义组件二级编码（允许扩展任意 string）。
export type BuiltinCustomFieldType =
  | "ORG_SELECTOR"
  | "USER_SELECTOR"
  | "ORG_USER_SELECTOR"
  | "DEMO_COMPANY_CARD"
  | "DEMO_PURCHASE_ITEMS";

// 可比较维度值类型（17 项，对应 GET /dynamicForm/fieldTypes）。
export type FieldValueType =
  | "STRING"
  | "NUMBER"
  | "BOOLEAN"
  | "DATE"
  | "DATETIME"
  | "TIME"
  | "DATE_RANGE"
  | "OPTION_SINGLE"
  | "OPTION_MULTI"
  | "CASCADER_PATH"
  | "CASCADER_MULTI_PATH"
  | "FILE_LIST"
  | "TABLE_ROWS"
  | "ORG_ID_LIST"
  | "USER_ID_LIST"
  | "OBJECT"
  | "CUSTOM_ANY";

// 字段可比较维度描述。
export interface ComparableDimension {
  /** 子维度键（空串表示整体） */
  subKey: string;
  /** 维度标签 */
  label: string;
  /** 维度值类型 */
  valueType: FieldValueType;
  /** 可选固定枚举候选项（如风险等级/经营状态；联动与网关条件自动渲染下拉/多选） */
  options?: DynamicFormOption[];
  /** 支持的运算符列表 */
  operators: DynamicFormLinkageCondition[];
}

// 动态表单字段类型元数据（GET /dynamicForm/fieldTypes 元素）。
export interface FieldTypeDescriptor {
  type: DynamicFormFieldType;
  customType?: string | null;
  category: "BASIC" | "CUSTOM";
  label: string;
  defaultProps?: Record<string, unknown>;
  supportedLinkageActions: DynamicFormLinkageActionType[];
  comparableDimensions: ComparableDimension[];
}

// 自定义组件通用后端动作入参（POST /dynamicForm/custom/action）。
export interface CustomFieldActionPayload {
  customType: string;
  action: string;
  params?: Record<string, unknown>;
  formId?: string;
  fieldId?: string;
  formData?: Record<string, unknown>;
}

// 公共机构展示项（OrgDisplayVO / displayValue）。
export interface OrgDisplayItem {
  id: number;
  name: string;
  parentId?: number | null;
  fullPath: string;
  deleted?: boolean;
}

// 公共人员展示项（UserSelectorVO / displayValue）。
export interface UserDisplayItem {
  id: number;
  username: string;
  nickname: string;
  orgIds?: number[];
  orgNames?: string[];
  deleted?: boolean;
}

// ORG_USER_SELECTOR 存储值结构。
export interface OrgUserValue {
  orgIds: number[];
  userIds: number[];
}

// ORG_USER_SELECTOR 展示值结构。
export interface OrgUserDisplayValue {
  orgs: OrgDisplayItem[];
  users: UserDisplayItem[];
}

// ORG_SELECTOR 业务配置 props。
export interface OrgSelectorProps {
  multiple?: boolean;
  minCount?: number | null;
  maxCount?: number | null;
  checkStrictly?: boolean;
  rootOrgId?: number | "CURRENT_USER_ORG";
  excludeVirtualRoot?: boolean;
  showFullPath?: boolean;
  defaultValueMode?: "NONE" | "STATIC" | "CURRENT_USER_ORG";
}

// USER_SELECTOR 业务配置 props。
export interface UserSelectorProps {
  multiple?: boolean;
  minCount?: number | null;
  maxCount?: number | null;
  scopeType?: "ALL" | "ORG" | "ROLE" | "CURRENT_USER_ORG";
  scopeIds?: number[];
  includeSubOrg?: boolean;
  defaultValueMode?: "NONE" | "STATIC" | "CURRENT_USER";
  showOrg?: boolean;
}

// ORG_USER_SELECTOR 业务配置 props。
export interface OrgUserSelectorProps {
  orgMultiple?: boolean;
  orgMinCount?: number | null;
  orgMaxCount?: number | null;
  userMultiple?: boolean;
  userMinCount?: number | null;
  userMaxCount?: number | null;
  includeSubOrg?: boolean;
  rootOrgId?: number | "CURRENT_USER_ORG";
  excludeVirtualRoot?: boolean;
  requireBoth?: boolean;
  autoClearUserOnOrgChange?: boolean;
  validateRelation?: boolean;
  defaultValueMode?: "NONE" | "STATIC" | "CURRENT_USER_AND_ORG";
}

// ---- Demo 自定义组件类型（参考模板：DEMO_COMPANY_CARD / DEMO_PURCHASE_ITEMS）----

export type DemoRiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type DemoCompanyStatus = "ACTIVE" | "ABNORMAL" | "REVOKED";
export type DemoRiskTone = "success" | "warning" | "danger" | "neutral";

export interface DemoCompanyCardProps {
  allowManualInput?: boolean;
  minCreditScore?: number | null;
  blockRiskLevels?: DemoRiskLevel[];
  showRiskTags?: boolean;
  showRegisteredCapital?: boolean;
}

export interface DemoCompanySnapshot {
  creditCode?: string | null;
  companyName?: string | null;
  legalPerson?: string | null;
  registeredCapital?: string | null;
  establishDate?: string | null;
  status?: DemoCompanyStatus | null;
  creditScore?: number | null;
  riskLevel?: DemoRiskLevel | null;
  riskTags?: string[];
  verified?: boolean;
  verifiedAt?: string | null;
}

export interface DemoCompanyDisplayValue extends DemoCompanySnapshot {
  statusLabel?: string | null;
  riskLevelLabel?: string | null;
  riskTone?: DemoRiskTone | null;
}

export type DemoPurchaseCurrency = "CNY" | "USD" | "EUR";

export interface DemoPurchaseItemsProps {
  currency?: DemoPurchaseCurrency;
  minRows?: number | null;
  maxRows?: number | null;
  maxTotalAmount?: number | null;
  allowCustomItem?: boolean;
  allowDiscount?: boolean;
}

export interface DemoCatalogItem {
  skuCode: string;
  itemName: string;
  category: string;
  spec: string;
  unit: string;
  unitPrice: number;
  tag?: string;
}

export interface DemoPurchaseItemRow {
  skuCode?: string;
  itemName: string;
  spec?: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  discountRate: number;
  subtotal: number;
  remark?: string;
}

export interface DemoPurchaseItemsValue {
  currency: DemoPurchaseCurrency;
  items: DemoPurchaseItemRow[];
  itemCount: number;
  totalQuantity: number;
  totalAmount: number;
  maxUnitPrice: number;
}

export interface DemoPurchaseItemsDisplayValue {
  currency: DemoPurchaseCurrency;
  currencySymbol: string;
  itemCount: number;
  totalQuantity: number;
  totalAmount: number;
  formattedTotalAmount: string;
  maxUnitPrice: number;
  itemsPreview?: string[];
}

// 选项（label/value，children 预留给级联，第一版平铺不用）。visible=false 时该选项在预览/填表时隐藏（默认 true）。
export interface DynamicFormOption {
  label: string;
  value: string;
  visible?: boolean;
  children?: DynamicFormOption[];
}

// 远程选项的字段映射路径（点路径，如 "data.list"；不填走默认 label/value/children）。
export interface DynamicFormOptionMapping {
  listPath?: string; // 选项数组所在路径（响应整体或数组本身时可省略）
  labelPath?: string; // 显示文案路径（默认 "label"）
  valuePath?: string; // 值路径（默认 "value"）
  childrenPath?: string; // 子选项路径（默认 "children"，级联递归用）
}

// 选项数据源：STATIC=手工录入的 options；API=远程拉取（params 支持 ${fieldId} 占位联动）。
export interface DynamicFormOptionSource {
  type: "STATIC" | "API";
  url?: string; // API 必填
  method?: "GET" | "POST"; // 默认 POST
  params?: Record<string, unknown>; // 请求参数，value 支持 ${fieldId} 占位
  mapping?: DynamicFormOptionMapping; // 响应映射
}

// 动态表格列定义（仅 TABLE 类型字段使用）。
export interface DynamicFormTableColumn {
  key: string; // 列标识（存值用的键）
  title: string; // 列名（显示）
}

// 上传文件信息（/file/uploadDynamicForm 响应 data）。UPLOAD 字段值存整个 FileInfo 对象（单文件）
// 或 FileInfo[]（多文件，max 控数量）。
export interface FileInfo {
  id: string;
  contentType?: string;
  filename?: string;
  createTime?: string;
}

// 表单项。defaultValue 类型随 type 变（见设计器 defaultValue 约定）。
export interface DynamicFormField {
  fieldId: string; // 前端设计 id
  title: string;
  type: DynamicFormFieldType;
  customType?: string; // 自定义字段二级类型编码（仅 type=CUSTOM 时必填）
  required?: string; // "1" / "0"
  visible?: boolean; // 字段默认可见（默认 true）。false=默认隐藏，配合联动 SHOW 满足时才显示
  defaultValue?: unknown;
  placeholder?: string;
  options?: DynamicFormOption[]; // 单选/多选用
  optionSource?: DynamicFormOptionSource; // 选项数据源（STATIC=用 options / API=远程拉取）
  columns?: DynamicFormTableColumn[]; // 动态表格列定义（仅 TABLE）
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  patternTips?: string;
  span?: number; // 1-24，默认 24
  sort?: number;
  groupId?: string; // 所属分组 ID（后端 VO 返回）
  permission?: string; // 运行时字段权限（供流程节点注入）
  value?: unknown; // 实例详情（/dynamicForm/instance/info）回填的当前实例值；设计/填表态不返回
  displayValue?: unknown; // 运行时批量水合的只读展示值（不影响纯净存储值 value；提交/保存前剥离）
  displaySummary?: string; // 运行时纯文本摘要（供未知组件降级展示与审批摘要使用；提交/保存前剥离）
  // 组件额外配置。已知键：showAllOptions（联动 VALUE/条件值列全部选项，含 visible=false）、
  // withTime（DATERANGE 含时间）、checkStrictly（级联任选层级）、及各 CUSTOM 组件业务配置。
  // 运行时键（仅预览注入、保存前剥离，不进后端）：__sourceError / __sourceLoading（API 选项数据源状态）。
  // 运行时键（前台流程模块申请中心注入，不进后端）：__processReadonly / __processHidden
  // （permission=READONLY/HIDDEN 强制字段级只读/隐藏，由 linkage.ts computeFieldState 消费）。
  props?: Record<string, unknown>;
  id?: string; // 后端返回的表单项 id（编辑回显）
}

// 字段分组。
export interface DynamicFormFieldGroup {
  name: string;
  description?: string;
  sort?: number; // 越小越靠前
  collapsed?: string; // "0" 展开 / "1" 折叠
  fields: DynamicFormField[];
  id?: string; // 后端返回的分组 id
  // 前端临时 id（新建分组保存前用），不参与提交。
  clientId?: string;
}

// 表单（列表/详情）。
export interface DynamicForm {
  id?: string;
  name: string;
  description?: string;
  version?: string;
  status?: string; // "0" 草稿 / "1" 发布 / "-1" 停用
  linkageRules?: DynamicFormLinkageRule[]; // 联动规则
  fields?: DynamicFormField[]; // 未分组字段
  groups?: DynamicFormFieldGroup[];
  createBy?: string;
  createByName?: string;
  createTime?: string;
  updateTime?: string;
  formInstanceId?: string; // 实例详情回填时有值
}

// 保存 payload（add 无 id，update 有 id）。
export interface DynamicFormSavePayload {
  id?: string;
  name: string;
  description?: string;
  fields: DynamicFormField[];
  groups: DynamicFormFieldGroup[];
  linkageRules?: DynamicFormLinkageRule[]; // 联动规则
}

// 分页查询参数。
export interface DynamicFormPageParam {
  search?: string;
  current: number;
  size: number;
}

// 表单实例（/dynamicForm/instance/queryPage 的 data 记录）。createTime/updateTime
// 后端已格式化为 "yyyy-MM-dd HH:mm:ss" 字符串（GMT+8），前端直接展示。
export interface DynamicFormInstance {
  id?: string; // 动态表单实例 id
  formId?: string; // 表单 id
  formName?: string; // 表单名称
  version?: string; // 版本
  createBy?: string; // 提交人 ID
  createTime?: string;
  updateTime?: string;
  formData?: Record<string, unknown>; // 填报数据快照
}

// 实例分页查询参数。
export interface DynamicFormInstancePageParam {
  search?: string;
  current: number;
  size: number;
}

// 已发布版本（/dynamicForm/publishedForms 的 data）。含历史版本，编辑页版本切换用。
export interface DynamicFormPublishedVersion {
  formId?: string; // 该版本所属表单 id（与 formName 同级返回，可校验是否对应当前编辑的表）
  formName?: string;
  latestVersion?: string; // 最新发布版本号
  versions?: DynamicFormVersion[];
}

export interface DynamicFormVersion {
  version?: string;
  publishTime?: string;
}

// ---- 联动规则（linkageRules，add/update/info 的 data 内）----

// 动作类型。
export type DynamicFormLinkageActionType =
  | "SHOW" // 显示（不满足→隐藏）
  | "HIDE" // 隐藏（不满足→显示）
  | "REQUIRED" // 必填（不满足→按原 required）
  | "OPTION" // 设置选项
  | "VALUE" // 设置值（仅触发瞬间赋一次）
  | "DISABLED" // 禁用
  | "ENABLED" // 启用
  | "SET_PATTERN" // 设置正则
  | "SET_SPAN"; // 设置宽度

// 条件操作符。
export type DynamicFormLinkageCondition =
  | "EQ" | "NE" // 等于/不等于（老数组字段=包含；ORG_ID_LIST/USER_ID_LIST=集合严格相等）
  | "GT" | "LT" | "GE" | "LE" // 数值比较
  | "IN" | "NOT_IN" // 值在/不在 triggerValue 数组内
  | "UNDER_ORG" | "NOT_UNDER_ORG" // 所属部门（含任意下级）/ 不属于部门
  | "CONTAINS_ALL" // 包含全部目标元素
  | "EMPTY" | "NOT_EMPTY" // 为空/非空
  | "REGEX"; // 正则匹配

// 条件节点。任意嵌套：AND/OR 节点的 children 可含 CONDITION 或子 AND/OR 组（不读 id/parentId，后端自动算 id）。
export interface DynamicFormLinkageNode {
  id?: string; // 后端返回（编辑回显原样带回）
  ruleId?: string; // 所属规则 ID（后端 VO 返回）
  parentId?: string; // 父节点 ID（后端 VO 返回）
  nodeType: "AND" | "OR" | "CONDITION";
  triggerFieldId?: string; // 仅 CONDITION
  triggerCondition?: DynamicFormLinkageCondition; // 仅 CONDITION
  triggerValue?: unknown; // 仅 CONDITION（IN/NOT_IN 为数组）
  sortOrder?: number;
  children?: DynamicFormLinkageNode[];
}

// 联动规则。
export interface DynamicFormLinkageRule {
  id?: string; // 后端返回
  name: string;
  targetFieldId: string;
  actionType: DynamicFormLinkageActionType;
  actionValue?: unknown; // OPTION=完整选项树 DynamicFormOption[](命中整体替换，每项带 visible) / VALUE=值 / SET_PATTERN=正则串 / SET_SPAN=1-24
  enable: boolean; // true=启用 / false=禁用
  sortOrder?: number;
  conditionTree: DynamicFormLinkageNode[]; // [AND/OR根]，根.children 可嵌套子组
}

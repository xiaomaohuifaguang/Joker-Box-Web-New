import type { DynamicForm, DynamicFormField, DynamicFormFieldGroup } from "./dynamic-form";
import type { SelectorUser } from "./user";

// 流程引擎（/processDefinition/*）类型定义。第一版：流程定义分页列表。

// 流程定义（流程模板）。status：0 草稿 / 1 已发布 / -1 已停用。
export interface ProcessDefinition {
  /** 流程id */
  id?: number;
  /** 流程定义key */
  processKey?: string;
  /** 流程分类 */
  processCategory?: string;
  /** 流程定义名称 */
  processName?: string;
  /** 流程描述 */
  processDescription?: string;
  /** 当前版本（DRAFT / 1 / 2 ...） */
  version?: string;
  /** 状态：0 草稿 / 1 已发布 / -1 已停用 */
  status?: string;
  /** 创建人用户 ID */
  createBy?: string;
  /** 创建人昵称 */
  createByName?: string;
  /** 是否可删除（仅从未发布过的草稿可删除） */
  deletable?: boolean;
  /** BPMN XML 内容（详情返回） */
  xmlStr?: string;
  /** 画布数据（仅详情返回；React Flow 图 JSON {nodes, edges}） */
  rawData?: ProcessRawData;
  /** 全局表单绑定（与 processName 同级） */
  globalFormBinding?: ProcessDefinitionForm;
  /** 节点表单绑定列表（详情返回，派生只读视图） */
  nodeFormBindings?: ProcessDefinitionForm[];
  /** 节点字段权限列表（详情返回，派生只读视图） */
  nodeFieldPermissions?: ProcessNodeFieldPermissionVO[];
  /** 网关条件配置列表（详情返回，派生只读视图） */
  gatewayConditions?: ProcessGatewayConditionVO[];
  /** 创建时间（yyyy-MM-dd HH:mm:ss） */
  createTime?: string;
  /** 更新时间（yyyy-MM-dd HH:mm:ss） */
  updateTime?: string;
}

// 流程定义历史发布版本摘要（GET /processDefinition/versions 元素）。
export interface ProcessDefinitionVersion {
  /** 快照记录 ID */
  id?: string;
  /** 流程定义 ID */
  processDefinitionId?: number;
  /** 版本号（1 / 2 / 3 ...） */
  version?: string;
  /** 创建人用户 ID */
  createBy?: string;
  /** 创建人昵称 */
  createByName?: string;
  /** 发布时间（yyyy-MM-dd HH:mm:ss） */
  createTime?: string;
}

// 流程定义回滚请求体（POST /processDefinition/rollback）。
export interface ProcessDefinitionRollbackPayload {
  /** 流程定义 ID */
  id: number;
  /** 回滚目标版本号（如 1 / 2） */
  version: string;
}

// 分页查询参数（POST /processDefinition/queryPage body）。
export interface ProcessDefinitionPageParam {
  /** 页大小 */
  size: number;
  /** 当前页码 */
  current: number;
  /** 搜索（流程名称，可空） */
  search?: string;
  /** 流程分类（可空；空=全部） */
  processCategory?: string;
}

// 流程表单绑定（globalFormBinding / nodeFormBindings）：入参仅用 formId/formVersion，详情 VO 另带只读元数据。
export interface ProcessDefinitionForm {
  /** 绑定记录 ID（仅详情返回） */
  id?: string;
  /** 表单ID */
  formId?: string;
  /** 绑定的表单版本号 */
  formVersion?: string;
  /** 绑定类型：GLOBAL-全局默认 / NODE-节点绑定（仅详情返回） */
  bindType?: string;
  /** BPMN 节点 ID（GLOBAL 时为空，仅详情返回） */
  nodeId?: string;
  /** 节点是否继承主表单字段：0-否 / 1-是（仅详情返回） */
  inheritMainForm?: string;
}

// 节点字段权限（node.data.fieldPermissions 元素）。仅收录非默认权限，默认 VISIBLE 不入库。
export interface ProcessNodeFieldPermission {
  /** 对应字段的 fieldId */
  fieldKey: string;
  /** 权限：READONLY 只读 / HIDDEN 隐藏 / REQUIRED 必填（默认 VISIBLE 可见，不收录） */
  permission: "READONLY" | "HIDDEN" | "REQUIRED";
}

// 节点字段权限派生视图（GET /processDefinition/info nodeFieldPermissions 元素）。
export interface ProcessNodeFieldPermissionVO {
  id?: string;
  nodeId?: string;
  fieldKey?: string;
  permission?: ProcessFieldPermission;
}

// 网关条件配置派生视图（GET /processDefinition/info gatewayConditions 元素）。
export interface ProcessGatewayConditionVO {
  id?: string;
  sequenceFlowId?: string;
  sourceNodeId?: string;
  targetNodeId?: string;
  conditionType?: "NATIVE" | "CUSTOM" | string;
  isDefault?: boolean;
  nativeExpression?: string;
  ruleTree?: ProcessGatewayConditionNode[];
}

// ---- 网关出边自定义条件（conditionType=CUSTOM 时 edge.data.ruleTree）----

// 条件字段来源分类（当前仅 FORM_FIELD=绑定的全局表单；后续可扩展申请人/部门/流程变量等）。
export type ProcessGatewayConditionCategory = "FORM_FIELD";

// 条件运算符。
export type ProcessGatewayConditionOperator =
  | "EQ" | "NE" | "GT" | "LT" | "GE" | "LE"
  | "IN" | "NOT_IN" | "UNDER_ORG" | "NOT_UNDER_ORG" | "CONTAINS_ALL"
  | "EMPTY" | "NOT_EMPTY" | "REGEX";

// 网关条件树节点（edge.data.ruleTree 元素，根为 AND/OR 组，可嵌套）。
// 与动态表单联动条件树同构，但字段独立（triggerFieldId/triggerCondition/triggerValue → fieldKey/operator/value）。
export interface ProcessGatewayConditionNode {
  /** 节点类型：AND / OR / CONDITION */
  nodeType: "AND" | "OR" | "CONDITION";
  /** 条件字段来源分类（仅 CONDITION；当前仅 FORM_FIELD） */
  category?: ProcessGatewayConditionCategory;
  /** 字段标识 fieldId（仅 CONDITION） */
  fieldKey?: string;
  /** 运算符（仅 CONDITION） */
  operator?: ProcessGatewayConditionOperator;
  /** 比较值（仅 CONDITION；单值串或数组(IN/NOT_IN)，EMPTY/NOT_EMPTY 省略） */
  value?: unknown;
  /** 同级排序（保存时按下标归一化写入） */
  sort?: number;
  /** 子节点（仅 AND/OR 组） */
  children?: ProcessGatewayConditionNode[];
}

// 画布数据（ProcessDefinition.rawData）。React Flow 标准图 JSON，后端据此转 BPMN。
// nodes[].type 即 BPMN 元素名（startEvent/serviceTask/...），属性在 nodes[].data。
export interface ProcessRawData {
  /** 节点（React Flow Node 数组） */
  nodes?: unknown[];
  /** 连线（React Flow Edge 数组） */
  edges?: unknown[];
  /** 视口（缩放/平移，可选，回填还原视角用） */
  viewport?: { x: number; y: number; zoom: number };
  [key: string]: unknown;
}

// 新建草稿请求体（POST /processDefinition/add）。返回 ProcessDefinitionDetailVO。
export interface ProcessDefinitionAddPayload {
  /** 流程分类编码（必填，如 default / oa） */
  processCategory: string;
  /** 流程定义名称（必填） */
  processName: string;
  /** 流程描述 */
  processDescription?: string;
  /** 画布数据（必填） */
  rawData: ProcessRawData;
  /** 全局表单绑定 */
  globalFormBinding?: ProcessDefinitionForm;
}

// 保存修改请求体（POST /processDefinition/save）。比 add 多 id。返回 ProcessDefinitionDetailVO。
export interface ProcessDefinitionSavePayload extends ProcessDefinitionAddPayload {
  /** 流程id */
  id: number;
}

// ===== 选人策略组（CandidatePoolRule，全流程 6 处选人池共用）=====

/** 选人规则维度类型（group 为后端预留，暂未启用） */
export type CandidatePoolRuleType = "user" | "role" | "dept" | "group";

/** 单条选人规则（条内多 ID 取并集 OR） */
export interface CandidatePoolRuleItem {
  /** 规则维度类型：user / role / dept / group(预留) */
  type: CandidatePoolRuleType;
  /** 目标正整数 ID 列表（> 0） */
  ids: number[];
  /** 是否包含下级子孙部门（仅 type === "dept" 生效，默认 false；非 dept 省略） */
  includeSubDept?: boolean;
}

/** 策略组（组内规则取交集 AND） */
export interface CandidatePoolGroup {
  /** 组内规则条目列表 */
  rules: CandidatePoolRuleItem[];
}

/** 统一选人策略组规则（组间保序并集 OR，顶层 excludes 人级差集） */
export interface CandidatePoolRule {
  /** 策略组列表（发布期 >= 1 组，上限 20 组） */
  groups: CandidatePoolGroup[];
  /** 顶层平铺排除规则列表（可选，空时可省略，上限 20 条） */
  excludes?: CandidatePoolRuleItem[];
}

/** 画布选人策略组实时预览结果（POST /processDefinition/previewCandidatePool） */
export interface CandidatePoolPreviewVO {
  /** 排除后最终命中的活跃用户总人数 */
  total: number;
  /** 与入参 groups 下标一一对应的各组交集命中人数 */
  groupCounts: number[];
  /** 排除条件实际从主体并集中过滤掉的人数 */
  excludedCount: number;
  /** 人员列表是否因超过预览上限（50 人）而被截断 */
  truncated: boolean;
  /** 按最终顺序返回的前 50 名命中用户 */
  users: SelectorUser[];
}

// ===== 流程定义预校验与发布强校验（/processDefinition/validate & /deploy 400）=====

export type ProcessValidationScope = "GLOBAL" | "NODE" | "EDGE";

/** 单条校验问题项（ProcessValidationIssueVO） */
export interface ProcessValidationIssue {
  /** 归属层级：GLOBAL 全局 / NODE 画布节点 / EDGE 画布连线 */
  scope: ProcessValidationScope;
  /** 画布节点 ID 或连线 ID（GLOBAL 时为 null） */
  targetId?: string | null;
  /** 节点或连线显示名称 */
  targetName?: string | null;
  /** 出错配置项键名（如 assigneeStrategy / approvalMode / candidatePool / transferPool / ruleTree / defaultFlow 等） */
  field?: string | null;
  /** 面向用户的中文提示 */
  message: string;
}

/** 画布预校验结果（POST /processDefinition/validate data） */
export interface ProcessValidationResult {
  /** 是否可发布（errors 为空时为 true，warnings 不阻断发布） */
  valid: boolean;
  /** 阻断发布的错误列表 */
  errors: ProcessValidationIssue[];
  /** 非阻断风险提醒列表 */
  warnings: ProcessValidationIssue[];
}

/** 画布预校验入参（与 save 同构，id 及各字段可选，支持未保存草稿实时校验） */
export interface ProcessDefinitionValidatePayload {
  id?: number;
  processName?: string;
  processCategory?: string;
  processDescription?: string;
  rawData?: ProcessRawData;
  globalFormBinding?: ProcessDefinitionForm;
}

// ===== 申请中心（流程实例，第一版）=====

// 已部署流程（/processDefinition/deployList 元素）。发起流程的下拉选项。
export interface DeployedProcessDefinition {
  /** 流程id */
  id?: number;
  /** 流程定义名称 */
  processName?: string;
  /** 当前版本 */
  version?: string;
}

// 流程处理记录（RoundRecordVO.handleInfos / processHandleInfoList 元素）。
export interface ProcessHandleInfo {
  /** 记录 ID */
  id?: number;
  /** 流程实例业务 ID */
  processInstanceId?: number;
  /** 处理类型：apply 申请 / pass 通过 / auto_pass 自动通过 / reject 拒绝 / transfer 转办 / delegate 委派 / resolve_delegate 回复委派 / copy 抄送 / add_sign 加签 / back 驳回 / claim 认领 / to_claim 待认领 / to_do 待办（后两者=当前活动任务：to_claim 无处理人无时间，to_do 有处理人无时间） */
  handleType?: string;
  /** 处理人id */
  handleUser?: string;
  /** 处理人名称 */
  handleUserName?: string;
  /** 轮次 */
  round?: number;
  /** 备注 */
  remark?: string;
  /** 处理时间（yyyy-MM-dd HH:mm:ss.SSS，GMT+8；展示截到秒） */
  handleTime?: string;
  /** 任务id（可空：申请等无任务的记录不返回） */
  taskId?: string;
  /** 任务名称（时间线显示用——全节点混排时区分记录所属节点） */
  taskName?: string;
  /** 节点id（与 rawData 节点 id 同源；taskName 空时可兜底查节点 label） */
  taskDefinitionKey?: string;
  /** 扩展 JSON 信息 */
  extra?: string;
}

// 节点轮次处理记录（nodeRoundRecordInfoList 的 value 元素）。
export interface RoundRecordVO {
  /** 轮次 */
  round?: number;
  /** 处理记录（List 后端已排序，前端原样渲染） */
  handleInfos?: ProcessHandleInfo[];
}

// 流程追踪（/processInstance/info 返回，与 processDefinitionName 同级）。
// 注意：JSON 无 Set，后端 Set<String> 序列化为数组。id 与 rawData 内节点/连线 id 同源。
export interface ProcessTrack {
  /** 已走过的节点id */
  doneNodeIds?: string[];
  /** 走过的连线id（rawData edge id，即 e_<source>_<target>） */
  passedEdgeIds?: string[];
  /** 当前所有活动节点id（并行分支可多个） */
  activeNodeIds?: string[];
  /** 当前任务节点id——仅处理场景（info 传了 taskId）返回，值为该任务所在节点 */
  currentNodeId?: string;
  /** 节点轮次处理记录（key=节点 id；含当前活动任务 to_claim/to_do） */
  nodeRoundRecordInfoList?: Record<string, RoundRecordVO[]>;
  /** 流程处理时间线（全节点混排，含当前活动任务 to_claim/to_do；后端已按时间排序，前端原样渲染、不分轮次；点击画布空白处显示） */
  processHandleInfoList?: ProcessHandleInfo[];
}

// 处理记录类型徽标映射（handleType 元素 -> 中文 + 徽标样式）。键外兜底 outline + 原样显示。
// to_do=default（有人正在进行，主色强调「当前」）/ to_claim=outline（无人认领，弱一档）。
export const PROCESS_HANDLE_TYPES: Record<
  string,
  {
    label: string;
    variant:
      | "default"
      | "secondary"
      | "outline"
      | "destructive"
      | "success"
      | "info"
      | "warning";
  }
> = {
  apply: { label: "申请", variant: "secondary" },
  pass: { label: "通过", variant: "success" },
  auto_pass: { label: "自动通过", variant: "outline" },
  reject: { label: "拒绝", variant: "destructive" },
  transfer: { label: "转办", variant: "secondary" },
  delegate: { label: "委派", variant: "warning" },
  resolve_delegate: { label: "回复委派", variant: "info" },
  copy: { label: "抄送", variant: "secondary" },
  add_sign: { label: "加签", variant: "warning" },
  back: { label: "驳回", variant: "outline" },
  claim: { label: "认领", variant: "secondary" },
  to_claim: { label: "待认领", variant: "outline" },
  to_do: { label: "待办", variant: "info" },
};

// 流程实例（/processInstance/application/page、/processInstance/approval/donePage、/processInstance/info 详情、/start 与 /saveDraft 返回）。
// processStatus：0 草稿 / 1 审批中 / 10 已完成 / 11 已终止 / 20 已挂起。
export interface ProcessInstance {
  /** 流程实例业务 id */
  id?: number;
  /** 流程定义id */
  processDefinitionId?: number;
  /** 流程定义名称 */
  processDefinitionName?: string;
  /** 流程定义版本 */
  processDefinitionVersion?: string;
  /** 流程分类编码 */
  processCategory?: string;
  /** 流程分类名称 */
  processCategoryName?: string;
  /** Flowable 流程实例 ID */
  processInstanceId?: string;
  /** 流程追踪信息（仅 info 详情返回；草稿/未启动无） */
  processTrack?: ProcessTrack;
  /** 流程标题 */
  title?: string;
  /** 流程编号 */
  code?: string;
  /** 流程状态：0 草稿 / 1 审批中 / 10 已完成 / 11 已终止 / 20 已挂起 */
  processStatus?: string;
  /** 当前任务id（仅 /processInstance/info 详情返回 ProcessInstanceDetailVO） */
  taskId?: string;
  /** 当前任务名称（仅 /processInstance/info 详情返回 ProcessInstanceDetailVO） */
  taskName?: string;
  /** 当前任务委派状态（PENDING 待回复 / RESOLVED 已归还） */
  delegationState?: ProcessDelegationState | (string & {});
  /** 当前任务原委派人用户 ID */
  owner?: string;
  /** 当前任务原委派人昵称 */
  ownerName?: string;
  /** 当前任务办理人/受托人用户 ID */
  assignee?: string;
  /** 当前任务办理人/受托人昵称 */
  assigneeName?: string;
  /** 当前任务转办选人范围 */
  transferScope?: TaskAssigneeScope | (string & {});
  /** 当前任务委派选人范围 */
  delegateScope?: TaskAssigneeScope | (string & {});
  /** 草稿态是否允许发起时手动抄送 */
  allowCopy?: boolean;
  /** 当前抄送选人范围（草稿态：all / same_org / specified；办理态：含 candidate_pool） */
  copyScope?: TaskAssigneeScope | (string & {});
  /** 当前任务加签选人范围 */
  addSignScope?: TaskAssigneeScope | (string & {});
  /** 当前任务允许的加签方式列表 */
  allowedAddSignTypes?: ProcessAddSignType[];
  /** 当前任务所处的临时加签方式（before / after） */
  addSignType?: "before" | "after" | (string & {});
  /** 当前任务加签发起人用户 ID */
  addSignFromUserId?: string;
  /** 当前任务加签发起人昵称 */
  addSignFromUserName?: string;
  /** 当前临时加签链在当前办理人之后剩余待审人数（0 表示链尾最后一人） */
  addSignPendingCount?: number;
  /** 申请人用户 ID */
  createBy?: string;
  /** 发起人昵称 */
  createByName?: string;
  /** 处理页可用的审批按钮（info 返回，与 processDefinitionName 同级）：pass / back / reject / transfer / delegate / copy / add_sign / resolve_delegate */
  buttonActions?: string[];
  /** 驳回配置（info 返回，与 buttonActions 同级；含驳回按钮时携带） */
  backConfig?: BackConfig;
  /** 当前待办命中直返栈时的提示信息（无待直返时为 null） */
  pendingDirectReturn?: PendingDirectReturn | null;
  /** 任务表单（含已存数据 value；无表单缺省） */
  taskForm?: TaskFormVO;
  /** 可能的下一个用户任务（info 返回，与 processDefinitionName 同级；含 prev_choose 时需处理人预选定人） */
  nextUserTaskInfos?: NextUserTaskInfo[];
  /** 创建时间（yyyy-MM-dd HH:mm:ss） */
  createTime?: string;
  /** 更新时间（yyyy-MM-dd HH:mm:ss） */
  updateTime?: string;
  /** 当前用户最后一次办理时间（仅审批中心我已办列表有值） */
  lastHandleTime?: string;
}

// 运行时任务行（/processTask/application/page、/processTask/approval/page 元素）。
// 表格 rowKey 必须用 taskId，跳转详情传 instanceId + taskId，避免并行分支同实例多任务撞 key。
export interface ProcessTask {
  /** Flowable 运行时任务 ID（表格唯一键） */
  taskId: string;
  /** 当前任务节点名称 */
  taskName?: string;
  /** 当前任务 BPMN 节点 Key */
  taskDefinitionKey?: string;
  /** 任务到达时间（yyyy-MM-dd HH:mm:ss） */
  taskCreateTime?: string;
  /** 委派状态（PENDING 待受托人回复 / RESOLVED 已回复归还） */
  delegationState?: ProcessDelegationState | (string & {});
  /** 原委派人用户 ID */
  owner?: string;
  /** 原委派人昵称 */
  ownerName?: string;
  /** 当前办理人/受托人用户 ID */
  assignee?: string;
  /** 当前办理人/受托人昵称 */
  assigneeName?: string;
  /** 临时加签类型（before 前加签 / after 后加签） */
  addSignType?: "before" | "after" | (string & {});
  /** 加签发起人用户 ID */
  addSignFromUserId?: string;
  /** 加签发起人昵称 */
  addSignFromUserName?: string;
  /** 所属流程实例业务 ID */
  instanceId: number;
  /** Flowable 流程实例 ID */
  processInstanceId?: string;
  /** 流程定义 ID */
  processDefinitionId?: number;
  /** 流程定义版本 */
  processDefinitionVersion?: string;
  /** 流程定义名称 */
  processDefinitionName?: string;
  /** 流程分类编码 */
  processCategory?: string;
  /** 流程分类名称 */
  processCategoryName?: string;
  /** 流程标题 */
  title?: string;
  /** 流程编号 */
  code?: string;
  /** 流程状态：0 草稿 / 1 审批中 / 10 已完成 / 11 已终止 / 20 已挂起 */
  processStatus?: string;
  /** 申请人用户 ID */
  createBy?: string;
  /** 申请人昵称 */
  createByName?: string;
  /** 流程创建时间（yyyy-MM-dd HH:mm:ss） */
  createTime?: string;
  /** 流程更新时间（yyyy-MM-dd HH:mm:ss） */
  updateTime?: string;
}

// 申请中心实例 Tab：draft 草稿 / running 审批中 / all 全部。
export type ApplicationInstanceTab = "draft" | "running" | "all";
// 申请中心完整 Tab：pending（任务级，待重提）+ 3 个实例级 Tab。
export type ApplicationTab = "pending" | ApplicationInstanceTab;

// 审批中心任务 Tab：todo 待审批 / to_claim 待认领 / delegated 我委派的。
export type ApprovalTaskTab = "todo" | "to_claim" | "delegated";
// 审批中心完整 Tab：3 个任务级 Tab + cc（抄送我的）+ done（实例级，我已办）。
export type ApprovalTab = ApprovalTaskTab | "cc" | "done";

// 前台实例/任务列表公共分页参数（ProcessQueryBaseDTO）。
export interface ProcessQueryBaseParam {
  /** 页大小 */
  size: number;
  /** 当前页码 */
  current: number;
  /** 搜索（可空） */
  search?: string;
  /** 流程分类编码（必填：default / oa 等） */
  processCategory: string;
  /** 流程定义 ID（可选） */
  processDefinitionId?: number;
  /** 流程状态筛选（0/1/10/11/20，可选；draft/running Tab 下后端强制锁定状态） */
  processStatus?: string;
  /** 创建时间起始（yyyy-MM-dd HH:mm:ss，可选） */
  startTime?: string;
  /** 创建时间结束（yyyy-MM-dd HH:mm:ss，可选） */
  endTime?: string;
}

// 申请中心·我的申请流程分页参数（POST /processInstance/application/page）。
export interface ApplicationInstancePageParam extends ProcessQueryBaseParam {
  /** 列表视角：draft / running / all（缺省 all） */
  tab?: ApplicationInstanceTab;
}

// 审批中心·待审批/待认领/我委派的任务分页参数（POST /processTask/approval/page）。
export interface ApprovalTaskPageParam extends ProcessQueryBaseParam {
  /** 任务视角：todo / to_claim / delegated（缺省 todo） */
  tab?: ApprovalTaskTab;
}

// 审批中心·抄送我的分页参数（POST /processInstance/approval/ccPage）。
export interface ProcessCcPageParam extends ProcessQueryBaseParam {
  /** 阅读状态筛选：0 未读 / 1 已读 / 省略为全部 */
  readStatus?: "0" | "1";
}

// 审批中心·抄送收件箱记录（POST /processInstance/approval/ccPage 元素，每人每实例唯一）。
export interface ProcessCcRecord {
  ccId: number;
  instanceId: number;
  processInstanceId?: string;
  processDefinitionId?: number;
  processDefinitionVersion?: string;
  processDefinitionName?: string;
  processCategory?: string;
  processCategoryName?: string;
  title?: string;
  code?: string;
  processStatus?: string;
  createBy?: string;
  createByName?: string;
  createTime?: string;
  lastNodeId?: string;
  lastNodeName?: string;
  lastSourceType?: "AUTO" | "MANUAL" | (string & {});
  lastFromUserId?: string;
  lastFromUserName?: string;
  lastRemark?: string;
  ccCount?: number;
  readStatus?: "0" | "1" | (string & {});
  readTime?: string;
  lastCcTime?: string;
}

// 申请中心 Tab 角标计数（GET /processInstance/application/counts）。
export interface ApplicationCounts {
  /** 驳回待重提任务数 */
  pendingResubmit: number;
  /** 草稿数 */
  draft: number;
  /** 审批中流程数 */
  running: number;
}

// 审批中心 Tab 角标计数（GET /processTask/approval/counts）。
export interface ApprovalTaskCounts {
  /** 待审批任务数 */
  todo: number;
  /** 待认领任务数 */
  toClaim: number;
  /** 我委派的待回复任务数 */
  delegated: number;
  /** 未读抄送数 */
  unreadCc: number;
}

// 发起流程请求体（POST /processInstance/start -> ProcessStartDTO）。
// 新建直接发起时不传 id，草稿转发起时传 id。
export interface ProcessStartPayload {
  /** 草稿流程实例 ID（草稿转发起时传入，直接发起不传） */
  id?: number;
  /** 流程定义 ID（直接发起时必填） */
  processDefinitionId?: number;
  /** 流程标题（可空，后端兜底） */
  title?: string;
  /** 全局主表单填报数据（fieldId -> value） */
  globalFormData?: Record<string, unknown>;
  /** 下一跳自选审批人映射（nodeId -> 所选用户 ID 列表；仅含 prev_choose 节点） */
  nodeCandidateUsersChoose?: Record<string, number[]>;
  /** 发起阶段自选抄送人 ID 列表（仅开始节点开启 allowCopy 时可用） */
  ccUserIds?: number[];
  /** 发起阶段手动抄送附言（可选，最长 500 字） */
  ccRemark?: string;
}

// 保存或更新流程草稿请求体（POST /processInstance/saveDraft -> ProcessDraftSaveDTO）。
// 新建草稿时不传 id，更新已有草稿时传 id。
export interface ProcessDraftSavePayload {
  /** 草稿流程实例 ID（更新已有草稿时传入，新建草稿不传） */
  id?: number;
  /** 流程定义 ID（新建草稿时必填） */
  processDefinitionId?: number;
  /** 流程标题（可空） */
  title?: string;
  /** 全局主表单填报数据（fieldId -> value） */
  globalFormData?: Record<string, unknown>;
}

// 审批通过请求体（POST /processTask/pass -> ProcessTaskPassDTO）。
export interface ProcessTaskPassPayload {
  /** Flowable 任务 ID（必填） */
  taskId: string;
  /** 审批意见/备注 */
  remark?: string;
  /** 全局主表单填报数据（fieldId -> value） */
  globalFormData?: Record<string, unknown>;
  /** 下一跳自选审批人映射（nodeId -> 所选用户 ID 列表） */
  nodeCandidateUsersChoose?: Record<string, number[]>;
}

// 拒绝任务请求体（POST /processTask/reject -> ProcessTaskRejectDTO）。
export interface ProcessTaskRejectPayload {
  /** Flowable 任务 ID（必填） */
  taskId: string;
  /** 审批意见/备注 */
  remark?: string;
}

// 认领任务请求体（POST /processTask/claim -> ProcessTaskClaimDTO）。
export interface ProcessTaskClaimPayload {
  /** Flowable 任务 ID（必填） */
  taskId: string;
  /** 操作备注 */
  remark?: string;
}

// 驳回任务请求体（POST /processTask/back -> ProcessTaskBackDTO）。
export interface ProcessTaskBackPayload {
  /** Flowable 任务 ID（必填） */
  taskId: string;
  /** 审批意见/备注 */
  remark?: string;
  /** 驳回目标节点 ID（仅 backType=choose 时必填） */
  targetNodeId?: string;
  /** 重提后流转策略：normal / direct_return（仅节点配置为 choose_on_back 动态选择模式时必填） */
  returnStrategy?: "normal" | "direct_return";
}

// 转办 / 委派任务共用请求体（POST /processTask/transfer & /delegate）。
export interface ProcessTaskTargetUserPayload {
  /** Flowable 任务 ID（必填） */
  taskId: string;
  /** 目标用户 ID（必填） */
  targetUserId: number;
  /** 审批意见/操作备注 */
  remark?: string;
}

export type ProcessTaskTransferPayload = ProcessTaskTargetUserPayload;
export type ProcessTaskDelegatePayload = ProcessTaskTargetUserPayload;

// 受托人回复委派请求体（POST /processTask/resolveDelegate -> ProcessTaskResolveDelegateDTO）。
export interface ProcessTaskResolveDelegatePayload {
  /** Flowable 任务 ID（必填） */
  taskId: string;
  /** 审批意见/操作备注 */
  remark?: string;
  /** 受托人补充修改的全局表单数据（可选，不阻断未填必填项） */
  globalFormData?: Record<string, unknown>;
}

// 任务办理页手动抄送请求体（POST /processTask/copy -> ProcessTaskCopyDTO）。
export interface ProcessTaskCopyPayload {
  /** Flowable 任务 ID（必填） */
  taskId: string;
  /** 抄送目标用户 ID 列表（至少包含 1 人） */
  targetUserIds: number[];
  /** 抄送附言/备注 */
  remark?: string;
}

// 任务办理页加签请求体（POST /processTask/addSign -> ProcessTaskAddSignDTO）。
export interface ProcessTaskAddSignPayload {
  /** Flowable 任务 ID（必填） */
  taskId: string;
  /** 加签方式：before 前加签 / after 后加签 / parallel 并加签 */
  addSignType: ProcessAddSignType;
  /** 加签目标用户 ID 列表（前/后加签按此顺序依次审批） */
  targetUserIds: number[];
  /** 审批意见/操作备注 */
  remark?: string;
  /** 全局表单数据（可选，后加签场景同步保存已填值） */
  globalFormData?: Record<string, unknown>;
}

// 实例状态徽标映射。0 草稿 / 1 审批中 / 10 已完成 / 11 已终止 / 20 已挂起。
export const PROCESS_INSTANCE_STATUS: Record<
  string,
  { label: string; variant: "success" | "secondary" | "outline" | "info" | "warning" }
> = {
  "0": { label: "草稿", variant: "secondary" },
  "1": { label: "审批中", variant: "info" },
  "10": { label: "已完成", variant: "success" },
  "11": { label: "已终止", variant: "outline" },
  "20": { label: "已挂起", variant: "warning" },
};

// 审批中（默认/回退）徽标。
export const PROCESS_INSTANCE_STATUS_FALLBACK = {
  label: "审批中",
  variant: "info" as const,
};

// 审批操作按钮映射（buttonActions 元素 -> 中文 + 按钮样式）。pass/resolve_delegate 主操作，其余次/危险。
export const PROCESS_BUTTON_ACTIONS: Record<
  string,
  { label: string; variant: "default" | "outline" | "destructive" }
> = {
  pass: { label: "通过", variant: "default" },
  resolve_delegate: { label: "回复委派", variant: "default" },
  copy: { label: "抄送", variant: "outline" },
  add_sign: { label: "加签", variant: "outline" },
  transfer: { label: "转办", variant: "outline" },
  delegate: { label: "委派", variant: "outline" },
  back: { label: "驳回", variant: "outline" },
  reject: { label: "拒绝", variant: "destructive" },
};

// 可驳回的目标节点（BackConfig.availableBackTargets 元素；backType=choose 时有值）。
export interface BackTargetNode {
  /** 节点id */
  nodeId?: string;
  /** 节点名称 */
  nodeName?: string;
}

// 当前待办命中直返栈时的提示信息（info 返回 PendingDirectReturnVO）。
export interface PendingDirectReturn {
  /** 提交后将直返的目标节点 ID */
  returnToNodeId?: string;
  /** 提交后将直返的目标节点名称 */
  returnToNodeName?: string;
  /** 是否开启网关防绕过（true 时修改分支条件字段将自动降级按原流程重走） */
  gatewayGuardEnabled?: boolean;
}

// 驳回配置（info / backConfig 返回 BackConfigVO）。
export interface BackConfig {
  /** 是否允许驳回（受阻时仍保持 true，由 backBlockedReason 表达禁用原因） */
  allowBack?: boolean;
  /** 驳回方式：prev 上一节点 / specific 指定节点（后端定） / choose 由用户选目标节点 */
  backType?: "prev" | "specific" | "choose";
  /** 固定驳回目标节点 ID */
  backNodeId?: string | null;
  /** 回退后分配策略：auto / last_handler / reassign */
  backAssigneePolicy?: string;
  /** 重提后流转策略：normal / direct_return / choose_on_back */
  backReturnStrategy?: "normal" | "direct_return" | "choose_on_back";
  /** 是否开启直返网关防绕过 */
  backGatewayGuard?: boolean;
  /** 并行分支退回粒度：collapse_all / current_branch_only / forbid_in_parallel */
  backParallelPolicy?: "collapse_all" | "current_branch_only" | "forbid_in_parallel";
  /** 当前无法执行驳回时的受阻原因（非空时前端置灰按钮并展示提示） */
  backBlockedReason?: string | null;
  /** 预计退回目标节点（prev / specific 且未受阻时返回，供确认弹窗提示） */
  resolvedBackTarget?: BackTargetNode | null;
  /** 可驳回的目标节点（仅 backType=choose 时有值，需用户手动选择） */
  availableBackTargets?: BackTargetNode[];
}

// 申请中心列表 tab（顺序：待处理 / 进行中 / 全部 / 草稿）。
export const APPLICATION_TABS: { value: ApplicationTab; label: string }[] = [
  { value: "pending", label: "待处理" },
  { value: "running", label: "进行中" },
  { value: "all", label: "全部" },
  { value: "draft", label: "草稿" },
];

// 审批中心列表 tab（顺序：待办 / 待认领 / 我委派的 / 抄送我的 / 已办）。
export const APPROVAL_TABS: { value: ApprovalTab; label: string }[] = [
  { value: "todo", label: "待办" },
  { value: "to_claim", label: "待认领" },
  { value: "delegated", label: "我委派的" },
  { value: "cc", label: "抄送我的" },
  { value: "done", label: "已办" },
];

// 发起流程时的定义信息（GET /processDefinition/startInfo 响应）。
export interface ProcessStartInfo {
  /** 流程定义id */
  id?: number;
  /** Flowable 流程定义 Key */
  processKey?: string;
  /** 流程分类编码 */
  processCategory?: string;
  /** 流程定义名称 */
  processName?: string;
  /** 流程描述 */
  processDescription?: string;
  /** 当前版本 */
  version?: string;
  /** 状态：0 草稿 / 1 已发布 / -1 已停用 */
  status?: string;
  /** 创建人用户 ID */
  createBy?: string;
  /** 创建人昵称 */
  createByName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 是否可删除 */
  deletable?: boolean;
  /** 发起表单（流程未绑定/节点继承时缺省） */
  startForm?: TaskFormVO;
  /** 是否允许发起阶段手动抄送 */
  allowCopy?: boolean;
  /** 发起阶段抄送选人范围（all / same_org / specified，仅 allowCopy=true 返回） */
  copyScope?: TaskAssigneeScope | (string & {});
  /** 可能的下一个用户任务（startInfo 返回，与 processName 同级；含 prev_choose 时需处理人预选定人） */
  nextUserTaskInfos?: NextUserTaskInfo[];
}

// ===== 申请中心表单接入 =====

// 字段权限：VISIBLE 可见(默认) / READONLY 只读 / HIDDEN 隐藏 / REQUIRED 必填；空=VISIBLE。
// 优先级高于表单设计配置。
export type ProcessFieldPermission = "VISIBLE" | "READONLY" | "HIDDEN" | "REQUIRED";

// 流程表单字段：DynamicFormField + permission（+ value 回填，见 DynamicFormField.value）。
export type ProcessFormField = DynamicFormField & {
  permission?: ProcessFieldPermission | null;
};

// 流程表单分组：fields 换成 ProcessFormField。
export type ProcessFormGroup = Omit<DynamicFormFieldGroup, "fields"> & {
  fields: ProcessFormField[];
};

// 流程表单：DynamicForm 的 fields/groups 换成带 permission 的版本。
export type ProcessForm = Omit<DynamicForm, "fields" | "groups"> & {
  fields?: ProcessFormField[];
  groups?: ProcessFormGroup[];
};

// startInfo.startForm / processInstance.info.taskForm 包装。
export interface TaskFormVO {
  /** 节点独立表单（预留扩展口，当前未启用节点独立表单时恒为 null） */
  nodeForm?: ProcessForm;
  /** 全局主表单（含字段定义、节点字段权限、当前填报值、分组与联动规则；当前统一落位在此字段） */
  globalForm?: ProcessForm;
}

// ===== 审批策略正交模型（AssigneeStrategy × ApprovalMode）=====

/** 审批人分配策略：applicant_self 申请人本人 / specified 指定候选范围 / random 候选范围随机抽取 / prev_choose 上一节点办理人指定 */
export type ProcessAssigneeStrategy =
  | "applicant_self"
  | "specified"
  | "random"
  | "prev_choose";

/** 审批办理模式：single 单人审批 / claim 候选池认领 / countersign 并行会签 / sequential_countersign 顺序会签 / or_sign 并行或签 */
export type ProcessApprovalMode =
  | "single"
  | "claim"
  | "countersign"
  | "sequential_countersign"
  | "or_sign";

/** 转办/委派选人范围枚举（与后端 TaskAssigneeScopeEnum 对齐） */
export type TaskAssigneeScope =
  | "all"
  | "same_org"
  | "candidate_pool"
  | "specified";

/** 任务委派状态：PENDING 待受托人回复 / RESOLVED 已回复归还 */
export type ProcessDelegationState = "PENDING" | "RESOLVED";

/** 需选人的任务移交动作 */
export type ProcessTaskDelegateAction = "transfer" | "delegate";

/** 加签方式枚举 */
export type ProcessAddSignType = "before" | "after" | "parallel";

/** 多前置审批人指定下一跳 prev_choose 聚合策略 */
export type ProcessChooseMultiPolicy = "last" | "union";

/** 支持 /processTask/actionCandidates 懒加载选人的动作 */
export type ProcessTaskCandidateAction =
  | ProcessTaskDelegateAction
  | "copy"
  | "add_sign";

/** 审批操作按钮键名 */
export type ProcessButtonActionKey =
  | "pass"
  | "back"
  | "reject"
  | "transfer"
  | "delegate"
  | "copy"
  | "add_sign"
  | "resolve_delegate";

// ===== 下一用户任务候选人选择（prev_choose 上一节点指定）=====

// 可选候选人（NextUserTaskInfo.candidateUsers 元素，复用 UserSelectorVO）。
export interface NextTaskCandidate {
  /** 用户id */
  id?: number;
  /** 用户名 */
  username?: string;
  /** 用户昵称 */
  nickname?: string;
}

// 可能的下一个用户任务（startInfo 与 processName 同级 / info 与 processDefinitionName 同级）。
// 仅当 chooseRequired === true（prev_choose）时返回 candidateUsers，需处理人预先选定处理人。
export interface NextUserTaskInfo {
  /** 审批人分配策略编码 */
  assigneeStrategy?: ProcessAssigneeStrategy | (string & {});
  /** 审批办理模式编码 */
  approvalMode?: ProcessApprovalMode | (string & {});
  /** 当前办理页是否需要展示下一跳选人框（旧接口缺省时按 chooseRequired 兜底） */
  chooseSelectable?: boolean;
  /** 是否需要上一节点办理人必选审批人 */
  chooseRequired?: boolean;
  /** 选人时是否允许多选（true 多选，false 单选） */
  chooseMultiple?: boolean;
  /** 多前置审批人聚合策略：last 终签人决定 / union 全员汇总取并集 */
  chooseMultiPolicy?: ProcessChooseMultiPolicy | (string & {});
  /** union 模式下当前节点本轮前序审批人已提名的用户 ID 列表 */
  accumulatedCandidateUserIds?: number[];
  /** 节点id */
  nodeId?: string;
  /** 节点名称 */
  nodeName?: string;
  /** 可选候选人（仅 chooseRequired=true 返回；其它策略不返回） */
  candidateUsers?: NextTaskCandidate[];
}

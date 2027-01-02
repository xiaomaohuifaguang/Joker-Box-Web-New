import { ApiError, api } from "@/lib/api";
import type {
  ApplicationCounts,
  ApplicationInstancePageParam,
  ApprovalTaskCounts,
  ApprovalTaskPageParam,
  BackConfig,
  BackTargetNode,
  CandidatePoolPreviewVO,
  CandidatePoolRule,
  DeployedProcessDefinition,
  Page,
  ProcessCcPageParam,
  ProcessCcRecord,
  ProcessDefinition,
  ProcessDefinitionAddPayload,
  ProcessDefinitionPageParam,
  ProcessDefinitionRollbackPayload,
  ProcessDefinitionSavePayload,
  ProcessDefinitionValidatePayload,
  ProcessDefinitionVersion,
  ProcessDraftSavePayload,
  ProcessInstance,
  ProcessQueryBaseParam,
  ProcessStartInfo,
  ProcessStartPayload,
  ProcessTask,
  ProcessTaskAddSignPayload,
  ProcessTaskBackPayload,
  ProcessTaskCandidateAction,
  ProcessTaskClaimPayload,
  ProcessTaskCopyPayload,
  ProcessTaskDelegatePayload,
  ProcessTaskPassPayload,
  ProcessTaskRejectPayload,
  ProcessTaskResolveDelegatePayload,
  ProcessTaskTransferPayload,
  ProcessValidationIssue,
  ProcessValidationResult,
  SelectorUser,
  SelectOption,
} from "@/types";

// ===== 流程定义管理（/processDefinition/*）=====

// 分页：POST /processDefinition/queryPage，body { size, current, search?, processCategory? }。
export async function queryProcessDefinitionPage(
  params: ProcessDefinitionPageParam,
): Promise<Page<ProcessDefinition>> {
  const { data } = await api.post<Page<ProcessDefinition>>(
    "/processDefinition/queryPage",
    { body: params },
  );
  return data;
}

// 新建草稿：POST /processDefinition/add，body ProcessDefinitionCreateDTO。返回新建详情 VO（含 id）。
export async function addProcessDefinition(
  payload: ProcessDefinitionAddPayload,
): Promise<ProcessDefinition> {
  const { data } = await api.post<ProcessDefinition>("/processDefinition/add", {
    body: payload,
  });
  return data;
}

// 详情：GET /processDefinition/info，query ?id=&version=（留空时已发布读当前版本，草稿/停用读 DRAFT）。
export async function getProcessDefinitionInfo(
  id: number,
  version?: string,
): Promise<ProcessDefinition> {
  const { data } = await api.get<ProcessDefinition>(
    "/processDefinition/info",
    version ? { id, version } : { id },
  );
  return data;
}

// 保存修改：POST /processDefinition/save，body ProcessDefinitionUpdateDTO。返回更新后详情 VO。
export async function saveProcessDefinition(
  payload: ProcessDefinitionSavePayload,
): Promise<ProcessDefinition> {
  const { data } = await api.post<ProcessDefinition>("/processDefinition/save", {
    body: payload,
  });
  return data;
}

// 删除：POST /processDefinition/remove，query 参数 id（仅从未发布过的草稿可删除）。
export async function removeProcessDefinition(id: number): Promise<void> {
  await api.post<unknown>("/processDefinition/remove", { params: { id } });
}

// 停用：POST /processDefinition/stop，query 参数 id。
export async function stopProcessDefinition(id: number): Promise<void> {
  await api.post<unknown>("/processDefinition/stop", { params: { id } });
}

// 画布预校验（只读不落库）：POST /processDefinition/validate，返回 { valid, errors, warnings }。
export async function validateProcessDefinition(
  payload: ProcessDefinitionValidatePayload,
): Promise<ProcessValidationResult> {
  const { data } = await api.post<ProcessValidationResult>(
    "/processDefinition/validate",
    { body: payload },
  );
  return {
    valid: Boolean(data?.valid),
    errors: Array.isArray(data?.errors) ? data.errors : [],
    warnings: Array.isArray(data?.warnings) ? data.warnings : [],
  };
}

// 画布选人策略组实时预览（纯静态求值，不排除当前登录人）：POST /processDefinition/previewCandidatePool。
export async function previewCandidatePool(
  payload: CandidatePoolRule,
): Promise<CandidatePoolPreviewVO> {
  const { data } = await api.post<CandidatePoolPreviewVO>(
    "/processDefinition/previewCandidatePool",
    { body: payload },
  );
  return {
    total: data?.total ?? 0,
    groupCounts: Array.isArray(data?.groupCounts) ? data.groupCounts : [],
    excludedCount: data?.excludedCount ?? 0,
    truncated: Boolean(data?.truncated),
    users: Array.isArray(data?.users) ? data.users : [],
  };
}

// 从 POST /processDefinition/deploy 的 400 ApiError 中提取结构化校验问题列表；非校验错误返回 null。
export function extractProcessValidationFailure(
  err: unknown,
): { errors: ProcessValidationIssue[]; warnings: ProcessValidationIssue[] } | null {
  if (!(err instanceof ApiError) || !err.data || typeof err.data !== "object") return null;
  const d = err.data as { errors?: unknown; warnings?: unknown };
  const errors = Array.isArray(d.errors) ? (d.errors as ProcessValidationIssue[]) : [];
  const warnings = Array.isArray(d.warnings) ? (d.warnings as ProcessValidationIssue[]) : [];
  if (errors.length === 0 && warnings.length === 0) return null;
  return { errors, warnings };
}

// 发布：POST /processDefinition/deploy，query 参数 id。返回发布后详情 VO。
export async function deployProcessDefinition(
  id: number,
): Promise<ProcessDefinition> {
  const { data } = await api.post<ProcessDefinition>("/processDefinition/deploy", {
    params: { id },
  });
  return data;
}

// 历史发布版本列表：GET /processDefinition/versions，query 参数 id。
export async function getProcessDefinitionVersions(
  id: number,
): Promise<ProcessDefinitionVersion[]> {
  const { data } = await api.get<ProcessDefinitionVersion[]>(
    "/processDefinition/versions",
    { id },
  );
  return data;
}

// 回滚流程定义到指定历史版本：POST /processDefinition/rollback，body { id, version }。
export async function rollbackProcessDefinition(
  payload: ProcessDefinitionRollbackPayload,
): Promise<ProcessDefinition> {
  const { data } = await api.post<ProcessDefinition>(
    "/processDefinition/rollback",
    { body: payload },
  );
  return data;
}

// 服务任务委托表达式下拉：GET /processDefinition/delegateExpressions，无参。
export async function getDelegateExpressions(): Promise<SelectOption[]> {
  const { data } = await api.get<SelectOption[]>(
    "/processDefinition/delegateExpressions",
  );
  return data;
}

// 已部署可发起流程列表：GET /processDefinition/deployList，query 参数 processCategory（必填）。
export async function getDeployList(
  processCategory: string,
): Promise<DeployedProcessDefinition[]> {
  const { data } = await api.get<DeployedProcessDefinition[]>(
    "/processDefinition/deployList",
    { processCategory },
  );
  return data;
}

// 发起流程时的定义与表单/候选人信息：GET /processDefinition/startInfo，query ?id=&version=。
export async function getProcessDefinitionStartInfo(
  id: number,
  version?: string,
): Promise<ProcessStartInfo> {
  const { data } = await api.get<ProcessStartInfo>(
    "/processDefinition/startInfo",
    version ? { id, version } : { id },
  );
  return data;
}

// 懒加载发起页/草稿页手动抄送候选人（仅 specified 范围）：GET /processDefinition/startCopyCandidates。
export async function getStartCopyCandidates(
  id: number,
  version?: string,
): Promise<SelectorUser[]> {
  const { data } = await api.get<SelectorUser[]>(
    "/processDefinition/startCopyCandidates",
    version ? { id, version } : { id },
  );
  return data ?? [];
}

// ===== 流程实例管理（/processInstance/*）=====

// 申请中心·我的申请流程分页：POST /processInstance/application/page，body ApplicationInstanceQueryDTO。
export async function queryApplicationInstancePage(
  params: ApplicationInstancePageParam,
): Promise<Page<ProcessInstance>> {
  const { data } = await api.post<Page<ProcessInstance>>(
    "/processInstance/application/page",
    { body: params },
  );
  return data;
}

// 审批中心·我已办流程分页：POST /processInstance/approval/donePage，body ProcessQueryBaseDTO。
export async function queryApprovalDoneInstancePage(
  params: ProcessQueryBaseParam,
): Promise<Page<ProcessInstance>> {
  const { data } = await api.post<Page<ProcessInstance>>(
    "/processInstance/approval/donePage",
    { body: params },
  );
  return data;
}

// 审批中心·抄送我的分页：POST /processInstance/approval/ccPage，body ProcessCcQueryDTO。
export async function queryApprovalCcPage(
  params: ProcessCcPageParam,
): Promise<Page<ProcessCcRecord>> {
  const { data } = await api.post<Page<ProcessCcRecord>>(
    "/processInstance/approval/ccPage",
    { body: params },
  );
  return data;
}

// 标记单条抄送已读（幂等）：POST /processInstance/approval/ccRead，body { instanceId }。
export async function markProcessCcRead(instanceId: number): Promise<void> {
  await api.post<unknown>("/processInstance/approval/ccRead", {
    body: { instanceId },
  });
}

// 按分类一键全部标记抄送已读：POST /processInstance/approval/ccReadAll，body { processCategory }。
export async function markAllProcessCcRead(
  processCategory: string,
): Promise<void> {
  await api.post<unknown>("/processInstance/approval/ccReadAll", {
    body: { processCategory },
  });
}

// 申请中心·Tab 角标计数：GET /processInstance/application/counts，query ?processCategory=。
export async function getApplicationCounts(
  processCategory: string,
): Promise<ApplicationCounts> {
  const { data } = await api.get<ApplicationCounts>(
    "/processInstance/application/counts",
    { processCategory },
  );
  return data;
}

// 发起流程：POST /processInstance/start，body ProcessStartDTO（草稿转发起传 id）。返回实例 VO。
export async function startProcessInstance(
  payload: ProcessStartPayload,
): Promise<ProcessInstance> {
  const { data } = await api.post<ProcessInstance>("/processInstance/start", {
    body: payload,
  });
  return data;
}

// 保存或更新草稿：POST /processInstance/saveDraft，body ProcessDraftSaveDTO（更新已有草稿传 id）。返回实例 VO。
export async function saveProcessDraft(
  payload: ProcessDraftSavePayload,
): Promise<ProcessInstance> {
  const { data } = await api.post<ProcessInstance>("/processInstance/saveDraft", {
    body: payload,
  });
  return data;
}

// 实例详情：GET /processInstance/info，query ?id=&taskId=。
export async function getProcessInstanceInfo(
  id: number,
  taskId?: string,
): Promise<ProcessInstance> {
  const { data } = await api.get<ProcessInstance>(
    "/processInstance/info",
    taskId != null ? { id, taskId } : { id },
  );
  return data;
}

// ===== 流程任务管理（/processTask/*）=====

// 申请中心·驳回待重提任务分页：POST /processTask/application/page，body ProcessQueryBaseDTO。
export async function queryApplicationPendingTaskPage(
  params: ProcessQueryBaseParam,
): Promise<Page<ProcessTask>> {
  const { data } = await api.post<Page<ProcessTask>>(
    "/processTask/application/page",
    { body: params },
  );
  return data;
}

// 审批中心·待审批/待认领任务分页：POST /processTask/approval/page，body ApprovalTaskQueryDTO。
export async function queryApprovalTaskPage(
  params: ApprovalTaskPageParam,
): Promise<Page<ProcessTask>> {
  const { data } = await api.post<Page<ProcessTask>>(
    "/processTask/approval/page",
    { body: params },
  );
  return data;
}

// 审批中心·Tab 角标计数：GET /processTask/approval/counts，query ?processCategory=。
export async function getApprovalTaskCounts(
  processCategory: string,
): Promise<ApprovalTaskCounts> {
  const { data } = await api.get<ApprovalTaskCounts>(
    "/processTask/approval/counts",
    { processCategory },
  );
  return data;
}

// 认领任务：POST /processTask/claim，body { taskId, remark? }。
export async function claimProcessTask(
  payload: ProcessTaskClaimPayload,
): Promise<void> {
  await api.post<unknown>("/processTask/claim", { body: payload });
}

// 审批通过（含申请中心驳回重提）：POST /processTask/pass，body { taskId, remark?, globalFormData?, nodeCandidateUsersChoose? }。
export async function passProcessTask(
  payload: ProcessTaskPassPayload,
): Promise<void> {
  await api.post<unknown>("/processTask/pass", { body: payload });
}

// 审批拒绝：POST /processTask/reject，body { taskId, remark? }。
export async function rejectProcessTask(
  payload: ProcessTaskRejectPayload,
): Promise<void> {
  await api.post<unknown>("/processTask/reject", { body: payload });
}

// 驳回：POST /processTask/back，body { taskId, remark?, targetNodeId?, returnStrategy? }。
export async function backProcessTask(
  payload: ProcessTaskBackPayload,
): Promise<void> {
  await api.post<unknown>("/processTask/back", { body: payload });
}

// 查询当前任务驳回配置：GET /processTask/backConfig，query ?taskId=。
export async function getProcessBackConfig(
  taskId: string,
): Promise<BackConfig> {
  const { data } = await api.get<BackConfig>("/processTask/backConfig", {
    taskId,
  });
  return data;
}

// 查询可驳回目标节点列表：GET /processTask/availableBackTargets，query ?taskId=。
export async function getAvailableBackTargets(
  taskId: string,
): Promise<BackTargetNode[]> {
  const { data } = await api.get<BackTargetNode[]>(
    "/processTask/availableBackTargets",
    { taskId },
  );
  return data;
}

// 懒加载转办/委派/抄送/加签候选人列表（仅 candidate_pool / specified 范围）：GET /processTask/actionCandidates。
export async function getTaskActionCandidates(
  taskId: string,
  action: ProcessTaskCandidateAction,
): Promise<SelectorUser[]> {
  const { data } = await api.get<SelectorUser[]>(
    "/processTask/actionCandidates",
    { taskId, action },
  );
  return data ?? [];
}

// 任务办理页加签（前加签 / 后加签 / 多实例并加签）：POST /processTask/addSign。
export async function addSignProcessTask(
  payload: ProcessTaskAddSignPayload,
): Promise<void> {
  await api.post<unknown>("/processTask/addSign", { body: payload });
}

// 任务办理页手动抄送（含申请中心驳回重提页，不改任务状态与表单数据）：POST /processTask/copy。
export async function copyProcessTask(
  payload: ProcessTaskCopyPayload,
): Promise<void> {
  await api.post<unknown>("/processTask/copy", { body: payload });
}

// 转办任务给目标审批人：POST /processTask/transfer。
export async function transferProcessTask(
  payload: ProcessTaskTransferPayload,
): Promise<void> {
  await api.post<unknown>("/processTask/transfer", { body: payload });
}

// 委派任务给目标受托人：POST /processTask/delegate。
export async function delegateProcessTask(
  payload: ProcessTaskDelegatePayload,
): Promise<void> {
  await api.post<unknown>("/processTask/delegate", { body: payload });
}

// 受托人回复委派并归还原委派人：POST /processTask/resolveDelegate。
export async function resolveDelegateTask(
  payload: ProcessTaskResolveDelegatePayload,
): Promise<void> {
  await api.post<unknown>("/processTask/resolveDelegate", { body: payload });
}

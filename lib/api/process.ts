import { ApiError, api } from "@/lib/api";
import type {
  BackConfig,
  BackTargetNode,
  DeployedProcessDefinition,
  Page,
  ProcessDefinition,
  ProcessDefinitionAddPayload,
  ProcessDefinitionPageParam,
  ProcessDefinitionRollbackPayload,
  ProcessDefinitionSavePayload,
  ProcessDefinitionValidatePayload,
  ProcessDefinitionVersion,
  ProcessDraftSavePayload,
  ProcessInstance,
  ProcessInstancePageParam,
  ProcessStartInfo,
  ProcessStartPayload,
  ProcessTaskBackPayload,
  ProcessTaskClaimPayload,
  ProcessTaskPassPayload,
  ProcessTaskRejectPayload,
  ProcessValidationIssue,
  ProcessValidationResult,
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

// 已部署可发起流程列表：GET /processDefinition/deployList，query 参数 processCategory（可选）。
export async function getDeployList(
  processCategory?: string,
): Promise<DeployedProcessDefinition[]> {
  const { data } = await api.get<DeployedProcessDefinition[]>(
    "/processDefinition/deployList",
    processCategory ? { processCategory } : undefined,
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

// ===== 流程实例管理（/processInstance/*）=====

// 实例分页：POST /processInstance/queryPage，body ProcessInstanceQueryDTO。
export async function queryProcessInstancePage(
  params: ProcessInstancePageParam,
): Promise<Page<ProcessInstance>> {
  const { data } = await api.post<Page<ProcessInstance>>(
    "/processInstance/queryPage",
    { body: params },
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

// 认领任务：POST /processInstance/claim，body { taskId, remark? }。
export async function claimProcessTask(
  payload: ProcessTaskClaimPayload,
): Promise<void> {
  await api.post<unknown>("/processInstance/claim", { body: payload });
}

// 审批通过：POST /processInstance/pass，body { taskId, remark?, globalFormData?, nodeCandidateUsersChoose? }。
export async function passProcessTask(
  payload: ProcessTaskPassPayload,
): Promise<void> {
  await api.post<unknown>("/processInstance/pass", { body: payload });
}

// 审批拒绝：POST /processInstance/reject，body { taskId, remark? }。
export async function rejectProcessTask(
  payload: ProcessTaskRejectPayload,
): Promise<void> {
  await api.post<unknown>("/processInstance/reject", { body: payload });
}

// 驳回：POST /processInstance/back，body { taskId, remark?, targetNodeId? }。
export async function backProcessTask(
  payload: ProcessTaskBackPayload,
): Promise<void> {
  await api.post<unknown>("/processInstance/back", { body: payload });
}

// 查询当前任务驳回配置：GET /processInstance/backConfig，query ?taskId=。
export async function getProcessBackConfig(
  taskId: string,
): Promise<BackConfig> {
  const { data } = await api.get<BackConfig>("/processInstance/backConfig", {
    taskId,
  });
  return data;
}

// 查询可驳回目标节点列表：GET /processInstance/availableBackTargets，query ?taskId=。
export async function getAvailableBackTargets(
  taskId: string,
): Promise<BackTargetNode[]> {
  const { data } = await api.get<BackTargetNode[]>(
    "/processInstance/availableBackTargets",
    { taskId },
  );
  return data;
}

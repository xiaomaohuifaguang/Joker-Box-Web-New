// AI 会话相关类型（对应 /ai/completions/* 接口）。
import type { AiChannel } from "./aiChannel";
import type { AiModel } from "./ai-model";

/** 消息角色（后端大写，前端归一化小写比对）。 */
export type ChatRole = "system" | "user" | "assistant" | "tool";

/** 消息状态（STREAMING / COMPLETED / FAILED / STOPPED）。 */
export type ChatMessageStatus = "STREAMING" | "COMPLETED" | "FAILED" | "STOPPED";

/** CHAT 类型模型（channelsWithModels 的 models 元素）。 */
export interface ChatModel {
  id: string;
  name: string;
  model: string;
  description: string;
  /** 图像理解能力（缺省按 false 处理）。 */
  vision?: boolean;
}

/** 可用聊天渠道及其模型（/ai/completions/channelsWithModels 返回）。 */
export type ChatChannel = Omit<AiChannel, "models"> & {
  models: AiModel[];
};

/** 聊天附件（fileUpload 响应 data / messages 的 files 元素）。 */
export interface ChatFileInfo {
  /** 文件唯一 id */
  id: string;
  /** 文件名 */
  filename: string;
  /** 文件类型（fileUpload 响应没有，messages 的 files 有） */
  contentType?: string;
  /** 文件大小（字节） */
  size: number;
}

/** 会话（/ai/completions/sessions 返回）。 */
export interface ChatSession {
  id?: number;
  sessionId: string;
  userId?: string;
  title: string;
  /** yyyy-MM-dd HH:mm:ss */
  createTime: string;
  updateTime: string;
  /** 该会话当前是否正在后台生成回复（由后端 Redis 活跃态水合，非持久化字段）。 */
  generating?: boolean;
}

/** 消息（/ai/completions/messages 与 /chat 返回/增量帧）。 */
export interface ChatMessage {
  id?: number;
  messageId: string;
  sessionId: string;
  /** 后端大写（USER/ASSISTANT/...）；增量帧可能为 null。 */
  role: string | null;
  content: string;
  /** 思考内容（增量帧为追加片段）。 */
  reasonContent: string | null;
  /** 消耗的 Token 总数 */
  tokenCount?: number;
  /** 消息状态（STREAMING / COMPLETED / FAILED；历史存量默认 COMPLETED）。 */
  status?: ChatMessageStatus | string | null;
  /** 失败提示文案（仅 status=FAILED 时返回）。 */
  errorMsg?: string | null;
  /** 关联提问消息 ID（仅 ASSISTANT 消息返回）。 */
  parentMessageId?: string | null;
  /** 本轮流式生成任务 ID（仅 ASSISTANT 消息返回）。 */
  runId?: string | null;
  /** 本条助手消息使用的模型 ID（仅 ASSISTANT 消息返回）。 */
  modelId?: string | null;
  /** yyyy-MM-dd HH:mm:ss；增量帧为 null。 */
  createTime: string | null;
  /** 最后更新时间（yyyy-MM-dd HH:mm:ss）。 */
  updateTime?: string | null;
  /** 附件（用户消息的图片；增量帧无此字段）。 */
  files?: ChatFileInfo[] | null;
}

/** /ai/completions/sessions body（页码分页）。 */
export interface ChatSessionPageParam {
  current?: number;
  size?: number;
  search?: string;
}

/** /ai/completions/sessions/cursorPage body（游标分页）。 */
export interface ChatSessionCursorParam {
  cursor?: string;
  size?: number;
  search?: string;
}

/** /ai/completions/messages body（页码分页）。 */
export interface ChatMessagePageParam {
  sessionId: string;
  current?: number;
  size?: number;
  search?: string;
}

/** /ai/completions/messages/cursorPage body（游标分页）。 */
export interface ChatMessageCursorParam {
  sessionId: string;
  cursor?: string;
  size?: number;
  search?: string;
}

/** /ai/completions/chat body。 */
export interface ChatRequestParam {
  /** 模型 id（选填；不传回退至默认 CHAT 模型） */
  modelId?: string;
  /** 会话 id（选填；缺省后端自动建会话） */
  sessionId?: string;
  /** 用户输入内容 */
  content: string;
  /** 是否流式 */
  stream: boolean;
  /** 附件 id 列表（fileUpload 返回的 id；无附件不传）。 */
  fileIds?: string[];
}

/** SSE 建连首帧元信息（event: meta，精简裸 JSON；预落库完成后下发）。 */
export interface ChatStreamMeta {
  sessionId: string;
  /** 预落库的用户提问消息 ID。 */
  askMessageId?: string;
  /** 预落库的助手占位消息 ID。 */
  messageId: string;
  /** 本轮流式生成任务 ID（绑定 Redis Stream）。 */
  runId?: string;
  /** 是否为本次请求新建的会话（预落库已完成，前端可立即顶插侧边栏并同步 URL）。 */
  isNewSession: boolean;
  /** 预落库生成的初始会话标题。 */
  title?: string;
}

/** SSE 阶段状态提示（event: status，精简裸 JSON）。 */
export interface ChatStreamStatus {
  /** 阶段枚举（宽松 string 兼容，常见：PREPARING / READING_ATTACHMENTS / PARSING_FILE / CALLING_TOOL / WAITING_MODEL）。 */
  stage: string;
  /** 面向用户可直接展示的阶段文案。 */
  message: string;
  /** 可选补充信息（如文件名、工具名、模型名）。 */
  detail?: string;
}

/** SSE 竞态已完工单帧（event: finished，精简裸 JSON，前端全量覆盖占位气泡）。 */
export interface ChatStreamFinished {
  sessionId: string;
  messageId: string;
  parentMessageId?: string | null;
  runId?: string | null;
  modelId?: string | null;
  content: string;
  reasonContent?: string | null;
  tokenCount?: number | null;
  status?: string | null;
  createTime?: string | null;
  updateTime?: string | null;
}

/** SSE 主动停止广播帧（event: stopped，精简裸 JSON）。 */
export interface ChatStreamStopped {
  sessionId: string;
  messageId?: string;
  parentMessageId?: string;
  runId?: string;
  /** 新会话因删除本轮预插记录后变空而同步删除时为 true。 */
  sessionDeleted: boolean;
}

/** POST /ai/completions/chat/resume body。 */
export interface ChatResumeParam {
  sessionId: string;
  runId?: string;
  lastEventId?: string;
}

/** POST /ai/completions/chat/stop body。 */
export interface ChatStopParam {
  sessionId: string;
  runId?: string;
}

/** POST /ai/completions/chat/stop 响应 data（ChatStopVO）。 */
export interface ChatStopResult {
  stopped: boolean;
  sessionDeleted: boolean;
  sessionId: string;
  messageId?: string;
  parentMessageId?: string;
  runId?: string;
}

/** POST /ai/completions/chat/retry body。 */
export interface ChatRetryParam {
  sessionId: string;
  messageId: string;
  modelId?: string;
  stream?: boolean;
}

/** GET /ai/completions/chat/activeRuns 响应元素（ChatActiveRunVO）。 */
export interface ChatActiveRun {
  sessionId: string;
  runId: string;
  messageId: string;
  title: string;
  stage?: string;
  statusText?: string;
  startTime?: string;
}

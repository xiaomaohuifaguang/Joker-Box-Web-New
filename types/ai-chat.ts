// AI 会话相关类型（对应 /ai/completions/* 接口）。
import type { AiChannel } from "./aiChannel";
import type { AiModel } from "./ai-model";

/** 消息角色（后端大写，前端归一化小写比对）。 */
export type ChatRole = "system" | "user" | "assistant" | "tool";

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
  /** yyyy-MM-dd HH:mm:ss；增量帧为 null。 */
  createTime: string | null;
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

/** SSE 建连首帧元信息（event: meta，精简裸 JSON）。 */
export interface ChatStreamMeta {
  sessionId: string;
  messageId: string;
  /** 是否为本次请求隐式新建的会话（true 时仅在收到 [DONE] 后锁定会话态）。 */
  isNewSession: boolean;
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

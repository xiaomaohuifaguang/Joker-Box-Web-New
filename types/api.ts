// 后端统一响应格式（对应 Java 的 Result<T> / R<T>）。
// 后端所有接口都返回这个结构；客户端在 lib/api/client.ts 解包，
// 成功时返回整个 body（ApiResponse<T>），失败（code !== 成功码）时抛 ApiError(code, msg)。
// 调用方解构 .data 取数据、.msg 取消息。
export interface ApiResponse<T> {
  /** 业务状态码 */
  code: number;
  /** 响应数据 */
  data: T;
  /** 响应消息 */
  msg: string;
  /** 时间戳（毫秒） */
  timestamp: number;
}

// 分页响应（对应后端 PageResult<T>）。
export interface Page<T> {
  /** 记录 */
  records: T[];
  /** 总数 */
  total: number;
  /** 页大小 */
  size: number;
  /** 当前页码 */
  current: number;
  /** 总页数 */
  pages?: number;
}

// 游标分页响应（对应后端 CursorResult<T>）。
// hasMore 为 false 时后端通过 @JsonInclude(NON_NULL) 省略 nextCursor；无数据时 records 始终为 []。
export interface CursorPage<T> {
  /** 当前页数据列表 */
  records: T[];
  /** 是否还有下一页 */
  hasMore: boolean;
  /** 下一页游标令牌（不透明 Base64URL；无更多数据时省略） */
  nextCursor?: string;
  /** 本次查询页大小 */
  size: number;
}

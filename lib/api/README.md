# lib/api — 数据层

所有后端调用的唯一入口。**组件里不写原生 `fetch`**；multipart / blob 统一走 `api.upload` / `api.blob`（内部经 `fetch.ts` 的 `apiFetch`），SSE 经 `lib/sse.ts` 的 `streamSSE`（内部亦走 `apiFetch` 并复用 `client.ts` 错误解析）。

## 约定

- 根路径 `env.apiBase`（`lib/env.ts`，读 `NEXT_PUBLIC_API_BASE`，默认 `/joker-box`）：web 下 dev 由 `next.config.ts` `rewrites` 代理、prod 由 nginx 反代；桌面（Tauri）构建由 `.env.desktop` 注入绝对地址（见 `fetch.ts` 头注释）。
- `fetch.ts`：`apiFetch` 是唯一网络入口——Tauri + 绝对地址时动态 import `@tauri-apps/plugin-http`（Rust 侧发请求，绕 WebView CORS），否则原生 fetch；`saveBlob` 统一「保存文件」（Tauri 弹系统保存框 + 写文件，web 走 blob 锚点下载）。web 构建不设 `NEXT_PUBLIC_API_BASE`，Tauri 分支编译期为 false 可被摇掉，web 零影响。
- 每个文件是一个后端模块的 typed wrapper，返回 `ApiResponse<T>`（结构 `{ code, msg, data, timestamp }`），成功码 `SUCCESS_CODE = 200`（`client.ts`）。业务异常后端保持 HTTP `200` + `code !== 200`（`401` 语义严格唯一，仅代表未登录/Token 失效）。
- **统一响应归一化与分层错误处理（`client.ts`）**：
  - 无论 HTTP 2xx 还是非 2xx，响应体可解析为 `HttpResult` JSON 时均优先提取 `msg` / `code` / `data`，并从响应头提取 `X-Trace-Id`（`traceId`）与 `Retry-After`（`retryAfter` 整数秒），统一封装为 `ApiError`（含 `code`、`status`、`httpStatus`、`message`、`data?`、`traceId?`、`retryAfter?`、`handled`、`isNetworkError`）。`data` 透传后端结构化错误负载（如动态表单 `POST /dynamicForm/submit` 400 时的 `{ fieldErrors }`）。
  - **全局横切兜底**（带 3s 窗口并发防抖 + 固定 Toast `id`，自动置 `handled = true`；支持单请求传 `silent: true` 跳过全局提示，供 `UserBootstrap` / `SystemPromptBanner` / `avatar` 等静默场景使用）：
    - `401`（请求携带了 token）：清空本地 token 与用户缓存（`handleUnauthorized`，即使 `silent: true` 也会清态），遵守守卫规范**不强跳 `/login`**，非 `silent` 时弹去重提示（附「去登录」按钮）。
    - `429`（触发限流）：按 `Retry-After` 弹去重 `toast.warning`。
    - `5xx` / 网络断开：弹去重 `toast.error`（`5xx` 在 `description` 附 `X-Trace-Id`）。
  - **业务层调用方**：普通业务异常（`-1` / `400` / `403` / `404` / `405`）保持 `handled = false` 抛出。弹窗提示统一用 `notifyApiError(err, fallback)`（自动跳过 `err.handled === true` 彻底防双弹）；内联提示/气泡场景用 `getApiErrorMessage(err, fallback)`。
- `api.post/put` 收 `{ body?, params?, silent? }`（body → JSON、params → query 自动 encode）；`api.get/delete` 收 `(path, params?, { silent? })`；`api.upload` 处理 multipart（不设 JSON Content-Type）；`api.blob` 处理二进制流（`!res.ok || contentType.includes("application/json")` 统一按 `HttpResult` JSON 解析错误）。

## 传参风格（易踩）

- 已重构模块的读接口（详情/树/选择器/列表）统一走 `GET query`，写接口多为 `POST body`；部分尚未重构模块仍为 `POST`。
- 部分是 **POST 却用 query 传参**（如 `/org/remove`、`/permission/remove`、`/permission/toggleStatus`、`/file/upload` 的 `parentId`、dynamicForm 的 `remove` 传 `id` / `deploy`、`stop` 传 `formId`）——写新接口时对齐后端，别默认全走 body。
- 文件上传/下载（`file.ts`、`dynamicFormFile.ts`、`aiChat.ts`、`codeFactory.ts`、`avatar.ts`）：统一走 `api.upload` / `api.blob` + `saveBlob`，复用 `client.ts` 的鉴权与错误解析通道。
- `aiChat.ts` 流式例外：`chatStream` / `chatResume` / `chatRetryStream`（SSE）共用 `lib/sse.ts` 的 `streamSSE`（内部走 `apiFetch`）读 `body.getReader()` 解析标准 SSE 帧（支持 `id:` 事件 ID、`event:` 命名事件、多行 `data:` 与 `: ping` 心跳注释行，自带 45s 首响应头超时与 45s 空闲 Watchdog，按 `controller.signal.aborted` 兼容 Tauri 取消）。**双阶段错误契约**：阶段 1（流建立前失败）按 `!res.ok || !contentType.includes("text/event-stream")` 经 `parseErrorResponse` 归一化为 `ApiError`；阶段 2（流建立后）`event: meta` / `status` / `finished` / `stopped` 为精简裸 JSON，默认事件沿用 `HttpResult`，仅 `[DONE]` 判正常完成（未收 `[DONE]` / `stopped` 提前 EOF 按连接意外中断回调 `onError`），服务端推送 `frame.code !== 200` 错误帧透出 `frame.msg` 落入失败气泡。主动停止走 `chatStop`（`POST /ai/completions/chat/stop`），活跃任务查询走 `getActiveRuns`（`GET /ai/completions/chat/activeRuns`）。

## 文件 → 后端模块

`client.ts`(请求基建 / `ApiError` / `notifyApiError` / `api.upload` / `api.blob`) · `fetch.ts`(`apiFetch`/`saveBlob` 统一网络与保存入口，桌面适配) · `auth`(getToken/userInfo/logout/register/mailCode/changePassword/updateUserInfo) · `avatar`(getAvatarUrl query?userId / uploadAvatar) · `permission`(统一权限资源 `/permission/*`：`myAccess`/`tree`/`info`/`apiPathTree`/`roleChoose`/`add`/`update`/`save`/`batchSort`/`toggleStatus`/`remove`) · `org` · `user` · `roleManage` · `apiPath` · `codeTable` · `codeFactory`(代码工厂 `GET tables` 查业务表 + `POST generate`/`downloadZip` 均 **JSON body** `CodeGenRequest`，压缩包下载走 `api.blob` + `saveBlob`) · `website`(前台 `GET /website/group`) · `websiteManage`(后台 queryPage/info/add/update/delete) · `systemPrompt`(系统公告 queryPage/info/add/update/remove/active) · `mail` · `ganDaShi` · `dynamicForm`(含 `info` 支持 `resolveDefault`、`GET /dynamicForm/fieldTypes`、`POST /dynamicForm/custom/action` 与 `extractDynamicFormFieldErrors` 结构化错误提取) · `dynamicFormFile`(上传/下载) · `process`(流程定义与实例；读接口 GET，remove/stop/deploy 走 **query 传参 id**) · `user`(queryPage/CRUD/角色机构绑定/selectorUserWithInfo/selectorInitByIds/selectorByScope) · `org`(queryPage/getOrgTree/CRUD/info/selectorInitByIds) · `file`(云盘) · `statistics`(统计中心 peopleCount/peopleCreateByDay/apiReqTotal，均 **GET**，后两者支持可选 query `days`/`limit`，数据展板) · `aiChat`(AI 会话 channelsWithModels/sessions/messages + chat；流式走 `lib/sse.ts`，附件走 `api.upload`/`api.blob`) · `index.ts`(汇出 `api`/`ApiError`/`notifyApiError`/`getApiErrorMessage` 等)

类型在 `types/`（按域分文件）。新增接口：在对应模块文件加 wrapper + 在 `types/` 加请求/响应类型。

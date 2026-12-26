# app/(front) — 前台路由组

Route group（`(front)` 不进 URL）。`layout.tsx`(Server) 只是薄壳，实际外壳在 `_components/FrontShell.tsx`(Client)——两种布局模式可切换（`lib/front-layout.ts` localStorage `front-layout` 持久化，`hooks/useFrontLayout` 响应式，切换入口在外观菜单 `components/AppearanceMenu.tsx`，所有用户可见；`useMounted` 门控首帧防跳变）：
- **top（默认）**：横向 Flex（左主列 Header + `SystemPromptBanner`（`right: var(--ai-panel-w)` 避让）+ `{children}` + Footer，右停靠 `AiChatDockPanel` sticky 全高）；顶栏放 `AiChatTrigger`。
- **side**：仿后台 app-shell（`SidebarProvider` + `_components/FrontSidebar` + `SidebarInset` + 右停靠 `AiChatDockPanel` + `AiSidebarAutoCollapse`）：inset 顶栏 = SidebarTrigger + 搜索 + `AiChatTrigger` + 外观 + UserMenu/登录注册；主区**内部容器滚动**（非 window scroll），Footer 在滚动区底部。
- **`/chat` 独立全屏页适配**：`FrontShell` 识别 `pathname === "/chat"` 时隐藏 Footer、锁满剩余视口高度，且右侧伴随面板与顶栏 AI 开关自动隐藏。

跨文件约定：布局根设 CSS 变量 `--front-chrome-h`（top=4rem Header 高 / side=0.5rem），页面内 sticky 偏移/scroll-mt 用它（如 website）；**写依赖滚动的代码不要监听 window scroll**（side 模式不触发），用 IntersectionObserver。`FrontShell` 内置 `FrontTitleSync`（当前路由命中前台菜单时同步 `document.title = "${menu.name} - Joker Box"`，不覆盖 `/settings/*` 等自带静态 `metadata` 的页面）。导航 Link 统一用 `hooks/useNavTo`（同 path 仅改 query 手动 popstate）。**FrontShell 同时被 `components/NotFoundPage` 复用**（全局 404 只套根布局、不进路由组布局，需自含前台外壳；改 FrontShell 结构时注意 404 页联动）。有 `loading.tsx`/`error.tsx`。

- `page.tsx`：首页，暂为空白（`return null`，内容待定）；路由保留（Header/侧栏「首页」、登出跳转都指向 `/`）。
- `chat/`：独立全屏 AI 对话工作台（**方案 B · 浮岛书斋**，`<RequirePermission>`，需在后台菜单管理配置 `/chat` 并授权；右侧伴随面板「在全屏页打开」按钮按该菜单权限自动显隐）。复用根级 `AiChatProvider` 会话与 `AiChatMessages`/`AiChatInput`（居中 `max-w-[740px]` 阅读宽，模型选择与刷新在底栏左侧模型胶囊内联面板，流式输出开关在底栏右侧「对话设置」浮层）；左侧可折叠独立浮岛圆角会话栏 `ChatSessionSidebar`（移动端变左侧抽屉，复用 `components/ai-chat/sessionGroup.ts` 时间分组）。`_components/`(ChatFullPage, ChatSessionSidebar)。
- `website/`：收藏网站（**方案 B · 搜寻门户**）。`<RequirePermission>`（菜单配白名单则未登录可见），通过 `useActiveMenu(MENU_TYPE.FRONT)` 优先带入菜单名称与描述。`/website/group` 分组，居中悬浮搜索胶囊（支持 `/` 快捷聚焦、`Escape` 清空，检索标题/简介/地址/组名）+ 居中分组筛选胶囊（实时反映各组匹配数，含「全部」）+ 4 列卡片网格。卡片采用主题安全首字徽标（文字固定 foreground，语义色仅做淡底与细环：`text-brand` 叠淡底在部分浅色主题对比度不足）、悬浮/聚焦/触屏常显复制链接按钮与外链图标、「全部」视图展示分组徽章。白名单公开。
- `file-server/`：码头云盘（**方案 C1 · 三栏检视云盘**）。`<RequirePermission>`，通过 `useActiveMenu(MENU_TYPE.FRONT)` 优先带入菜单名称与图标。返回上级 + 地址栏 + 目录搜索 + 类型筛选胶囊 + 双视图（文件夹/文件双区横向宽卡 / 列表，单击选中联动右侧 `FileInspector` 属性检视栏、双击打开/下载）+ 排序（名称/大小/时间，文件夹置顶）+ 真实 `UploadQueueBar` 上传队列 + 拖拽上传浮层 + 右键菜单。传参约定：`/file/list` 走 GET query，createFolder/delete/rename 走 POST query；upload 走 multipart（`parentId` 走 query）；download 走 GET blob+token（`saveBlob`）。`_components/`(FileCard, FileRow, FileMenuItems, FileInspector, UploadQueueBar, fileMeta, NameDialog)。
- `dynamicForm/`：动态表单填写页。`/dynamicForm?formId=&version=`，`<RequireAuth>`。复用后台设计器的 `DynamicFormRenderer`（渲染/联动/远程选项/校验）按 `info(formId,version)` 渲染已发布版本，`/dynamicForm/submit`（body formId/version/data）提交，成功态 + 再填一次（重拉）。hook `hooks/useDynamicFormFill`。
- `ganDaShi/`：干大事论坛（主题原生方案 A 布局 + 动态菜单图标/标题/描述优先带入）。`<RequirePermission>`。TipTap 富文本与清晰三层评论区层级（详见同级 README）。`_components/`(ForumInner, PostList, PostDetail, NewPost, CommentSection, CommentThread, RichTextEditor, RichContent, ResizableImage)。
- `tools/`：`jsonFormat`(统一可拖拽分栏 JSON 工作台：格式化/缩进切换/压缩/键排序/去转义与转义/非严格修复/错误定位/文件导入与 `saveBlob` 下载 + 可搜索 JSONPath 结构树，`_components/` 拆分)、`cron`(5 段联动编辑器+快捷构建+分组预设+语法速查+`cronstrue` 中文描述+`cron-parser` 未来 5/10/20 次时间轴与实时倒计时，`_components/` 拆分)、`signInCard`(占位)。均 `<RequirePermission>`。
- `process/`：流程前台（申请中心 `application/` + 审批中心 `approval/`），`<RequirePermission>`。视图编排/接口/表单接入/候选人选择约定详见同级 README。
- `code-maker/`：占位（`<RequirePermission>`）。
- `settings/`：个人设置（**方案 A · 曜石名片台**）。`/settings` 构建期 `permanentRedirect` 到 `/settings/profile`。`<RequireAuth>`（仅登录，不查 authPaths）包在 layout 级，居中单列 `max-w-3xl`：顶部横向曜石身份铭牌 `SettingsHero`（内置头像上传点选预览/确认/取消，multipart 走 `lib/api/avatar.ts` 的 `uploadAvatar`，成功后广播 `avatar_change` 同步所有 `UserAvatar` 实例）+ 居中胶囊分段导航 `SettingsNav`（`SETTINGS_NAV` 数组，加设置页 = 建子路由 + 加一项）+ 分节柔影表单卡：`profile/`（用户名与绑定邮箱只读展示、昵称/性别胶囊分段/手机号，空手机提交 null 清除，不再传 userId）、`security/`（改密码 JSON body 传参，密码规则 8-20 位可见字符，实时 3 段强度条与规则核验）。
- `_components/`：FrontShell（方案 B 无界画布双模式外壳，layout 与 NotFoundPage 共用）、Header（桌面浮岛 DesktopNavIsland + 移动抽屉 MobileNavDrawer）、FrontBreadcrumb（side 模式斜杠面包屑）、FrontSidebar（side 模式浮岛侧栏，`AppSidebar` 薄封装）、Footer（杂志风双栏收尾）、UserMenu（顶栏头像入口，内容在 `components/user-menu/`）。

导航是 backend-driven（`useMenuTree` menuType=-2），图标读 `menu.icon`。守卫规则见 `components/README.md`。

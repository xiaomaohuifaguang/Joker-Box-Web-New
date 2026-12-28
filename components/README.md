# components — 跨路由共享组件

路由私有的组件放该路由的 `_components/`（不进路由）；这里是**跨路由共享**的。

## ui/
shadcn/ui（`radix-ui`）primitives ~50 个 + `sonner`。`components.json` + `lib/utils.ts` 的 `cn()`(clsx+tailwind-merge)。用主题 token（`bg-background`/`rounded-md`/`shadow-sm` 等），换预设只换 token 值。状态徽标用 `Badge` 语义变体（`success`/`warning`/`info`/`destructive`/`outline`），不要在 className 里写死颜色；`default` 是品牌金，留给主操作。列表里的删除图标默认中性色、悬停才变红。

## 守卫（统一规则：未登录或无权限 → 404，隐藏页面存在）
- `RequireAuth`：登录守卫，用于**非导航页**（不在权限树、只需登录，如 `/settings`）。
- `RequirePermission`：前台**导航/路由页**守卫，当前 URL（含带 `?` 路由的 `pathname + search`）在 `myAccess("FRONT").routes` 内才放行；与 `RequireAdmin` 共用 `lib/nav-match` 的 `hasRouteAccess`。
- `RequireAdmin`：先判登录 + `user.admin===true`，通过后再挂载 `useAccess("ADMIN")` 校验 URL 是否在 `routes` 内（`/console` 仪表盘除外）。
- `PermissionGate`：操作级权限显隐门控（纯消费 `actionCodes`，无超管跳过逻辑，支持 `code`/`anyOf`/`allOf`/`scope`/`fallback`）。
- 三者都用 `useMounted` 跳首帧避免已登录刷新闪 404。系统状态页统一走曜石铭牌体系：`StatusPlaque`（墨色金属雕版头 + 温润操作面）与 `RouteLoading`（曜石细环胶囊），`ErrorState`/`ComingSoon`/`NotFoundPage`/`ForbiddenPage`（均套 `FrontShell`）及 `app`/`(front)`/`console` 的 `error.tsx`、`loading.tsx` 全员复用（403 仅测试页用）。

## 根布局常驻 / 全局
- `UserBootstrap`：登录态变化时拉/清用户信息（已登录每次挂载重拉 `fetchUserInfo`，`useRef` 防 setUser 重 fetch 循环）；拿到 userId 后把匿名身份的系统提示已读合并进账号（`mergeAnonInto`，幂等）。
- `SystemPromptBanner`：全局公告横幅（仅前台 `FrontShell` 挂载；**轻盈浮岛**毛玻璃白底 + 左侧 `3px` 品牌彩条）。`top` 布局用 `fixed top-16` 避让 `--ai-panel-w`，`side` 布局传 `inset` 改为 `absolute inset-x-0 top-14` 贴合 `SidebarInset` 顶栏；外层 pointer-events-none 只卡片可点，限高 40vh 可滚。挂载拉 `POST /system/prompt`（白名单，无参 → 生效中公告），过滤当前身份已读后垂直堆叠、各自可关；**点 X = 已读**（`lib/systemPromptRead`：localStorage `read_system_prompts` = `{[owner]: id[]}`，owner=已登录 userId / 未登录 anon；登录时 anon 已读合并进账号）；**拉取成功后 `pruneReadIds` 清掉已不在活跃列表的已读 id**。无公告/拉取失败不渲染。
- `AppearanceMenu` / `AppearancePanel`：外观入口（**曜石调色工作台**：曜石实时预览台 + 双色宝石球矩阵，悬停先预览配色/气质，含明暗快切与前台布局线框切换）。读取 `lib/theme.ts` 的 `PRESETS`（缺 `tagline`/`preview` 的自定义主题自动用 `swatch` 回退）。桌面是顶栏按钮浮层（单层 `PopoverContent` 卡片壳），移动端把 Panel 内联进抽屉菜单（不在 Sheet 里再开浮层）。
- `CommandMenu`：全局搜索（**曜石指挥台**：`Ctrl/Cmd+K` + 顶栏按钮，同源曜石金属顶舱 + 左侧品牌指示轨 + 等宽路由 + 键盘 `↑↓`/`Tab`/`Enter`/`Esc`）。按管理员身份拆分挂载子组件，确保非管理员绝不拉取后台菜单，且首次打开前不发请求；管理员展示 `全部/前台/后台` 分区筛选。
- `app-shell/`：`AppSidebar`（前台 side 模式 + 后台共用的侧栏，`FrontSidebar`/`ConsoleSidebar` 只是传参的薄封装）、`SidebarUserMenu`。
- `console/`：后台页面共享视觉原语（**方案 B · 曜石冠顶台**：`ConsolePageHeader` 曜石冠顶动态菜单标题、`ConsoleTableCard`、`ObsidianDialogContent`、`ObsidianConfirmDialog`），详见同级 README。
- `user-menu/`：用户菜单共享件。`UserMenuDropdown`（所有桌面入口，含防误触和退出确认，`context` 区分「后台管理」/「返回前台」）、`UserMobilePanel`（移动菜单）、`UserIdentity`、`LogoutConfirmDialog`。**改用户菜单只改这里。**
- **导航匹配约定**：选中态一律用 `lib/nav-match.ts` 的 `resolveActiveMenuPath` + `menuContains`（支持 `ROUTE.activeMenu` 高亮与最长路径匹配），面包屑用 `findNavTrail`（`ROUTE` 追加自身名称），守卫用 `hasRouteAccess`，导航 Link 的 onClick 用 `hooks/useNavTo`（同 path 带 query 时回列表）。不要在组件里手写 `startsWith`。
- `ComingSoon`：占位页（Client，走 `StatusPlaque` 的 `SOON` 铭牌；传 `defaultTitle`/`defaultDescription` 时自动联动命中菜单的 `name` 与 `description`）。
- `Container`：内容容器 `max-w-[1600px]` + 响应式左右内边距（`px-4 sm:px-6 lg:px-8`），`className` 可覆盖（全宽页用 `w-full max-w-none`）；前台 Header/Footer 也用它，保证与内容对齐。
- `ai-chat/`：AI 会话助手（**方案 B · 浮岛书斋**；根布局 `AiChatProvider` 持有唯一会话状态，跨前后台跳转与 `/chat` 全屏页不丢流式；未登录或无 `/chat` 前台路由权限时不挂载内部状态机与快捷键，首次打开面板或进 `/chat` 才 `chat.init()` 懒加载）。**顶栏入口** `AiChatTrigger`（前后台顶栏共用，登录且拥有 `/chat` 权限可见，`/chat` 下隐藏，支持 `Ctrl+.` 快捷键）；**面板宿主** `AiChatDockPanel`（合并单层 `h-11` 通透顶栏；桌面 `>=1024px` 默认右侧停靠挤压浮岛 + 左边缘拖拽改宽 `340~720px` 且左侧主区保底 `520px`、双击复位 `420px` + 一键切换无遮罩悬浮浮岛；`<1024px` 退化为毛玻璃 `Sheet` 抽屉；停靠态同步 `--ai-panel-w` 给 `SystemPromptBanner` 避让；`AiSidebarAutoCollapse` 在 `<1440px` 停靠展开时自动折叠左导航栏；顶栏「在全屏页打开」与伴随面板统一跟随 `hasRouteAccess(frontRoutes, "/chat")`）；**对话内容** `AiChatWorkspace` + `AiChatMessages`（暖染纸笺用户气泡 + 全宽无竖线书页流 + 圆角思考胶囊，支持 `centered` `max-w-[740px]` 与 `onPickStarter`）+ `AiChatInput`（浮岛作曲坞，模型选择与刷新收纳在底栏左侧模型胶囊内联面板，流式输出开关收纳在底栏右侧「对话设置」浮层，支持 `centered` 与 `prefill`）+ `AiChatSessionList` + `sessionGroup.ts`（时间分组共享工具）。状态机 `hooks/useAiChat`，数据层 `lib/api/aiChat`。
  assistant 消息 Markdown 渲染（`AiMarkdown`：react-markdown+gfm 懒加载，prose 主题）；「对话设置」浮层内 `Switch` 可切流式/整段（默认开启，localStorage `ai-chat-stream` 持久化，整段走 `chatOnce`）。
  内容区：GFM 表格/任务列表/引用主题化，代码块卡（复制/语言标签/横向滚动 + Shiki css-var 高亮融入预设 token，流式降级），KaTeX 数学，Mermaid 图（懒加载 + token 主题 + DOMPurify 过滤 SVG），消息级复制全文 + 回到底部浮钮；样式统一 `[data-ai-md]` 作用域。

## 业务共享件（多管理页共用）
- `DataPagination`：列表分页条（总数 + 每页条数 + 页码，手机收成当前/总页）。新列表直接用，不要再手写分页。
- `LoadMoreTrigger`：游标分页通用底部触发器（`IntersectionObserver` 边缘自动加载 + 手动兜底按钮；错误态暂停自动加载防死循环、保留点击重试；支持 `auto={false}` 纯手动模式如楼中楼二级回复；兼容前台 top/side 滚动与 `ScrollArea`）。
- `TableEmptyRow`：表格空状态行，有下一步时传 `description`/`action`。
- `auth/`：登录/注册**曜石牌匣**外壳与护牌（`AuthShell` 极净径向淡光舞台 + 双材质曜石金属主牌与登录/注册切换、`JokerWingCard` 两翼菱格曜石护牌与密码聚焦收拢、`PasswordInput` 显隐密码、`AuthSubmitButton` 追光按钮；样式在 `app/styles/features/auth-stage.css`）。
- `menuIcons.tsx`：Menu 图标注册表（`MENU_ICON_GROUPS` 14 类 ~149 个）+ `MenuIcon` switch 渲染（菜单管理选择 + 前台/后台导航渲染共用；硬编码 switch 规避 react-hooks static-components）。
- `ApiPathBindingTree`：api 绑定选择器（左服务/分组导航 + 右接口明细双栏，三态 checkbox，`roleBind` 回显、`whiteList` 禁用并默认隐藏；支持多词搜索高亮、全部/已选/未选筛选、当前视图批量勾选、传 `initialSelected` 展示本次变更 `+N/-M` 明细与重置、`disabled` 只读浏览态）；权限/角色管理共用（定高容器下传 `className="h-full"`）。
- `TriCheckbox`：三态勾选框（all/some/none）；`ApiPathBindingTree` + `PermissionCheckboxTree` 共用。
- `process-flow/`：流程图共享件（后台流程设计器 + 前台实例页「流程预览」弹窗共用）——节点体系 `nodes.tsx`、rawData↔画布纯函数 `flow-utils.ts`、只读画布 `ProcessFlowCanvas`、自包含触发件 `ProcessPreviewButton`。详见同级 README。

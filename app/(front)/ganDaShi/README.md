# ganDaShi — 干大事论坛

`<RequirePermission>`。三视图（列表/详情/发帖）：**state 驱动 + `window.history.pushState` 同步 URL**（`?thread=id`/`?new=1`/无参=列表，`ForumInner`）。**不用 `router.push` 切 query**——软导航不可靠（见 AGENTS.md「通用坑」）；`popstate` 监听同步前进/后退，URL 可分享/刷新还原。**动态菜单联动**：`ForumInner` 通过 `useActiveMenu(PERMISSION_SCOPE.FRONT)` 优先带入菜单名称、图标与描述，未命中时兜底默认值；浏览器页签标题由 `FrontShell` 的 `FrontTitleSync` 联动。

- **视觉与层级**：方案 A 布局 + **主题原生配色（不用曜石深色）**，跟随 11 套主题与明暗模式。列表顶部横栏 + 柔影帖子卡（仅展示真实字段：作者头像、名称、时间、`viewCount`，不虚构评论总数）。详情为精装文章卡 + 单张讨论卡，主评之间用细横线分隔并严格拆成三层（人+时间左右分离 / 缩进正文 / 低调操作行），二级楼中楼收入柔和浅底容器，支持悬停显示删除。
- **列表**（`PostList`）：防抖搜索 + 游标分页（`LoadMoreTrigger`）+ 帖子卡（标题/digest/作者/时间/浏览量）。
- **详情**（`PostDetail`）：content 用 `RichContent`（`prose`+`DOMPurify` 渲染）+ 嵌套评论（`CommentSection`/`CommentThread`：根评论倒序游标 + 二级回复正序手动展开 `replayCount` 条 + 回复表单）。
- **发帖**（`NewPost`）：大号无边框标题 + TipTap 编辑器（`RichTextEditor`）→ content(HTML)+text(纯文字)。
- 删帖、删评论（作者/admin，`createBy`）。`usePostPage`/`useComments`。

## TipTap 富文本
TipTap（headless+主题 token，starter-kit+link+placeholder+image，`compact` 评论用）+ `@tailwindcss/typography`(prose) + `DOMPurify`(`typeof window` 守卫避 SSR)。图片 base64 内联，canvas 压缩 maxW=1200 JPEG 0.85，>1MB 拒绝，工具栏+粘贴/拖拽自动插入。

### ResizableImage（`extension-image` extend，`inline:true` 图文混排 + `allowBase64`）
width/height 都存 **px 数值** attrs（拖拽/提交/回显统一单位）。**8 圆饼手柄**（NodeSelection 选中时显示，相对 `NodeViewWrapper as="span"` 定位）：4 角等比、E/W 边中点横向变形、N/S 边中点纵向变形。**拖拽走 PM 事务 `setNodeMarkup`（不直接改 DOM）→ 手柄与图片永远同步；`NodeSelection.create` 锚定 → 选区/光标不跳、可反复缩放**。扩展级 `renderHTML` 把 width/height 合并进**单个 style**（避免各 attribute 的 style 互相覆盖丢失）+ 补 `display:inline-block; vertical-align:middle`（序列化出的 `<img>` 详情页图文同行、基线对齐）。

### `.prose img` margin 特异性坑
`globals.css` 用更高特异性选择器覆盖（`.prose [data-node-view-wrapper] img` 编辑器，否则缩放手柄上下不贴图；`.prose[data-rich-content] img{display:inline-block;vertical-align:middle;margin:0}` 详情页，否则图文换行）——原理见 AGENTS.md「通用坑」。

### RichContent 窄屏自适应
缩放的图片存内联 px width/height（特异性高于 `prose-img:max-w-full/h-auto`）。宽屏按用户拖的 w/h（含变形）；容器窄于内联 width 时（`ResizeObserver` 检测渲染宽 < 内联宽），JS 清内联 height 回等比 → 不溢出不压扁；回宽屏从 `data-orig-height` 还原变形高度。

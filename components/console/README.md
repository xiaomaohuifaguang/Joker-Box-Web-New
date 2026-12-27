# components/console — 后台页面共享视觉原语（方案 B · 曜石冠顶台）

后台 15 个管理页、数据展板与后端代码工厂前端模板（`templates/code-factory/frontend/*.ftl`）共用的统一外壳组件。全部颜色走主题 token / `OBSIDIAN_INK_VARS`，零硬编码 hex；弹窗均直接样式化单层 `DialogContent` / `AlertDialogContent`，兼容全部 11 套主题与 `joker`/`midnight` 动效，避免双层框。

- `ConsolePageHeader`：曜石冠顶页头。**动态菜单标题与描述约定**：列表/工具页传 `defaultTitle` / `defaultSubtitle`（命中菜单时优先整条采用 `menu.name`、`menu.icon` 与 `menu.description`，未填或未命中时回退默认值）；二级详情页或动态运行态传 `title` / `subtitle` 显式锁定业务对象名/实时摘要，不被菜单配置覆盖。同步导出 `CREST_OUTLINE_BTN_CLASS` 供冠顶条上的次要按钮使用。
- `ConsoleTableCard`：温润数据面板（`toolbar` 筛选带 + 轻表头高对比主体 + `footer` 分页栏），Server Component。
- `ObsidianDialogContent`：单层曜石弹窗外壳（曜石金属头 + 实底 `bg-surface` 主体 + 底部操作栏）。
- `ObsidianConfirmDialog`：单层曜石危险删除/二次确认弹窗（支持异步 `busy` 锁定与 `extraAction` 扩展按钮）。

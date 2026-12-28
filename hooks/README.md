# hooks — 客户端数据/状态 hooks

命名 `useXxx.ts`，全部 client-only（static export 下运行时数据都在客户端拉）。分三类：

## 认证 / 用户 / 主题（全局）
- `useAuth`：token 登录态，`logout()` = clearToken + clearUser + `window.location.href="/"` 硬导航。
- `useUser`：当前用户缓存。
- `useTheme`：`scheme`(明暗) + `preset`(11 套预设，见 `app/styles/README.md` 契约)，localStorage 持久化。
- `useMounted`：跳首帧（token 是 client-only，守卫避免已登录刷新闪 404）。
- `useCredentials`：记住密码（base64）。

## 权限快照与树（backend-driven）
- `useAccess`：按 `scope`（`ADMIN` / `FRONT`）拉取 `GET /permission/myAccess?scope=`（`menus`/`routes`/`buttonCodes`，无 `superAdmin`）。模块级缓存 keyed by `${scope}:${token ?? "anon"}`（并发去重、失败不缓存），暴露 `invalidateAccessCache(scope?)` 实现 stale-while-revalidate 刷新（同身份下不清空旧快照防守卫卸载当前页）；导出纯函数 `hasPerm`/`hasAnyPerm`/`hasAllPerms`。
- `usePermissionTree`：权限管理页与角色授权用，拉完整四类节点树（`GET /permission/tree?scope=&includeDisabled=`）+ `refresh(silent?)`。
- `useActiveMenu`：优先匹配 `routes`（支持 `MENU`/`ROUTE` 的 `icon`/`description`/`activeMenu`），再回退 `menus` 最长前缀匹配。

## 业务分页 / 数据（一模块一 hook）
`useOrgTree` `useOrgPage` `useUserPage` `useRolePage` `useApiPathPage` `useCodeTablePage` `useCodeItems` `useWebsiteGroups` `useWebsitePage` `useMailPage` `usePostPage` `useComments` `useDynamicFormPage` `useFileList`

约定：页码分页 hook 通常收 `{ search, current, size, refreshKey }` 返回 `{ page, loading }`；增删改后父组件 `setRefreshKey(k=>k+1)` 触发重拉。游标分页 hook（`usePostPage`、`useComments`、`useAiChat` 的会话/消息）基于 `CursorPage<T>`，筛选/搜索变化时清空 cursor 重拉首屏，续拉按 `id`/`sessionId`/`messageId` 去重并返回 `{ records, loading, loadingMore, hasMore, error, loadMore }`。

## 其它
- `use-mobile.ts`(`useIsMobile`)：断点检测，Console sidebar 移动端自动 `Sheet` 抽屉用。
- `useSlidingIndicator.ts`：顶栏浮岛导航滑块定位（DOM 直写 + ResizeObserver，支持异步菜单重算）。

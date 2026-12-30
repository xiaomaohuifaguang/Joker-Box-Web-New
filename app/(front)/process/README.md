# app/(front)/process — 流程前台（申请中心 + 审批中心）

流程的用户侧：`application/`（申请中心，我发起的）+ `approval/`（审批中心，待我审批的）。两目录平行，各带通用页 `page.tsx` 和分类页 `[type]/page.tsx`（分类如 `/process/application/oa`，静态导出靠 `generateStaticParams` 枚举 type，新 type 要重新 build）。均 `<RequirePermission>`。

分类 type 注册表在 `lib/process-types.ts`（`PROCESS_TYPES: { type, name }[]`，含默认分类 `{ type:"default", name:"默认分类" }`，`DEFAULT_PROCESS_TYPE`）。**通用页 = 默认分类页**：`/process/application` `/process/approval`（路由不带 default）接口按 `processCategory=default` 传参（Inner 里 `processType ?? DEFAULT_PROCESS_TYPE`）；`generateStaticParams` 从注册表派生但**排除 default**（不产出 /default 路由），新增 type 只改注册表。两中心列表标题用 `processTypeName(processType)` 拼前缀（如「OA申请中心」；**默认分类/通用页不拼名**，仍「申请中心」；未知 type 返回 `""`）。将来 type 与后台配置联动时只换该文件数据源。

## 视图编排（两目录同一套约定）

state 驱动视图 + **原生 `window.history.pushState` 同步 URL**（可分享/刷新/前进后退），**不用 `router.push`**（静态导出下同 path 仅改 query 的软导航不可靠，见 AGENTS.md 通用坑）。`useSearchParams` 是权威来源（外部 `<Link>` 互跳/前进后退必更新），内部 `go()` 跳转用 `override` 覆盖层立即生效（pushState 不经 Next 路由、不重渲染）；`popstate` 用 `window.location` 重算兜底。视图 = 判别联合 `View`（`name` + 参数），`parseView`/`viewToUrl` 双向映射 query。

- **申请中心** `ApplicationInner`：`list`（发起区块 + 我的流程列表）/ `start` 发起 / `detail` 查看 / `edit` 草稿编辑 / `handle` 待处理（复用审批中心 `HandleView`，pass 文案改「提交」）。
- **审批中心** `ApprovalInner`：`list` / `detail`，detail 按 `kind` 分 `handle`（待办处理，可编辑表单）/ `claim`（待认领，只读+确认认领）/ `view`（已办，只读）。

## 数据接口（`lib/api/process.ts`，类型见 `types/process.ts`）

- 列表：`useProcessInstancePage` → `POST /processInstance/queryPage`（body 带 `processCategory`=路由 `[type]`，通用页=默认分类传 `default`；两个 Inner 透传到列表面板）。申请 tab `INSTANCE_TABS`（待处理6/进行中1/全部5/草稿0），审批 tab `APPROVAL_INSTANCE_TABS`（待办2/待认领3/已办4）。
- 发起区块：`StartProcessSection` → `GET /processDefinition/deployList`（**query 传 `processCategory`**，同上通用页传 `default`）。
- 详情：`getProcessInstanceInfo(id, taskId?)` → `GET /processInstance/info`（**query 传参**，审批/处理场景带 taskId）。`ProcessInstance.taskName`（与 taskId 同级，待办/待认领列表 + 处理/认领详情返回）：审批列表「任务」列**仅待办(2)/待认领(3)渲染**（常驻可见——同实例多任务行的关键区分；已办(4) 不渲染该列），详情页走 `ProcessWorkHeader` 的 `taskName`（副标下「当前任务」行）。
- 发起定义信息：`getProcessDefinitionStartInfo(id, version?)` → `GET /processDefinition/startInfo`（query 传 `id` 与可选 `version`）。
- 流程预览/追踪：`getProcessDefinitionInfo(id, version?)` → `GET /processDefinition/info`（query `id` + 可选 `version`，不传=最新）。入口=`components/process-flow` 的 `ProcessFlowButtons`（「流程预览」常驻纯图；传 `track` 追加「流程追踪」按钮；两按钮共享一次请求、按 `definitionId|version` 缓存）：DetailView/HandleView 走 `ProcessWorkHeader` 的 `action` 槽位，StartView/EditView 自定义 header 直插；version 一律传实例自身的 `processDefinitionVersion`（预览图与实例版本一致）。**流程追踪**：`processInstance/info` 返回 `processTrack`（doneNodeIds/passedEdgeIds/activeNodeIds/currentNodeId，后者仅处理页带 taskId 时返回）——DetailView/HandleView 透传给按钮组（绿=已走过/蓝=当前/灰=未经过 + 图例，视觉契约见 `components/process-flow/README.md`）；追踪弹窗右侧常驻处理记录面板：未选中节点（默认/点空白）= 流程处理时间线（`processTrack.processHandleInfoList`，全节点混排按时间排序），选中节点 = 该节点轮次会签栏（`processTrack.nodeRoundRecordInfoList`，key=节点 id，`PROCESS_HANDLE_TYPES` 徽标映射，后端已排序原样渲染；记录含当前活动任务：to_claim 待认领=无处理人无时间 / to_do 待办=有处理人无时间，空字段不渲染占位）；StartView/EditView 无 track 只有「流程预览」。
- 动作：`start` / `saveDraft`（编辑/提交已有草稿传 `id`，新建不传；返回 `ProcessInstance`；`saveDraft` 不含 `nodeCandidateUsersChoose`）；`claim` / `pass` / `reject` / `back`（按 `taskId` 提交各自 DTO，不再传 `processInstanceId`）；另封装 `GET /processInstance/backConfig` 与 `GET /processInstance/availableBackTargets`。

## 共享件（`_components/`，申请/审批跨目录复用，申请侧放 application/_components）

- `ProcessForm.tsx`：流程表单接入。`hasProcessForm` 判空、`seedProcessFormValues` 回填草稿 value、`useHasVisibleProcessForm` 实时判断当前权限与联动下是否存在可见字段（驱动 B1 有表双栏 / 无表居中自适应）、`ProcessFormFields` 把节点**字段权限 permission**（HIDDEN/READONLY/REQUIRED，优先级高于表单设计配置）映射进字段后用共享 `DynamicFormRenderer` 渲染。readOnly=整表只读（查看态）；linkage=是否引入联动（查看默认不引入，可用「按联动显示」开关切）。
- `ProcessWorkHeader.tsx`：详情与无表单居中批办卡头部（№ 钢印编号 + 任务胶囊 + `font-brand` 标题 + 流程名版本 + 微倾斜状态徽标）。
- `NextTaskCandidatePicker.tsx`：下一用户任务候选人选择（`prev_choose` 上一节点指定），支持 `columns`（`1` 窄栏单列 / `2` 居中卡双列 / 默认 `4`）与 `className`。仅渲染需选人的节点（`chooseRequired === true` 且有 `candidateUsers`，候选人后端已给定、复用 `UserSelectorVO` 含 `id`/`username`/`nickname`，不走远程搜索）；每节点一个**选择器**（触发器 + 内联绝对定位下拉面板不 portal、面板带搜索，交互对齐动态表单 `MultiSelectControl`：div role=button + pointerdown 外部收起），`chooseMultiple === true` 多选、否则单选。值=`Record<nodeId, number[]>`，提交装进 `nodeCandidateUsersChoose`；`missingChooseNodes()` 校验。**坑**：`nodeId` 是该功能前提（选择器 React key + `nodeCandidateUsersChoose` 的 map key 都用它），后端若不返回会表现为「选项能 hover 但点击无效 + 控制台 duplicate empty key 警告」——选择器 `onChange` 有 `nodeId != null` 守卫会静默吞掉点击。

## 表单 + 下一任务选人的提交/校验约定（Start/Edit/Handle 三视图一致）

- 填表单（`taskForm`/`startForm`）+ 选人（`nextUserTaskInfos` 里 `chooseRequired === true`）→ 提交 `nodeCandidateUsersChoose`。
- 校验时机：**「发起 start / 通过 pass」才强制**——表单必填（`rendererRef.validate()`）+ `prev_choose` 选人（`missingChooseNodes`）；**存草稿 saveDraft / 驳回 back / 拒绝 reject 不校验**。
- `nextUserTaskInfos`：startInfo 与 `processName` 同级、info 与 `processDefinitionName` 同级；**仅 `chooseRequired === true`（`prev_choose`）返回 `candidateUsers`**，其它策略不返回、前台不展示。

## 视觉与布局（方案 A 列表 + 方案 B1 自适应工单页）

- **申请中心 / 审批中心列表**（**方案 A · 浮岛签批台**）：通过 `useActiveMenu(PERMISSION_SCOPE.FRONT)` 优先带入菜单图标/标题/描述（回退 `${processTypeName(processType)}申请中心` / `审批中心`）。申请中心顶部为快捷发起浮岛网格（`StartProcessSection`，超 6 项出现筛选框）；两中心列表均为圆角浮岛卡 + 胶囊页签 + 圆角搜索框 + 底部分页栏。
- **四工单视图**（`StartView` / `EditView` / `DetailView` / `HandleView`，**方案 B1 · 自适应居中收束**）：外层统一固定 `@container/work max-w-6xl`（消除加载态→无表单态及联动切换时的水平跳动）。通过 `useHasVisibleProcessForm` 判定当前是否有可见表单字段——有可见字段时走 **`@4xl/work` 8/4 双栏签批台**（按容器宽度自动缩单栏，兼容 `side` 侧栏与右侧 AI 伴随面板；左表单单据 / 右粘性工单信息与操作栏，`ProcessFlowButtons` 用 `fullWidth`）；无表单或全部隐藏时自动收束为 **居中 `w-full max-w-4xl` 自适应批办卡**（与独立动态表单纸宽度对齐，避免左侧大片留白）。

## 各 `_components/`

- 申请：`InstanceListPanel`（浮岛卡+胶囊 tab+搜索+表格+分页；操作列 待处理=处理/草稿=编辑/其他=查看；**行 key=id+taskId 复合**——待处理 tab 同一实例可多任务多行，单 id 撞 key）、`StartProcessSection`（3 列快捷发起浮岛网格）、`StartView`（发起，B1 自适应）、`EditView`（草稿编辑，B1 自适应，body 带 `id`）、`DetailView`（只读详情 + 待认领时「确认认领」，B1 自适应）。
- 审批：`ApprovalListPanel`（浮岛卡+胶囊 tab+列表；操作进 handle/claim/view；行 key 同上做 id+taskId 复合——待办/待认领同一实例多任务多行）、`HandleView`（处理，B1 自适应：可编辑表单+联动 + 审批操作 pass/reject/back，点按钮弹确认框可填意见；back 仅 backType=choose 需选目标节点）。

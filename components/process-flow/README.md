# components/process-flow — 流程图共享件（设计器 + 前台预览/追踪共用）

流程引擎画布的跨端共享层：后台流程设计器（`app/console/process-manager/designer/`）与前台流程预览/追踪（申请/审批中心实例页「流程预览」「流程追踪」弹窗）共用同一套节点渲染、正交避障布线、主题化画布底图与 rawData 转换。

- `nodes.tsx`：节点体系——**V3-B2 顶线双区微卡风格**（纯中性 `bg-card` 实体壳体零 11 套主题冲突 + 暗色极细内高光 + 拖拽轻抬）：`ProcessNodeKind`（含自动抄送节点 `ccNode`，归入「任务」组复用 `TaskNode`）/`ProcessNodeData`（含运行时 `__trackState`）/`ProcessEdgeData`（含可选 `portLocked`/`waypoints`）类型、`PROCESS_NODE_REGISTRY`（分组/形状/锚点/出入线约束/配色）、三个形状族组件（事件圆 44/48px、任务双区微卡 204×70px 含顶部 2px 居中语义细线与底栏业务摘要/能力微标及追踪态淡彩状态条、网关嵌套双层圆润菱形外框 60×60px 内 44×44px `rounded-[11px]`）、共享四向 `<NodeHandles>`（配合 `ConnectionMode.Loose`，支持四向进出、18×18px 扩展热区、隔断底环、只读画布全隐藏）、`FlowNodeInteractionContext`（编辑态单选悬浮 `NodeToolbar` 含追加/重命名/复制/删除与双击行内改名）、`processNodeTypes` 注册表。另含编辑交互导出（`processNodeContextHandler`/`hitEdgeIdAt`/`APPLY_NODE`/`PROCESS_NODE_LIST`/`nextKindLabel`），仅设计器用。
- `routing.ts`：纯 TS 正交避障布线引擎（零 React/DOM 依赖）——四向动态选口 `pickBestPorts`（兼顾正向/纵向/回边外绕）、`sideNormal`（导出供拖线复用）、旧端口归一化 `normalizePortSide`（`out-top`/`out-bottom`→`top`/`bottom`）、同侧多边分槽、`computeEdgeRoutes`（稀疏 Hanan 正交网格 + 二叉堆 A* 避障寻路，规避节点及下方 `NodeLabel`，含拐点/平行重叠/交叉惩罚与 `<=6px` 微错位拉直）、14px 圆角路径与最长水平段标签定位，以及手动 `waypoints` 兼容。
- `ProcessEdge.tsx`：自定义正交边组件（`processEdgeTypes`）+ 画布级 `FlowRouteContext`（一次批量路由供全部边消费，支持 focus mode 标签同步淡化、交叉微断桥护边 `canvasBgCss`、`dropTargetEdgeId` 拖压「松手插入此处」胶囊、无漂移悬停 `+` 快捷插入：有标签合体胶囊、无标签外定位 div + 内动画 button 隔离、选中态隐藏防撞抓手）。内置 `EdgeLabelRenderer` 多主题自适应胶囊标签；编辑态选中后支持**全形态正交拖线**（2 点直线 / 3 点 L 形 / 4+ 点折线药丸抓手，自动避让标签与端点 `edgeupdater`，双击抓手还原自动路由）。
- `FlowChrome.tsx`：设计器与前台只读画布共用的单层低对比点阵 `Background`（可切换显隐）、磨砂水平微胶囊缩放控件条（`− | 缩放% | + | 适应画布 | 缩略图显隐 | 网格切换`）、语义着色 `MiniMap`（设计态按节点类型着色、追踪态按绿/蓝/灰着色，可切换显隐）——颜色全走主题 CSS token，11 套预设 × 明暗自动适配。
- `ProcessConnectionLine.tsx`：所见即所得的正交拉线预览（带箭头 + 合法工程蓝/非法错误色虚线），仅设计器用。
- `HelperLines.tsx`：节点拖动时的中心/边缘磁吸对齐 `applyHelperSnap`（6px 阈值）与参考线覆盖层 `<HelperLines>`，仅设计器用。
- `layout.ts`：自动整理布局引擎（`layoutProcessGraph`）——动态 `import("elkjs/lib/elk.bundled.js")` 懒加载（不进首屏 bundle），`layered` + `ORTHOGONAL` + `BRANDES_KOEPF`，计入下方 `NodeLabel` 占位并做图形中心对齐补偿 + 直连微对齐，消除不同高度形状间的错位台阶。
- `flow-utils.ts`：rawData ↔ React Flow nodes/edges 的纯函数转换（`nodesFromRaw`/`edgesFromRaw`/`createEdge`/`nodeSizeFor`/`resolveEdgePorts`）+ 共享边视觉状态 `applyEdgeVisual`、信号色 `edgeColors(isDark)` 与画布微沉底色真源 `canvasBackdropColor(isDark)`。**反方向**（保存路径 stripNode/stripEdge/buildRawData）留在设计器。
- `ProcessFlowCanvas.tsx`：只读画布（纯展示，加 `.flow-readonly` 隐藏锚点）：`rawData` + 可选 `track?: ProcessTrack`。与设计器共享 V3-B2 节点、交叉微断桥、正交避障与磨砂控件条；追踪态注入 `__trackState` 驱动任务底栏状态条与右上角角标，并将指向活跃节点的已走过连线叠加流向动效。**父容器必须显式定高**（如 `h-[70vh]`）；通过 `nodeSizeFor` 补 `initialWidth`/`initialHeight` 避免只读受控画布 MiniMap 空白（见 AGENTS.md 通用坑）。
- `ProcessTrackRecordsPanel.tsx`：追踪弹窗右侧常驻的处理记录面板（双态，图纸「会签栏」语汇：spine 竖轴 + handleType 语义色签章点——pass=success/auto_pass=info/reject=error/back=warning/to_claim·to_do=primary/其余 muted，全走主题 token）。未选中节点=流程处理时间线，选中节点=该节点会签栏。
- `ProcessFlowButtons.tsx`：自包含入口件（按钮组 + Dialog）。「流程预览」常驻；传 `track` 时追加「流程追踪」按钮（图例 + 高亮 + 记录面板）。两按钮共享一次 `getProcessDefinitionInfo(definitionId, version)` 缓存。

**流程追踪契约**：`track` = `ProcessInstance.processTrack`（`types/process.ts`）。信号色恒定不随预设（`flow.css` + `flow-utils.ts`）：**绿=已走过**（`doneNodeIds` 节点 `.flow-node-done` 绿环 / `passedEdgeIds` 连线绿色加粗+绿标签，走过的默认分支保持虚线变绿）、**蓝=当前**（`activeNodeIds` `.flow-node-active` glow；`currentNodeId` 叠加 `.flow-node-current` 脉冲）、**灰=未经过**。节点注入优先级 current > active > done；`__done`/`__current`/`__selected`/`__active` 为运行时字段（`__` 前缀保存时剥离）。

约定：实例视图接入走 `ProcessFlowButtons`；version 一律传实例自身的 `processDefinitionVersion`；前后台画布新增节点/边交互或样式优先落在共享层，避免两处分叉。

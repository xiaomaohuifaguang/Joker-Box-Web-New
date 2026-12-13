# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 流程实例管理
草稿暂存、流程发起、认领/通过/拒绝/驳回及待办轨迹查询接口

## 发起流程（同步执行并返回已创建实例）

**POST** `/processInstance/start`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessStartDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 否 | 草稿流程实例 ID（更新已有草稿时传入，新建草稿不传） |
| `processDefinitionId` | integer/int32 | 否 | 流程定义 ID（新建草稿时必填） |
| `title` | string | 否 | 流程标题 |
| `globalFormData` | object | 否 | 全局主表单填报数据（fieldId -> value） |
| `globalFormData.*` | unknown | 否 |  |
| `nodeCandidateUsersChoose` | object | 否 | 下一跳自选审批人映射（nodeId -> 所选用户 ID 列表） |
| `nodeCandidateUsersChoose.*` | integer/int32[] | 否 |  |
| `nodeCandidateUsersChoose.*[]` | integer/int32 | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "processDefinitionId": 0,
  "title": "",
  "globalFormData": {},
  "nodeCandidateUsersChoose": {}
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessInstanceVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessInstanceVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessInstanceVO | 否 | 响应数据 流程实例摘要信息 |
| `data.id` | integer/int32 | 否 | 流程实例业务 ID |
| `data.processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `data.processDefinitionVersion` | string | 否 | 流程定义版本 |
| `data.processDefinitionName` | string | 否 | 流程定义名称 |
| `data.title` | string | 否 | 流程标题 |
| `data.code` | string | 否 | 流程编号 |
| `data.processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.createBy` | string | 否 | 申请人用户 ID |
| `data.createByName` | string | 否 | 申请人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.taskId` | string | 否 | 当前待办/待认领任务 ID |
| `data.taskName` | string | 否 | 当前待办/待认领任务名称 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "processDefinitionId": 0,
    "processDefinitionVersion": "",
    "processDefinitionName": "",
    "title": "",
    "code": "",
    "processInstanceId": "",
    "processStatus": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "taskId": "",
    "taskName": ""
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 保存或更新流程草稿

**POST** `/processInstance/saveDraft`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessDraftSaveDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 否 | 草稿流程实例 ID（更新已有草稿时传入，新建草稿不传） |
| `processDefinitionId` | integer/int32 | 否 | 流程定义 ID（新建草稿时必填） |
| `title` | string | 否 | 流程标题 |
| `globalFormData` | object | 否 | 全局主表单填报数据（fieldId -> value） |
| `globalFormData.*` | unknown | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "processDefinitionId": 0,
  "title": "",
  "globalFormData": {}
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessInstanceVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessInstanceVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessInstanceVO | 否 | 响应数据 流程实例摘要信息 |
| `data.id` | integer/int32 | 否 | 流程实例业务 ID |
| `data.processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `data.processDefinitionVersion` | string | 否 | 流程定义版本 |
| `data.processDefinitionName` | string | 否 | 流程定义名称 |
| `data.title` | string | 否 | 流程标题 |
| `data.code` | string | 否 | 流程编号 |
| `data.processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.createBy` | string | 否 | 申请人用户 ID |
| `data.createByName` | string | 否 | 申请人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.taskId` | string | 否 | 当前待办/待认领任务 ID |
| `data.taskName` | string | 否 | 当前待办/待认领任务名称 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "processDefinitionId": 0,
    "processDefinitionVersion": "",
    "processDefinitionName": "",
    "title": "",
    "code": "",
    "processInstanceId": "",
    "processStatus": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "taskId": "",
    "taskName": ""
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 拒绝任务并终止流程

**POST** `/processInstance/reject`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskRejectDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "taskId": "a",
  "remark": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultVoid |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultVoid`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | unknown | 否 | 响应数据 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {},
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 多视角分页查询流程实例

**POST** `/processInstance/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessInstanceQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `type` | string | 否 | 查询视角：0-草稿 / 1-我发起的(进行中) / 2-审批待办 / 3-审批待认领 / 4-我已办的 / 5-我发起的(全部) / 6-申请中心待办 |
| `processCategory` | string | 否 | 流程分类编码 |
| `processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `processStatus` | string | 否 | 流程状态（0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起） |
| `startTime` | string | 否 | 创建时间起始（yyyy-MM-dd HH:mm:ss） |
| `endTime` | string | 否 | 创建时间结束（yyyy-MM-dd HH:mm:ss） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "type": "2",
  "processCategory": "",
  "processDefinitionId": 0,
  "processStatus": "",
  "startTime": "",
  "endTime": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultProcessInstanceVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultProcessInstanceVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultProcessInstanceVO | 否 | 响应数据 分页响应结果 |
| `data.records` | ProcessInstanceVO[] | 否 | 当前页数据列表 |
| `data.records[]` | ProcessInstanceVO | 否 | 流程实例摘要信息 |
| `data.records[].id` | integer/int32 | 否 | 流程实例业务 ID |
| `data.records[].processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `data.records[].processDefinitionVersion` | string | 否 | 流程定义版本 |
| `data.records[].processDefinitionName` | string | 否 | 流程定义名称 |
| `data.records[].title` | string | 否 | 流程标题 |
| `data.records[].code` | string | 否 | 流程编号 |
| `data.records[].processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.records[].processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.records[].createBy` | string | 否 | 申请人用户 ID |
| `data.records[].createByName` | string | 否 | 申请人昵称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 更新时间 |
| `data.records[].taskId` | string | 否 | 当前待办/待认领任务 ID |
| `data.records[].taskName` | string | 否 | 当前待办/待认领任务名称 |
| `data.total` | integer/int64 | 否 | 总记录数 |
| `data.size` | integer/int64 | 否 | 每页条数 |
| `data.current` | integer/int64 | 否 | 当前页码 |
| `data.pages` | integer/int64 | 否 | 总页数 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "records": [
      {
        "id": 0,
        "processDefinitionId": 0,
        "processDefinitionVersion": "",
        "processDefinitionName": "",
        "title": "",
        "code": "",
        "processInstanceId": "",
        "processStatus": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "taskId": "",
        "taskName": ""
      }
    ],
    "total": 0,
    "size": 0,
    "current": 0,
    "pages": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 审批通过任务

**POST** `/processInstance/pass`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskPassDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |
| `globalFormData` | object | 否 | 当前节点提交/修改的主表单数据（fieldId -> value） |
| `globalFormData.*` | unknown | 否 |  |
| `nodeCandidateUsersChoose` | object | 否 | 下一跳自选审批人映射（nodeId -> 所选用户 ID 列表） |
| `nodeCandidateUsersChoose.*` | integer/int32[] | 否 |  |
| `nodeCandidateUsersChoose.*[]` | integer/int32 | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "taskId": "a",
  "remark": "",
  "globalFormData": {},
  "nodeCandidateUsersChoose": {}
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultVoid |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultVoid`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | unknown | 否 | 响应数据 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {},
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 认领待办任务

**POST** `/processInstance/claim`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskClaimDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "taskId": "a",
  "remark": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultVoid |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultVoid`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | unknown | 否 | 响应数据 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {},
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 驳回/退回任务

**POST** `/processInstance/back`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskBackDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |
| `targetNodeId` | string | 否 | 目标回退节点 ID（仅节点配置为 choose 自选模式时必填） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "taskId": "a",
  "remark": "",
  "targetNodeId": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultVoid |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultVoid`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | unknown | 否 | 响应数据 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {},
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询流程实例或任务详情

**GET** `/processInstance/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 流程实例业务 ID |
| `taskId` | query | string | 否 | 当前办理任务 ID（可选） |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `taskId`

**类型:** `string`

##### 请求示例

```

```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessInstanceDetailVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessInstanceDetailVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessInstanceDetailVO | 否 | 响应数据 流程实例详情信息 |
| `data.id` | integer/int32 | 否 | 流程实例业务 ID |
| `data.processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `data.processDefinitionVersion` | string | 否 | 流程定义版本 |
| `data.processDefinitionName` | string | 否 | 流程定义名称 |
| `data.title` | string | 否 | 流程标题 |
| `data.code` | string | 否 | 流程编号 |
| `data.processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.createBy` | string | 否 | 申请人用户 ID |
| `data.createByName` | string | 否 | 申请人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.taskId` | string | 否 | 当前待办/待认领任务 ID |
| `data.taskName` | string | 否 | 当前待办/待认领任务名称 |
| `data.buttonActions` | string[] | 否 | 当前任务允许的操作按钮列表 |
| `data.buttonActions[]` | string | 否 |  |
| `data.backConfig` | BackConfigVO | 否 | 当前任务驳回配置 节点驳回配置 |
| `data.backConfig.allowBack` | boolean | 否 | 是否允许驳回 |
| `data.backConfig.backType` | string | 否 | 驳回方式：prev / specific / choose |
| `data.backConfig.backNodeId` | string | 否 | 固定驳回目标节点 ID |
| `data.backConfig.backAssigneePolicy` | string | 否 | 回退后分配策略：auto / last_handler / reassign |
| `data.backConfig.availableBackTargets` | BackTargetNodeVO[] | 否 | 可驳回的目标节点列表 |
| `data.backConfig.availableBackTargets[]` | BackTargetNodeVO | 否 | 可驳回目标节点 |
| `data.backConfig.availableBackTargets[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.backConfig.availableBackTargets[].nodeName` | string | 否 | 节点名称 |
| `data.taskForm` | TaskFormVO | 否 | 当前任务表单渲染数据 任务表单渲染数据 |
| `data.taskForm.nodeForm` | DynamicFormVO | 否 | 节点独立表单（预留扩展口，当前未启用节点独立表单时恒为 null） 动态表单视图对象 |
| `data.taskForm.nodeForm.id` | string | 否 | 表单 ID |
| `data.taskForm.nodeForm.name` | string | 否 | 表单名称 |
| `data.taskForm.nodeForm.description` | string | 否 | 表单描述 |
| `data.taskForm.nodeForm.version` | string | 否 | 版本号（DRAFT 或发布数字版本） |
| `data.taskForm.nodeForm.status` | string | 否 | 状态（0 草稿 / 1 已发布 / -1 已停用） |
| `data.taskForm.nodeForm.createBy` | string | 否 | 创建人 ID |
| `data.taskForm.nodeForm.createByName` | string | 否 | 创建人昵称 |
| `data.taskForm.nodeForm.createTime` | string | 否 | 创建时间 |
| `data.taskForm.nodeForm.updateTime` | string | 否 | 更新时间 |
| `data.taskForm.nodeForm.fields` | DynamicFormFieldVO[] | 否 | 未分组字段列表 |
| `data.taskForm.nodeForm.fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.taskForm.nodeForm.fields[].id` | string | 否 | 字段记录 ID |
| `data.taskForm.nodeForm.fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `data.taskForm.nodeForm.fields[].groupId` | string | 否 | 所属分组 ID |
| `data.taskForm.nodeForm.fields[].title` | string | 否 | 字段标题 |
| `data.taskForm.nodeForm.fields[].type` | string | 否 | 字段类型 |
| `data.taskForm.nodeForm.fields[].required` | string | 否 | 是否必填（1 必填 / 0 选填） |
| `data.taskForm.nodeForm.fields[].defaultValue` | unknown | 否 | 默认值 |
| `data.taskForm.nodeForm.fields[].placeholder` | string | 否 | 占位提示 |
| `data.taskForm.nodeForm.fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `data.taskForm.nodeForm.fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `data.taskForm.nodeForm.fields[].options[].label` | string (截断) | 否 | 选项显示文本 |
| `data.taskForm.nodeForm.fields[].options[].value` | string (截断) | 否 | 选项值 |
| `data.taskForm.nodeForm.fields[].options[].visible` | boolean (截断) | 否 | 是否可见（默认 true） |
| `data.taskForm.nodeForm.fields[].options[].children` | array (截断) | 否 | 子级选项（级联场景使用） |
| `data.taskForm.nodeForm.fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `data.taskForm.nodeForm.fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `data.taskForm.nodeForm.fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `data.taskForm.nodeForm.fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `data.taskForm.nodeForm.fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `data.taskForm.nodeForm.fields[].optionSource.params.*` | unknown (截断) | 否 |  |
| `data.taskForm.nodeForm.fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `data.taskForm.nodeForm.fields[].optionSource.mapping.listPath` | string (截断) | 否 | 候选项数组路径，响应根数组使用 $ |
| `data.taskForm.nodeForm.fields[].optionSource.mapping.labelPath` | string (截断) | 否 | 选项显示文本字段路径 |
| `data.taskForm.nodeForm.fields[].optionSource.mapping.valuePath` | string (截断) | 否 | 选项值字段路径 |
| `data.taskForm.nodeForm.fields[].optionSource.mapping.childrenPath` | string (截断) | 否 | 子选项字段路径（级联使用） |
| `data.taskForm.nodeForm.fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `data.taskForm.nodeForm.fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `data.taskForm.nodeForm.fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `data.taskForm.nodeForm.fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `data.taskForm.nodeForm.fields[].pattern` | string | 否 | 正则表达式 |
| `data.taskForm.nodeForm.fields[].patternTips` | string | 否 | 正则校验提示 |
| `data.taskForm.nodeForm.fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `data.taskForm.nodeForm.fields[].sort` | integer/int32 | 否 | 排序 |
| `data.taskForm.nodeForm.fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.taskForm.nodeForm.fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `data.taskForm.nodeForm.fields[].columns[].key` | string (截断) | 否 | 列标识 |
| `data.taskForm.nodeForm.fields[].columns[].title` | string (截断) | 否 | 列标题 |
| `data.taskForm.nodeForm.fields[].props` | unknown | 否 | 组件扩展配置 |
| `data.taskForm.nodeForm.fields[].visible` | boolean | 否 | 是否可见 |
| `data.taskForm.nodeForm.fields[].permission` | string | 否 | 运行时字段权限（供流程节点注入） |
| `data.taskForm.nodeForm.fields[].value` | unknown | 否 | 运行时实例回填值 |
| `data.taskForm.nodeForm.groups` | DynamicFormFieldGroupVO[] | 否 | 字段分组列表 |
| `data.taskForm.nodeForm.groups[]` | DynamicFormFieldGroupVO | 否 | 动态表单字段分组视图对象 |
| `data.taskForm.nodeForm.groups[].id` | string | 否 | 分组 ID |
| `data.taskForm.nodeForm.groups[].name` | string | 否 | 分组名称 |
| `data.taskForm.nodeForm.groups[].description` | string | 否 | 分组描述 |
| `data.taskForm.nodeForm.groups[].sort` | integer/int32 | 否 | 分组排序（越小越靠前） |
| `data.taskForm.nodeForm.groups[].collapsed` | string | 否 | 默认折叠（0 展开 / 1 折叠） |
| `data.taskForm.nodeForm.groups[].fields` | DynamicFormFieldVO[] | 否 | 分组内字段列表 |
| `data.taskForm.nodeForm.groups[].fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.taskForm.nodeForm.groups[].fields[].id` | string (截断) | 否 | 字段记录 ID |
| `data.taskForm.nodeForm.groups[].fields[].fieldId` | string (截断) | 否 | 前端设计字段标识 |
| `data.taskForm.nodeForm.groups[].fields[].groupId` | string (截断) | 否 | 所属分组 ID |
| `data.taskForm.nodeForm.groups[].fields[].title` | string (截断) | 否 | 字段标题 |
| `data.taskForm.nodeForm.groups[].fields[].type` | string (截断) | 否 | 字段类型 |
| `data.taskForm.nodeForm.groups[].fields[].required` | string (截断) | 否 | 是否必填（1 必填 / 0 选填） |
| `data.taskForm.nodeForm.groups[].fields[].defaultValue` | unknown (截断) | 否 | 默认值 |
| `data.taskForm.nodeForm.groups[].fields[].placeholder` | string (截断) | 否 | 占位提示 |
| `data.taskForm.nodeForm.groups[].fields[].options` | array (截断) | 否 | 静态候选项 |
| `data.taskForm.nodeForm.groups[].fields[].optionSource` | DynamicFormOptionSource (截断) | 否 | 远程选项数据源配置 |
| `data.taskForm.nodeForm.groups[].fields[].minLength` | integer/int32 (截断) | 否 | 最小长度 / 最少上传数 |
| `data.taskForm.nodeForm.groups[].fields[].maxLength` | integer/int32 (截断) | 否 | 最大长度 / 最多上传数 |
| `data.taskForm.nodeForm.groups[].fields[].min` | integer/int32 (截断) | 否 | 最小值 / 最少选项或行数 |
| `data.taskForm.nodeForm.groups[].fields[].max` | integer/int32 (截断) | 否 | 最大值 / 最多选项或行数 |
| `data.taskForm.nodeForm.groups[].fields[].pattern` | string (截断) | 否 | 正则表达式 |
| `data.taskForm.nodeForm.groups[].fields[].patternTips` | string (截断) | 否 | 正则校验提示 |
| `data.taskForm.nodeForm.groups[].fields[].span` | integer/int32 (截断) | 否 | 栅格宽度（1-24） |
| `data.taskForm.nodeForm.groups[].fields[].sort` | integer/int32 (截断) | 否 | 排序 |
| `data.taskForm.nodeForm.groups[].fields[].columns` | array (截断) | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.taskForm.nodeForm.groups[].fields[].props` | unknown (截断) | 否 | 组件扩展配置 |
| `data.taskForm.nodeForm.groups[].fields[].visible` | boolean (截断) | 否 | 是否可见 |
| `data.taskForm.nodeForm.groups[].fields[].permission` | string (截断) | 否 | 运行时字段权限（供流程节点注入） |
| `data.taskForm.nodeForm.groups[].fields[].value` | unknown (截断) | 否 | 运行时实例回填值 |
| `data.taskForm.nodeForm.linkageRules` | DynamicFormLinkageRuleVO[] | 否 | 字段联动规则列表 |
| `data.taskForm.nodeForm.linkageRules[]` | DynamicFormLinkageRuleVO | 否 | 动态表单字段联动规则视图对象 |
| `data.taskForm.nodeForm.linkageRules[].id` | string | 否 | 规则 ID |
| `data.taskForm.nodeForm.linkageRules[].name` | string | 否 | 规则名称 |
| `data.taskForm.nodeForm.linkageRules[].targetFieldId` | string | 否 | 目标字段 fieldId |
| `data.taskForm.nodeForm.linkageRules[].actionType` | string | 否 | 动作类型 |
| `data.taskForm.nodeForm.linkageRules[].actionValue` | unknown | 否 | 动作参数 |
| `data.taskForm.nodeForm.linkageRules[].enable` | boolean | 否 | 是否启用 |
| `data.taskForm.nodeForm.linkageRules[].sortOrder` | integer/int32 | 否 | 排序 |
| `data.taskForm.nodeForm.linkageRules[].conditionTree` | DynamicFormLinkageNodeVO[] | 否 | 条件树根节点列表 |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[]` | DynamicFormLinkageNodeVO | 否 | 动态表单联动条件节点视图对象 |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[].id` | string (截断) | 否 | 节点 ID |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[].ruleId` | string (截断) | 否 | 所属规则 ID |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[].parentId` | string (截断) | 否 | 父节点 ID |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[].nodeType` | string (截断) | 否 | 节点类型：AND / OR / CONDITION |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[].triggerFieldId` | string (截断) | 否 | 触发字段 fieldId（仅 CONDITION 有效） |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[].triggerCondition` | string (截断) | 否 | 条件运算符（EQ/NE/GT/LT/GE/LE/IN/NOT_IN/EMPTY/NOT_EMPTY/REGEX） |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[].triggerValue` | unknown (截断) | 否 | 触发值（仅 CONDITION 有效） |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[].sortOrder` | integer/int32 (截断) | 否 | 排序 |
| `data.taskForm.nodeForm.linkageRules[].conditionTree[].children` | array (截断) | 否 | 子节点列表（AND / OR 逻辑节点） |
| `data.taskForm.nodeForm.formInstanceId` | string | 否 | 关联表单实例 ID（实例详情回填时有值） |
| `data.taskForm.globalForm` | DynamicFormVO | 否 | 全局主表单（含字段定义、节点字段权限、当前填报值、分组与联动规则；当前场景下表单统一落位在此字段） 动态表单视图对象 |
| `data.taskForm.globalForm.id` | string | 否 | 表单 ID |
| `data.taskForm.globalForm.name` | string | 否 | 表单名称 |
| `data.taskForm.globalForm.description` | string | 否 | 表单描述 |
| `data.taskForm.globalForm.version` | string | 否 | 版本号（DRAFT 或发布数字版本） |
| `data.taskForm.globalForm.status` | string | 否 | 状态（0 草稿 / 1 已发布 / -1 已停用） |
| `data.taskForm.globalForm.createBy` | string | 否 | 创建人 ID |
| `data.taskForm.globalForm.createByName` | string | 否 | 创建人昵称 |
| `data.taskForm.globalForm.createTime` | string | 否 | 创建时间 |
| `data.taskForm.globalForm.updateTime` | string | 否 | 更新时间 |
| `data.taskForm.globalForm.fields` | DynamicFormFieldVO[] | 否 | 未分组字段列表 |
| `data.taskForm.globalForm.fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.taskForm.globalForm.fields[].id` | string | 否 | 字段记录 ID |
| `data.taskForm.globalForm.fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `data.taskForm.globalForm.fields[].groupId` | string | 否 | 所属分组 ID |
| `data.taskForm.globalForm.fields[].title` | string | 否 | 字段标题 |
| `data.taskForm.globalForm.fields[].type` | string | 否 | 字段类型 |
| `data.taskForm.globalForm.fields[].required` | string | 否 | 是否必填（1 必填 / 0 选填） |
| `data.taskForm.globalForm.fields[].defaultValue` | unknown | 否 | 默认值 |
| `data.taskForm.globalForm.fields[].placeholder` | string | 否 | 占位提示 |
| `data.taskForm.globalForm.fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `data.taskForm.globalForm.fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `data.taskForm.globalForm.fields[].options[].label` | string (截断) | 否 | 选项显示文本 |
| `data.taskForm.globalForm.fields[].options[].value` | string (截断) | 否 | 选项值 |
| `data.taskForm.globalForm.fields[].options[].visible` | boolean (截断) | 否 | 是否可见（默认 true） |
| `data.taskForm.globalForm.fields[].options[].children` | array (截断) | 否 | 子级选项（级联场景使用） |
| `data.taskForm.globalForm.fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `data.taskForm.globalForm.fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `data.taskForm.globalForm.fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `data.taskForm.globalForm.fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `data.taskForm.globalForm.fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `data.taskForm.globalForm.fields[].optionSource.params.*` | unknown (截断) | 否 |  |
| `data.taskForm.globalForm.fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `data.taskForm.globalForm.fields[].optionSource.mapping.listPath` | string (截断) | 否 | 候选项数组路径，响应根数组使用 $ |
| `data.taskForm.globalForm.fields[].optionSource.mapping.labelPath` | string (截断) | 否 | 选项显示文本字段路径 |
| `data.taskForm.globalForm.fields[].optionSource.mapping.valuePath` | string (截断) | 否 | 选项值字段路径 |
| `data.taskForm.globalForm.fields[].optionSource.mapping.childrenPath` | string (截断) | 否 | 子选项字段路径（级联使用） |
| `data.taskForm.globalForm.fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `data.taskForm.globalForm.fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `data.taskForm.globalForm.fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `data.taskForm.globalForm.fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `data.taskForm.globalForm.fields[].pattern` | string | 否 | 正则表达式 |
| `data.taskForm.globalForm.fields[].patternTips` | string | 否 | 正则校验提示 |
| `data.taskForm.globalForm.fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `data.taskForm.globalForm.fields[].sort` | integer/int32 | 否 | 排序 |
| `data.taskForm.globalForm.fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.taskForm.globalForm.fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `data.taskForm.globalForm.fields[].columns[].key` | string (截断) | 否 | 列标识 |
| `data.taskForm.globalForm.fields[].columns[].title` | string (截断) | 否 | 列标题 |
| `data.taskForm.globalForm.fields[].props` | unknown | 否 | 组件扩展配置 |
| `data.taskForm.globalForm.fields[].visible` | boolean | 否 | 是否可见 |
| `data.taskForm.globalForm.fields[].permission` | string | 否 | 运行时字段权限（供流程节点注入） |
| `data.taskForm.globalForm.fields[].value` | unknown | 否 | 运行时实例回填值 |
| `data.taskForm.globalForm.groups` | DynamicFormFieldGroupVO[] | 否 | 字段分组列表 |
| `data.taskForm.globalForm.groups[]` | DynamicFormFieldGroupVO | 否 | 动态表单字段分组视图对象 |
| `data.taskForm.globalForm.groups[].id` | string | 否 | 分组 ID |
| `data.taskForm.globalForm.groups[].name` | string | 否 | 分组名称 |
| `data.taskForm.globalForm.groups[].description` | string | 否 | 分组描述 |
| `data.taskForm.globalForm.groups[].sort` | integer/int32 | 否 | 分组排序（越小越靠前） |
| `data.taskForm.globalForm.groups[].collapsed` | string | 否 | 默认折叠（0 展开 / 1 折叠） |
| `data.taskForm.globalForm.groups[].fields` | DynamicFormFieldVO[] | 否 | 分组内字段列表 |
| `data.taskForm.globalForm.groups[].fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.taskForm.globalForm.groups[].fields[].id` | string (截断) | 否 | 字段记录 ID |
| `data.taskForm.globalForm.groups[].fields[].fieldId` | string (截断) | 否 | 前端设计字段标识 |
| `data.taskForm.globalForm.groups[].fields[].groupId` | string (截断) | 否 | 所属分组 ID |
| `data.taskForm.globalForm.groups[].fields[].title` | string (截断) | 否 | 字段标题 |
| `data.taskForm.globalForm.groups[].fields[].type` | string (截断) | 否 | 字段类型 |
| `data.taskForm.globalForm.groups[].fields[].required` | string (截断) | 否 | 是否必填（1 必填 / 0 选填） |
| `data.taskForm.globalForm.groups[].fields[].defaultValue` | unknown (截断) | 否 | 默认值 |
| `data.taskForm.globalForm.groups[].fields[].placeholder` | string (截断) | 否 | 占位提示 |
| `data.taskForm.globalForm.groups[].fields[].options` | array (截断) | 否 | 静态候选项 |
| `data.taskForm.globalForm.groups[].fields[].optionSource` | DynamicFormOptionSource (截断) | 否 | 远程选项数据源配置 |
| `data.taskForm.globalForm.groups[].fields[].minLength` | integer/int32 (截断) | 否 | 最小长度 / 最少上传数 |
| `data.taskForm.globalForm.groups[].fields[].maxLength` | integer/int32 (截断) | 否 | 最大长度 / 最多上传数 |
| `data.taskForm.globalForm.groups[].fields[].min` | integer/int32 (截断) | 否 | 最小值 / 最少选项或行数 |
| `data.taskForm.globalForm.groups[].fields[].max` | integer/int32 (截断) | 否 | 最大值 / 最多选项或行数 |
| `data.taskForm.globalForm.groups[].fields[].pattern` | string (截断) | 否 | 正则表达式 |
| `data.taskForm.globalForm.groups[].fields[].patternTips` | string (截断) | 否 | 正则校验提示 |
| `data.taskForm.globalForm.groups[].fields[].span` | integer/int32 (截断) | 否 | 栅格宽度（1-24） |
| `data.taskForm.globalForm.groups[].fields[].sort` | integer/int32 (截断) | 否 | 排序 |
| `data.taskForm.globalForm.groups[].fields[].columns` | array (截断) | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.taskForm.globalForm.groups[].fields[].props` | unknown (截断) | 否 | 组件扩展配置 |
| `data.taskForm.globalForm.groups[].fields[].visible` | boolean (截断) | 否 | 是否可见 |
| `data.taskForm.globalForm.groups[].fields[].permission` | string (截断) | 否 | 运行时字段权限（供流程节点注入） |
| `data.taskForm.globalForm.groups[].fields[].value` | unknown (截断) | 否 | 运行时实例回填值 |
| `data.taskForm.globalForm.linkageRules` | DynamicFormLinkageRuleVO[] | 否 | 字段联动规则列表 |
| `data.taskForm.globalForm.linkageRules[]` | DynamicFormLinkageRuleVO | 否 | 动态表单字段联动规则视图对象 |
| `data.taskForm.globalForm.linkageRules[].id` | string | 否 | 规则 ID |
| `data.taskForm.globalForm.linkageRules[].name` | string | 否 | 规则名称 |
| `data.taskForm.globalForm.linkageRules[].targetFieldId` | string | 否 | 目标字段 fieldId |
| `data.taskForm.globalForm.linkageRules[].actionType` | string | 否 | 动作类型 |
| `data.taskForm.globalForm.linkageRules[].actionValue` | unknown | 否 | 动作参数 |
| `data.taskForm.globalForm.linkageRules[].enable` | boolean | 否 | 是否启用 |
| `data.taskForm.globalForm.linkageRules[].sortOrder` | integer/int32 | 否 | 排序 |
| `data.taskForm.globalForm.linkageRules[].conditionTree` | DynamicFormLinkageNodeVO[] | 否 | 条件树根节点列表 |
| `data.taskForm.globalForm.linkageRules[].conditionTree[]` | DynamicFormLinkageNodeVO | 否 | 动态表单联动条件节点视图对象 |
| `data.taskForm.globalForm.linkageRules[].conditionTree[].id` | string (截断) | 否 | 节点 ID |
| `data.taskForm.globalForm.linkageRules[].conditionTree[].ruleId` | string (截断) | 否 | 所属规则 ID |
| `data.taskForm.globalForm.linkageRules[].conditionTree[].parentId` | string (截断) | 否 | 父节点 ID |
| `data.taskForm.globalForm.linkageRules[].conditionTree[].nodeType` | string (截断) | 否 | 节点类型：AND / OR / CONDITION |
| `data.taskForm.globalForm.linkageRules[].conditionTree[].triggerFieldId` | string (截断) | 否 | 触发字段 fieldId（仅 CONDITION 有效） |
| `data.taskForm.globalForm.linkageRules[].conditionTree[].triggerCondition` | string (截断) | 否 | 条件运算符（EQ/NE/GT/LT/GE/LE/IN/NOT_IN/EMPTY/NOT_EMPTY/REGEX） |
| `data.taskForm.globalForm.linkageRules[].conditionTree[].triggerValue` | unknown (截断) | 否 | 触发值（仅 CONDITION 有效） |
| `data.taskForm.globalForm.linkageRules[].conditionTree[].sortOrder` | integer/int32 (截断) | 否 | 排序 |
| `data.taskForm.globalForm.linkageRules[].conditionTree[].children` | array (截断) | 否 | 子节点列表（AND / OR 逻辑节点） |
| `data.taskForm.globalForm.formInstanceId` | string | 否 | 关联表单实例 ID（实例详情回填时有值） |
| `data.nextUserTaskInfos` | NextUserTaskInfoVO[] | 否 | 下一跳用户任务候选信息 |
| `data.nextUserTaskInfos[]` | NextUserTaskInfoVO | 否 | 下一个用户任务节点信息 |
| `data.nextUserTaskInfos[].type` | integer/int32 | 否 | 审批类型编码（0~9） |
| `data.nextUserTaskInfos[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.nextUserTaskInfos[].nodeName` | string | 否 | 节点名称 |
| `data.nextUserTaskInfos[].candidateUsers` | UserSelectorVO[] | 否 | 可选候选人列表（仅 CHOOSE / CHOOSE_COUNTERSIGN / CHOOSE_OR_SIGN 类型有值） |
| `data.nextUserTaskInfos[].candidateUsers[]` | UserSelectorVO | 否 | 人员选择器视图对象 |
| `data.nextUserTaskInfos[].candidateUsers[].id` | integer/int32 | 否 | 用户 ID |
| `data.nextUserTaskInfos[].candidateUsers[].username` | string | 否 | 用户名 |
| `data.nextUserTaskInfos[].candidateUsers[].nickname` | string | 否 | 用户昵称 |
| `data.processTrack` | ProcessTrackVO | 否 | 流程运行轨迹与审批记录 流程运行轨迹 |
| `data.processTrack.doneNodeIds` | string[] | 否 | 已走过的节点 ID 列表（去重有序） |
| `data.processTrack.doneNodeIds[]` | string | 否 |  |
| `data.processTrack.passedEdgeIds` | string[] | 否 | 已走过的连线 ID 列表（BPMN sequenceFlow id，去重有序） |
| `data.processTrack.passedEdgeIds[]` | string | 否 |  |
| `data.processTrack.activeNodeIds` | string[] | 否 | 当前活动节点 ID 列表（去重有序） |
| `data.processTrack.activeNodeIds[]` | string | 否 |  |
| `data.processTrack.currentNodeId` | string | 否 | 当前任务所在节点 ID |
| `data.processTrack.processHandleInfoList` | ProcessHandleInfoVO[] | 否 | 流程处理记录时间线 |
| `data.processTrack.processHandleInfoList[]` | ProcessHandleInfoVO | 否 | 流程处理记录 |
| `data.processTrack.processHandleInfoList[].id` | integer/int32 | 否 | 记录 ID |
| `data.processTrack.processHandleInfoList[].processInstanceId` | integer/int32 | 否 | 流程实例业务 ID |
| `data.processTrack.processHandleInfoList[].taskId` | string | 否 | Flowable 任务 ID |
| `data.processTrack.processHandleInfoList[].taskName` | string | 否 | 任务名称 |
| `data.processTrack.processHandleInfoList[].handleUser` | string | 否 | 处理人用户 ID |
| `data.processTrack.processHandleInfoList[].handleUserName` | string | 否 | 处理人昵称 |
| `data.processTrack.processHandleInfoList[].handleType` | string | 否 | 处理类型（apply / pass / auto_pass / reject / back / claim 等） |
| `data.processTrack.processHandleInfoList[].remark` | string | 否 | 审批意见/备注 |
| `data.processTrack.processHandleInfoList[].handleTime` | string | 否 | 处理时间（精确到毫秒） |
| `data.processTrack.processHandleInfoList[].round` | integer/int32 | 否 | 节点审批轮次 |
| `data.processTrack.processHandleInfoList[].taskDefinitionKey` | string | 否 | BPMN 节点 ID |
| `data.processTrack.processHandleInfoList[].extra` | string | 否 | 扩展 JSON 信息 |
| `data.processTrack.nodeRoundRecordInfoList` | object | 否 | 按节点与轮次分组的处理记录 |
| `data.processTrack.nodeRoundRecordInfoList.*` | RoundRecordVO[] | 否 |  |
| `data.processTrack.nodeRoundRecordInfoList.*[]` | RoundRecordVO | 否 | 节点轮次处理记录 |
| `data.processTrack.nodeRoundRecordInfoList.*[].round` | integer/int32 | 否 | 审批轮次 |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos` | ProcessHandleInfoVO[] | 否 | 该轮次下的处理记录列表 |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[]` | ProcessHandleInfoVO | 否 | 流程处理记录 |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].id` | integer/int32 (截断) | 否 | 记录 ID |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].processInstanceId` | integer/int32 (截断) | 否 | 流程实例业务 ID |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].taskId` | string (截断) | 否 | Flowable 任务 ID |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].taskName` | string (截断) | 否 | 任务名称 |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].handleUser` | string (截断) | 否 | 处理人用户 ID |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].handleUserName` | string (截断) | 否 | 处理人昵称 |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].handleType` | string (截断) | 否 | 处理类型（apply / pass / auto_pass / reject / back / claim 等） |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].remark` | string (截断) | 否 | 审批意见/备注 |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].handleTime` | string (截断) | 否 | 处理时间（精确到毫秒） |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].round` | integer/int32 (截断) | 否 | 节点审批轮次 |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].taskDefinitionKey` | string (截断) | 否 | BPMN 节点 ID |
| `data.processTrack.nodeRoundRecordInfoList.*[].handleInfos[].extra` | string (截断) | 否 | 扩展 JSON 信息 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "processDefinitionId": 0,
    "processDefinitionVersion": "",
    "processDefinitionName": "",
    "title": "",
    "code": "",
    "processInstanceId": "",
    "processStatus": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "taskId": "",
    "taskName": "",
    "buttonActions": [
      ""
    ],
    "backConfig": {
      "allowBack": true,
      "backType": "",
      "backNodeId": "",
      "backAssigneePolicy": "",
      "availableBackTargets": [
        {
          "nodeId": "",
          "nodeName": ""
        }
      ]
    },
    "taskForm": {
      "nodeForm": {
        "id": "",
        "name": "",
        "description": "",
        "version": "",
        "status": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "fields": [
          {
            "id": "",
            "fieldId": "",
            "groupId": "",
            "title": "",
            "type": "INPUT",
            "required": "",
            "defaultValue": {},
            "placeholder": "",
            "options": [
              {
                "label": "",
                "value": "",
                "visible": true,
                "children": []
              }
            ],
            "optionSource": {
              "type": "",
              "url": "",
              "method": "",
              "params": {},
              "mapping": {
                "listPath": "",
                "labelPath": "",
                "valuePath": "",
                "childrenPath": ""
              }
            },
            "minLength": 0,
            "maxLength": 0,
            "min": 0,
            "max": 0,
            "pattern": "",
            "patternTips": "",
            "span": 0,
            "sort": 0,
            "columns": [
              {
                "key": "",
                "title": ""
              }
            ],
            "props": {},
            "visible": true,
            "permission": "",
            "value": {}
          }
        ],
        "groups": [
          {
            "id": "",
            "name": "",
            "description": "",
            "sort": 0,
            "collapsed": "",
            "fields": [
              {
                "id": "",
                "fieldId": "",
                "groupId": "",
                "title": "",
                "type": "INPUT",
                "required": "",
                "defaultValue": {},
                "placeholder": "",
                "options": [
                  {
                    "label": "",
                    "value": "",
                    "visible": true,
                    "children": []
                  }
                ],
                "optionSource": {
                  "type": "",
                  "url": "",
                  "method": "",
                  "params": {},
                  "mapping": {
                    "listPath": "",
                    "labelPath": "",
                    "valuePath": "",
                    "childrenPath": ""
                  }
                },
                "minLength": 0,
                "maxLength": 0,
                "min": 0,
                "max": 0,
                "pattern": "",
                "patternTips": "",
                "span": 0,
                "sort": 0,
                "columns": [
                  {
                    "key": "",
                    "title": ""
                  }
                ],
                "props": {},
                "visible": true,
                "permission": "",
                "value": {}
              }
            ]
          }
        ],
        "linkageRules": [
          {
            "id": "",
            "name": "",
            "targetFieldId": "",
            "actionType": "SHOW",
            "actionValue": {},
            "enable": true,
            "sortOrder": 0,
            "conditionTree": [
              {
                "id": "",
                "ruleId": "",
                "parentId": "",
                "nodeType": "",
                "triggerFieldId": "",
                "triggerCondition": "",
                "triggerValue": {},
                "sortOrder": 0,
                "children": []
              }
            ]
          }
        ],
        "formInstanceId": ""
      },
      "globalForm": {
        "id": "",
        "name": "",
        "description": "",
        "version": "",
        "status": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "fields": [
          {
            "id": "",
            "fieldId": "",
            "groupId": "",
            "title": "",
            "type": "INPUT",
            "required": "",
            "defaultValue": {},
            "placeholder": "",
            "options": [
              {
                "label": "",
                "value": "",
                "visible": true,
                "children": []
              }
            ],
            "optionSource": {
              "type": "",
              "url": "",
              "method": "",
              "params": {},
              "mapping": {
                "listPath": "",
                "labelPath": "",
                "valuePath": "",
                "childrenPath": ""
              }
            },
            "minLength": 0,
            "maxLength": 0,
            "min": 0,
            "max": 0,
            "pattern": "",
            "patternTips": "",
            "span": 0,
            "sort": 0,
            "columns": [
              {
                "key": "",
                "title": ""
              }
            ],
            "props": {},
            "visible": true,
            "permission": "",
            "value": {}
          }
        ],
        "groups": [
          {
            "id": "",
            "name": "",
            "description": "",
            "sort": 0,
            "collapsed": "",
            "fields": [
              {
                "id": "",
                "fieldId": "",
                "groupId": "",
                "title": "",
                "type": "INPUT",
                "required": "",
                "defaultValue": {},
                "placeholder": "",
                "options": [
                  {
                    "label": "",
                    "value": "",
                    "visible": true,
                    "children": []
                  }
                ],
                "optionSource": {
                  "type": "",
                  "url": "",
                  "method": "",
                  "params": {},
                  "mapping": {
                    "listPath": "",
                    "labelPath": "",
                    "valuePath": "",
                    "childrenPath": ""
                  }
                },
                "minLength": 0,
                "maxLength": 0,
                "min": 0,
                "max": 0,
                "pattern": "",
                "patternTips": "",
                "span": 0,
                "sort": 0,
                "columns": [
                  {
                    "key": "",
                    "title": ""
                  }
                ],
                "props": {},
                "visible": true,
                "permission": "",
                "value": {}
              }
            ]
          }
        ],
        "linkageRules": [
          {
            "id": "",
            "name": "",
            "targetFieldId": "",
            "actionType": "SHOW",
            "actionValue": {},
            "enable": true,
            "sortOrder": 0,
            "conditionTree": [
              {
                "id": "",
                "ruleId": "",
                "parentId": "",
                "nodeType": "",
                "triggerFieldId": "",
                "triggerCondition": "",
                "triggerValue": {},
                "sortOrder": 0,
                "children": []
              }
            ]
          }
        ],
        "formInstanceId": ""
      }
    },
    "nextUserTaskInfos": [
      {
        "type": 0,
        "nodeId": "",
        "nodeName": "",
        "candidateUsers": [
          {
            "id": 0,
            "username": "",
            "nickname": ""
          }
        ]
      }
    ],
    "processTrack": {
      "doneNodeIds": [
        ""
      ],
      "passedEdgeIds": [
        ""
      ],
      "activeNodeIds": [
        ""
      ],
      "currentNodeId": "",
      "processHandleInfoList": [
        {
          "id": 0,
          "processInstanceId": 0,
          "taskId": "",
          "taskName": "",
          "handleUser": "",
          "handleUserName": "",
          "handleType": "",
          "remark": "",
          "handleTime": "2025-01-01 12:00:00",
          "round": 0,
          "taskDefinitionKey": "",
          "extra": ""
        }
      ],
      "nodeRoundRecordInfoList": {}
    }
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询任务驳回配置

**GET** `/processInstance/backConfig`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `taskId` | query | string | 是 | Flowable 任务 ID |

#### 请求参数 `taskId`

**类型:** `string`

##### 请求示例

```

```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultBackConfigVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultBackConfigVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | BackConfigVO | 否 | 响应数据 节点驳回配置 |
| `data.allowBack` | boolean | 否 | 是否允许驳回 |
| `data.backType` | string | 否 | 驳回方式：prev / specific / choose |
| `data.backNodeId` | string | 否 | 固定驳回目标节点 ID |
| `data.backAssigneePolicy` | string | 否 | 回退后分配策略：auto / last_handler / reassign |
| `data.availableBackTargets` | BackTargetNodeVO[] | 否 | 可驳回的目标节点列表 |
| `data.availableBackTargets[]` | BackTargetNodeVO | 否 | 可驳回目标节点 |
| `data.availableBackTargets[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.availableBackTargets[].nodeName` | string | 否 | 节点名称 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "allowBack": true,
    "backType": "",
    "backNodeId": "",
    "backAssigneePolicy": "",
    "availableBackTargets": [
      {
        "nodeId": "",
        "nodeName": ""
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询任务可驳回的历史目标节点列表

**GET** `/processInstance/availableBackTargets`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `taskId` | query | string | 是 | Flowable 任务 ID |

#### 请求参数 `taskId`

**类型:** `string`

##### 请求示例

```

```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListBackTargetNodeVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListBackTargetNodeVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | BackTargetNodeVO[] | 否 | 响应数据 |
| `data[]` | BackTargetNodeVO | 否 | 可驳回目标节点 |
| `data[].nodeId` | string | 否 | BPMN 节点 ID |
| `data[].nodeName` | string | 否 | 节点名称 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "nodeId": "",
      "nodeName": ""
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# 流程定义管理
流程设计、版本发布、停用回滚与发起配置接口

## 停用已发布流程定义

**POST** `/processDefinition/stop`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 流程定义 ID |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultVoid |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultVoid`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | unknown | 否 | 响应数据 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {},
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 保存流程定义草稿

**POST** `/processDefinition/save`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessDefinitionUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 流程定义 ID |
| `processName` | string | 是 | 流程定义名称 |
| `processCategory` | string | 是 | 流程分类编码（default / oa） |
| `processDescription` | string | 否 | 流程描述 |
| `rawData` | RawData | 是 | 流程设计器画布数据 |
| `rawData.nodes` | DesignerNode[] | 否 | 节点列表 |
| `rawData.nodes[]` | DesignerNode | 否 | 流程画布节点 |
| `rawData.nodes[].id` | string | 否 | 节点 ID |
| `rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / exclusiveGateway / parallelGateway / inclusiveGateway） |
| `rawData.nodes[].position` | DesignerPosition | 否 | 节点坐标 |
| `rawData.nodes[].position.x` | number/double | 否 | X 坐标 |
| `rawData.nodes[].position.y` | number/double | 否 | Y 坐标 |
| `rawData.nodes[].data` | object | 否 | 节点业务配置数据 |
| `rawData.nodes[].data.*` | unknown | 否 |  |
| `rawData.edges` | DesignerEdge[] | 否 | 连线列表 |
| `rawData.edges[]` | DesignerEdge | 否 | 流程画布连线 |
| `rawData.edges[].id` | string | 否 | 连线 ID |
| `rawData.edges[].source` | string | 否 | 源节点 ID |
| `rawData.edges[].target` | string | 否 | 目标节点 ID |
| `rawData.edges[].sourceHandle` | string | 否 | 源节点连接锚点 ID（如网关多分支出口锚点） |
| `rawData.edges[].targetHandle` | string | 否 | 目标节点连接锚点 ID |
| `rawData.edges[].label` | string | 否 | 连线展示标签 |
| `rawData.edges[].data` | object | 否 | 连线业务数据（条件表达式、规则树、默认分支等） |
| `rawData.edges[].data.*` | unknown | 否 |  |
| `globalFormBinding` | ProcessDefinitionFormBindingDTO | 否 | 全局主表单绑定（可选） 流程定义全局表单绑定入参 |
| `globalFormBinding.formId` | string | 否 | 动态表单 ID |
| `globalFormBinding.formVersion` | string | 否 | 绑定的动态表单版本号（必须为已发布版本，不可为 DRAFT） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "processCategory": "a",
  "processName": "a",
  "rawData": {
    "nodes": [
      {
        "id": "",
        "type": "",
        "position": {
          "x": 0,
          "y": 0
        },
        "data": {}
      }
    ],
    "edges": [
      {
        "id": "",
        "source": "",
        "target": "",
        "sourceHandle": "",
        "targetHandle": "",
        "label": "",
        "data": {}
      }
    ]
  },
  "processDescription": "",
  "globalFormBinding": {
    "formId": "",
    "formVersion": ""
  }
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessDefinitionDetailVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessDefinitionDetailVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessDefinitionDetailVO | 否 | 响应数据 流程定义详情信息 |
| `data.id` | integer/int32 | 否 | 流程定义 ID |
| `data.processKey` | string | 否 | Flowable 流程定义 Key |
| `data.processCategory` | string | 否 | 流程分类编码 |
| `data.processName` | string | 否 | 流程定义名称 |
| `data.processDescription` | string | 否 | 流程描述 |
| `data.version` | string | 否 | 当前版本（DRAFT / 1 / 2 ...） |
| `data.status` | string | 否 | 状态：0-草稿 / 1-已发布 / -1-已停用 |
| `data.createBy` | string | 否 | 创建人用户 ID |
| `data.createByName` | string | 否 | 创建人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.deletable` | boolean | 否 | 是否可删除（仅从未发布过的草稿可删除） |
| `data.xmlStr` | string | 否 | BPMN XML 内容 |
| `data.rawData` | RawData | 否 | 流程画布数据 流程设计器画布数据 |
| `data.rawData.nodes` | DesignerNode[] | 否 | 节点列表 |
| `data.rawData.nodes[]` | DesignerNode | 否 | 流程画布节点 |
| `data.rawData.nodes[].id` | string | 否 | 节点 ID |
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / exclusiveGateway / parallelGateway / inclusiveGateway） |
| `data.rawData.nodes[].position` | DesignerPosition | 否 | 节点坐标 |
| `data.rawData.nodes[].position.x` | number/double | 否 | X 坐标 |
| `data.rawData.nodes[].position.y` | number/double | 否 | Y 坐标 |
| `data.rawData.nodes[].data` | object | 否 | 节点业务配置数据 |
| `data.rawData.nodes[].data.*` | unknown | 否 |  |
| `data.rawData.edges` | DesignerEdge[] | 否 | 连线列表 |
| `data.rawData.edges[]` | DesignerEdge | 否 | 流程画布连线 |
| `data.rawData.edges[].id` | string | 否 | 连线 ID |
| `data.rawData.edges[].source` | string | 否 | 源节点 ID |
| `data.rawData.edges[].target` | string | 否 | 目标节点 ID |
| `data.rawData.edges[].sourceHandle` | string | 否 | 源节点连接锚点 ID（如网关多分支出口锚点） |
| `data.rawData.edges[].targetHandle` | string | 否 | 目标节点连接锚点 ID |
| `data.rawData.edges[].label` | string | 否 | 连线展示标签 |
| `data.rawData.edges[].data` | object | 否 | 连线业务数据（条件表达式、规则树、默认分支等） |
| `data.rawData.edges[].data.*` | unknown | 否 |  |
| `data.globalFormBinding` | ProcessDefinitionFormVO | 否 | 全局表单绑定 流程定义表单绑定 |
| `data.globalFormBinding.id` | string | 否 | 绑定记录 ID |
| `data.globalFormBinding.formId` | string | 否 | 表单 ID |
| `data.globalFormBinding.formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.globalFormBinding.bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.globalFormBinding.nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.globalFormBinding.inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFormBindings` | ProcessDefinitionFormVO[] | 否 | 节点表单绑定列表 |
| `data.nodeFormBindings[]` | ProcessDefinitionFormVO | 否 | 流程定义表单绑定 |
| `data.nodeFormBindings[].id` | string | 否 | 绑定记录 ID |
| `data.nodeFormBindings[].formId` | string | 否 | 表单 ID |
| `data.nodeFormBindings[].formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.nodeFormBindings[].bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.nodeFormBindings[].nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.nodeFormBindings[].inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFieldPermissions` | ProcessNodeFieldPermissionVO[] | 否 | 节点字段权限列表 |
| `data.nodeFieldPermissions[]` | ProcessNodeFieldPermissionVO | 否 | 流程节点字段权限 |
| `data.nodeFieldPermissions[].id` | string | 否 | 权限记录 ID |
| `data.nodeFieldPermissions[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.nodeFieldPermissions[].fieldKey` | string | 否 | 字段标识（对应表单字段 key） |
| `data.nodeFieldPermissions[].permission` | string | 否 | 权限：VISIBLE / READONLY / HIDDEN / REQUIRED |
| `data.gatewayConditions` | ProcessGatewayConditionVO[] | 否 | 网关条件配置列表 |
| `data.gatewayConditions[]` | ProcessGatewayConditionVO | 否 | 流程网关条件配置 |
| `data.gatewayConditions[].id` | string | 否 | 条件配置 ID |
| `data.gatewayConditions[].sequenceFlowId` | string | 否 | BPMN sequenceFlow ID |
| `data.gatewayConditions[].sourceNodeId` | string | 否 | 源网关节点 ID |
| `data.gatewayConditions[].targetNodeId` | string | 否 | 目标节点 ID |
| `data.gatewayConditions[].conditionType` | string | 否 | 条件类型：NATIVE / CUSTOM |
| `data.gatewayConditions[].isDefault` | boolean | 否 | 是否为默认走向 |
| `data.gatewayConditions[].nativeExpression` | string | 否 | NATIVE 模式下的 JUEL 表达式 |
| `data.gatewayConditions[].ruleTree` | ProcessGatewayConditionNodeVO[] | 否 | CUSTOM 模式下的规则树 |
| `data.gatewayConditions[].ruleTree[]` | ProcessGatewayConditionNodeVO | 否 | 网关条件规则树节点 |
| `data.gatewayConditions[].ruleTree[].id` | string | 否 | 节点 ID |
| `data.gatewayConditions[].ruleTree[].parentId` | string | 否 | 父节点 ID（根节点为 null） |
| `data.gatewayConditions[].ruleTree[].nodeType` | string | 否 | 节点类型：AND / OR / CONDITION |
| `data.gatewayConditions[].ruleTree[].category` | string | 否 | 取值来源分类：FORM_FIELD / PROCESS_VARIABLE |
| `data.gatewayConditions[].ruleTree[].fieldKey` | string | 否 | 字段标识（表单 fieldId 或流程变量名） |
| `data.gatewayConditions[].ruleTree[].operator` | string | 否 | 运算符：EQ / NE / GT / LT / GE / LE / IN / NOT_IN / EMPTY / NOT_EMPTY / REGEX |
| `data.gatewayConditions[].ruleTree[].value` | unknown | 否 | 比较目标值 |
| `data.gatewayConditions[].ruleTree[].sort` | integer/int32 | 否 | 同级排序 |
| `data.gatewayConditions[].ruleTree[].children` | ProcessGatewayConditionNodeVO[] | 否 | 子节点列表 |
| `data.gatewayConditions[].ruleTree[].children[]` | ProcessGatewayConditionNodeVO (循环引用) | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "processKey": "",
    "processCategory": "",
    "processName": "",
    "processDescription": "",
    "version": "",
    "status": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "deletable": true,
    "xmlStr": "",
    "rawData": {
      "nodes": [
        {
          "id": "",
          "type": "",
          "position": {
            "x": 0,
            "y": 0
          },
          "data": {}
        }
      ],
      "edges": [
        {
          "id": "",
          "source": "",
          "target": "",
          "sourceHandle": "",
          "targetHandle": "",
          "label": "",
          "data": {}
        }
      ]
    },
    "globalFormBinding": {
      "id": "",
      "formId": "",
      "formVersion": "",
      "bindType": "",
      "nodeId": "",
      "inheritMainForm": ""
    },
    "nodeFormBindings": [
      {
        "id": "",
        "formId": "",
        "formVersion": "",
        "bindType": "",
        "nodeId": "",
        "inheritMainForm": ""
      }
    ],
    "nodeFieldPermissions": [
      {
        "id": "",
        "nodeId": "",
        "fieldKey": "",
        "permission": ""
      }
    ],
    "gatewayConditions": [
      {
        "id": "",
        "sequenceFlowId": "",
        "sourceNodeId": "",
        "targetNodeId": "",
        "conditionType": "",
        "isDefault": true,
        "nativeExpression": "",
        "ruleTree": [
          {
            "id": "",
            "parentId": "",
            "nodeType": "",
            "category": "FORM_FIELD",
            "fieldKey": "",
            "operator": "",
            "value": {},
            "sort": 0,
            "children": []
          }
        ]
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 回滚流程定义到指定历史版本

**POST** `/processDefinition/rollback`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessDefinitionRollbackDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 流程定义 ID |
| `version` | string | 是 | 回滚目标版本号（如 1 / 2） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "version": "a"
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessDefinitionDetailVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessDefinitionDetailVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessDefinitionDetailVO | 否 | 响应数据 流程定义详情信息 |
| `data.id` | integer/int32 | 否 | 流程定义 ID |
| `data.processKey` | string | 否 | Flowable 流程定义 Key |
| `data.processCategory` | string | 否 | 流程分类编码 |
| `data.processName` | string | 否 | 流程定义名称 |
| `data.processDescription` | string | 否 | 流程描述 |
| `data.version` | string | 否 | 当前版本（DRAFT / 1 / 2 ...） |
| `data.status` | string | 否 | 状态：0-草稿 / 1-已发布 / -1-已停用 |
| `data.createBy` | string | 否 | 创建人用户 ID |
| `data.createByName` | string | 否 | 创建人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.deletable` | boolean | 否 | 是否可删除（仅从未发布过的草稿可删除） |
| `data.xmlStr` | string | 否 | BPMN XML 内容 |
| `data.rawData` | RawData | 否 | 流程画布数据 流程设计器画布数据 |
| `data.rawData.nodes` | DesignerNode[] | 否 | 节点列表 |
| `data.rawData.nodes[]` | DesignerNode | 否 | 流程画布节点 |
| `data.rawData.nodes[].id` | string | 否 | 节点 ID |
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / exclusiveGateway / parallelGateway / inclusiveGateway） |
| `data.rawData.nodes[].position` | DesignerPosition | 否 | 节点坐标 |
| `data.rawData.nodes[].position.x` | number/double | 否 | X 坐标 |
| `data.rawData.nodes[].position.y` | number/double | 否 | Y 坐标 |
| `data.rawData.nodes[].data` | object | 否 | 节点业务配置数据 |
| `data.rawData.nodes[].data.*` | unknown | 否 |  |
| `data.rawData.edges` | DesignerEdge[] | 否 | 连线列表 |
| `data.rawData.edges[]` | DesignerEdge | 否 | 流程画布连线 |
| `data.rawData.edges[].id` | string | 否 | 连线 ID |
| `data.rawData.edges[].source` | string | 否 | 源节点 ID |
| `data.rawData.edges[].target` | string | 否 | 目标节点 ID |
| `data.rawData.edges[].sourceHandle` | string | 否 | 源节点连接锚点 ID（如网关多分支出口锚点） |
| `data.rawData.edges[].targetHandle` | string | 否 | 目标节点连接锚点 ID |
| `data.rawData.edges[].label` | string | 否 | 连线展示标签 |
| `data.rawData.edges[].data` | object | 否 | 连线业务数据（条件表达式、规则树、默认分支等） |
| `data.rawData.edges[].data.*` | unknown | 否 |  |
| `data.globalFormBinding` | ProcessDefinitionFormVO | 否 | 全局表单绑定 流程定义表单绑定 |
| `data.globalFormBinding.id` | string | 否 | 绑定记录 ID |
| `data.globalFormBinding.formId` | string | 否 | 表单 ID |
| `data.globalFormBinding.formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.globalFormBinding.bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.globalFormBinding.nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.globalFormBinding.inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFormBindings` | ProcessDefinitionFormVO[] | 否 | 节点表单绑定列表 |
| `data.nodeFormBindings[]` | ProcessDefinitionFormVO | 否 | 流程定义表单绑定 |
| `data.nodeFormBindings[].id` | string | 否 | 绑定记录 ID |
| `data.nodeFormBindings[].formId` | string | 否 | 表单 ID |
| `data.nodeFormBindings[].formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.nodeFormBindings[].bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.nodeFormBindings[].nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.nodeFormBindings[].inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFieldPermissions` | ProcessNodeFieldPermissionVO[] | 否 | 节点字段权限列表 |
| `data.nodeFieldPermissions[]` | ProcessNodeFieldPermissionVO | 否 | 流程节点字段权限 |
| `data.nodeFieldPermissions[].id` | string | 否 | 权限记录 ID |
| `data.nodeFieldPermissions[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.nodeFieldPermissions[].fieldKey` | string | 否 | 字段标识（对应表单字段 key） |
| `data.nodeFieldPermissions[].permission` | string | 否 | 权限：VISIBLE / READONLY / HIDDEN / REQUIRED |
| `data.gatewayConditions` | ProcessGatewayConditionVO[] | 否 | 网关条件配置列表 |
| `data.gatewayConditions[]` | ProcessGatewayConditionVO | 否 | 流程网关条件配置 |
| `data.gatewayConditions[].id` | string | 否 | 条件配置 ID |
| `data.gatewayConditions[].sequenceFlowId` | string | 否 | BPMN sequenceFlow ID |
| `data.gatewayConditions[].sourceNodeId` | string | 否 | 源网关节点 ID |
| `data.gatewayConditions[].targetNodeId` | string | 否 | 目标节点 ID |
| `data.gatewayConditions[].conditionType` | string | 否 | 条件类型：NATIVE / CUSTOM |
| `data.gatewayConditions[].isDefault` | boolean | 否 | 是否为默认走向 |
| `data.gatewayConditions[].nativeExpression` | string | 否 | NATIVE 模式下的 JUEL 表达式 |
| `data.gatewayConditions[].ruleTree` | ProcessGatewayConditionNodeVO[] | 否 | CUSTOM 模式下的规则树 |
| `data.gatewayConditions[].ruleTree[]` | ProcessGatewayConditionNodeVO | 否 | 网关条件规则树节点 |
| `data.gatewayConditions[].ruleTree[].id` | string | 否 | 节点 ID |
| `data.gatewayConditions[].ruleTree[].parentId` | string | 否 | 父节点 ID（根节点为 null） |
| `data.gatewayConditions[].ruleTree[].nodeType` | string | 否 | 节点类型：AND / OR / CONDITION |
| `data.gatewayConditions[].ruleTree[].category` | string | 否 | 取值来源分类：FORM_FIELD / PROCESS_VARIABLE |
| `data.gatewayConditions[].ruleTree[].fieldKey` | string | 否 | 字段标识（表单 fieldId 或流程变量名） |
| `data.gatewayConditions[].ruleTree[].operator` | string | 否 | 运算符：EQ / NE / GT / LT / GE / LE / IN / NOT_IN / EMPTY / NOT_EMPTY / REGEX |
| `data.gatewayConditions[].ruleTree[].value` | unknown | 否 | 比较目标值 |
| `data.gatewayConditions[].ruleTree[].sort` | integer/int32 | 否 | 同级排序 |
| `data.gatewayConditions[].ruleTree[].children` | ProcessGatewayConditionNodeVO[] | 否 | 子节点列表 |
| `data.gatewayConditions[].ruleTree[].children[]` | ProcessGatewayConditionNodeVO (循环引用) | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "processKey": "",
    "processCategory": "",
    "processName": "",
    "processDescription": "",
    "version": "",
    "status": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "deletable": true,
    "xmlStr": "",
    "rawData": {
      "nodes": [
        {
          "id": "",
          "type": "",
          "position": {
            "x": 0,
            "y": 0
          },
          "data": {}
        }
      ],
      "edges": [
        {
          "id": "",
          "source": "",
          "target": "",
          "sourceHandle": "",
          "targetHandle": "",
          "label": "",
          "data": {}
        }
      ]
    },
    "globalFormBinding": {
      "id": "",
      "formId": "",
      "formVersion": "",
      "bindType": "",
      "nodeId": "",
      "inheritMainForm": ""
    },
    "nodeFormBindings": [
      {
        "id": "",
        "formId": "",
        "formVersion": "",
        "bindType": "",
        "nodeId": "",
        "inheritMainForm": ""
      }
    ],
    "nodeFieldPermissions": [
      {
        "id": "",
        "nodeId": "",
        "fieldKey": "",
        "permission": ""
      }
    ],
    "gatewayConditions": [
      {
        "id": "",
        "sequenceFlowId": "",
        "sourceNodeId": "",
        "targetNodeId": "",
        "conditionType": "",
        "isDefault": true,
        "nativeExpression": "",
        "ruleTree": [
          {
            "id": "",
            "parentId": "",
            "nodeType": "",
            "category": "FORM_FIELD",
            "fieldKey": "",
            "operator": "",
            "value": {},
            "sort": 0,
            "children": []
          }
        ]
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 删除从未发布过的草稿流程定义

**POST** `/processDefinition/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 流程定义 ID |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultVoid |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultVoid`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | unknown | 否 | 响应数据 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {},
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 分页查询流程定义列表

**POST** `/processDefinition/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessDefinitionQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `processCategory` | string | 否 | 流程分类编码（default / oa） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "processCategory": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultProcessDefinitionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultProcessDefinitionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultProcessDefinitionVO | 否 | 响应数据 分页响应结果 |
| `data.records` | ProcessDefinitionVO[] | 否 | 当前页数据列表 |
| `data.records[]` | ProcessDefinitionVO | 否 | 流程定义摘要信息 |
| `data.records[].id` | integer/int32 | 否 | 流程定义 ID |
| `data.records[].processKey` | string | 否 | Flowable 流程定义 Key |
| `data.records[].processCategory` | string | 否 | 流程分类编码 |
| `data.records[].processName` | string | 否 | 流程定义名称 |
| `data.records[].processDescription` | string | 否 | 流程描述 |
| `data.records[].version` | string | 否 | 当前版本（DRAFT / 1 / 2 ...） |
| `data.records[].status` | string | 否 | 状态：0-草稿 / 1-已发布 / -1-已停用 |
| `data.records[].createBy` | string | 否 | 创建人用户 ID |
| `data.records[].createByName` | string | 否 | 创建人昵称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 更新时间 |
| `data.records[].deletable` | boolean | 否 | 是否可删除（仅从未发布过的草稿可删除） |
| `data.total` | integer/int64 | 否 | 总记录数 |
| `data.size` | integer/int64 | 否 | 每页条数 |
| `data.current` | integer/int64 | 否 | 当前页码 |
| `data.pages` | integer/int64 | 否 | 总页数 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "records": [
      {
        "id": 0,
        "processKey": "",
        "processCategory": "",
        "processName": "",
        "processDescription": "",
        "version": "",
        "status": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "deletable": true
      }
    ],
    "total": 0,
    "size": 0,
    "current": 0,
    "pages": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 部署发布流程定义

**POST** `/processDefinition/deploy`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 流程定义 ID |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessDefinitionDetailVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessDefinitionDetailVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessDefinitionDetailVO | 否 | 响应数据 流程定义详情信息 |
| `data.id` | integer/int32 | 否 | 流程定义 ID |
| `data.processKey` | string | 否 | Flowable 流程定义 Key |
| `data.processCategory` | string | 否 | 流程分类编码 |
| `data.processName` | string | 否 | 流程定义名称 |
| `data.processDescription` | string | 否 | 流程描述 |
| `data.version` | string | 否 | 当前版本（DRAFT / 1 / 2 ...） |
| `data.status` | string | 否 | 状态：0-草稿 / 1-已发布 / -1-已停用 |
| `data.createBy` | string | 否 | 创建人用户 ID |
| `data.createByName` | string | 否 | 创建人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.deletable` | boolean | 否 | 是否可删除（仅从未发布过的草稿可删除） |
| `data.xmlStr` | string | 否 | BPMN XML 内容 |
| `data.rawData` | RawData | 否 | 流程画布数据 流程设计器画布数据 |
| `data.rawData.nodes` | DesignerNode[] | 否 | 节点列表 |
| `data.rawData.nodes[]` | DesignerNode | 否 | 流程画布节点 |
| `data.rawData.nodes[].id` | string | 否 | 节点 ID |
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / exclusiveGateway / parallelGateway / inclusiveGateway） |
| `data.rawData.nodes[].position` | DesignerPosition | 否 | 节点坐标 |
| `data.rawData.nodes[].position.x` | number/double | 否 | X 坐标 |
| `data.rawData.nodes[].position.y` | number/double | 否 | Y 坐标 |
| `data.rawData.nodes[].data` | object | 否 | 节点业务配置数据 |
| `data.rawData.nodes[].data.*` | unknown | 否 |  |
| `data.rawData.edges` | DesignerEdge[] | 否 | 连线列表 |
| `data.rawData.edges[]` | DesignerEdge | 否 | 流程画布连线 |
| `data.rawData.edges[].id` | string | 否 | 连线 ID |
| `data.rawData.edges[].source` | string | 否 | 源节点 ID |
| `data.rawData.edges[].target` | string | 否 | 目标节点 ID |
| `data.rawData.edges[].sourceHandle` | string | 否 | 源节点连接锚点 ID（如网关多分支出口锚点） |
| `data.rawData.edges[].targetHandle` | string | 否 | 目标节点连接锚点 ID |
| `data.rawData.edges[].label` | string | 否 | 连线展示标签 |
| `data.rawData.edges[].data` | object | 否 | 连线业务数据（条件表达式、规则树、默认分支等） |
| `data.rawData.edges[].data.*` | unknown | 否 |  |
| `data.globalFormBinding` | ProcessDefinitionFormVO | 否 | 全局表单绑定 流程定义表单绑定 |
| `data.globalFormBinding.id` | string | 否 | 绑定记录 ID |
| `data.globalFormBinding.formId` | string | 否 | 表单 ID |
| `data.globalFormBinding.formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.globalFormBinding.bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.globalFormBinding.nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.globalFormBinding.inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFormBindings` | ProcessDefinitionFormVO[] | 否 | 节点表单绑定列表 |
| `data.nodeFormBindings[]` | ProcessDefinitionFormVO | 否 | 流程定义表单绑定 |
| `data.nodeFormBindings[].id` | string | 否 | 绑定记录 ID |
| `data.nodeFormBindings[].formId` | string | 否 | 表单 ID |
| `data.nodeFormBindings[].formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.nodeFormBindings[].bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.nodeFormBindings[].nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.nodeFormBindings[].inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFieldPermissions` | ProcessNodeFieldPermissionVO[] | 否 | 节点字段权限列表 |
| `data.nodeFieldPermissions[]` | ProcessNodeFieldPermissionVO | 否 | 流程节点字段权限 |
| `data.nodeFieldPermissions[].id` | string | 否 | 权限记录 ID |
| `data.nodeFieldPermissions[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.nodeFieldPermissions[].fieldKey` | string | 否 | 字段标识（对应表单字段 key） |
| `data.nodeFieldPermissions[].permission` | string | 否 | 权限：VISIBLE / READONLY / HIDDEN / REQUIRED |
| `data.gatewayConditions` | ProcessGatewayConditionVO[] | 否 | 网关条件配置列表 |
| `data.gatewayConditions[]` | ProcessGatewayConditionVO | 否 | 流程网关条件配置 |
| `data.gatewayConditions[].id` | string | 否 | 条件配置 ID |
| `data.gatewayConditions[].sequenceFlowId` | string | 否 | BPMN sequenceFlow ID |
| `data.gatewayConditions[].sourceNodeId` | string | 否 | 源网关节点 ID |
| `data.gatewayConditions[].targetNodeId` | string | 否 | 目标节点 ID |
| `data.gatewayConditions[].conditionType` | string | 否 | 条件类型：NATIVE / CUSTOM |
| `data.gatewayConditions[].isDefault` | boolean | 否 | 是否为默认走向 |
| `data.gatewayConditions[].nativeExpression` | string | 否 | NATIVE 模式下的 JUEL 表达式 |
| `data.gatewayConditions[].ruleTree` | ProcessGatewayConditionNodeVO[] | 否 | CUSTOM 模式下的规则树 |
| `data.gatewayConditions[].ruleTree[]` | ProcessGatewayConditionNodeVO | 否 | 网关条件规则树节点 |
| `data.gatewayConditions[].ruleTree[].id` | string | 否 | 节点 ID |
| `data.gatewayConditions[].ruleTree[].parentId` | string | 否 | 父节点 ID（根节点为 null） |
| `data.gatewayConditions[].ruleTree[].nodeType` | string | 否 | 节点类型：AND / OR / CONDITION |
| `data.gatewayConditions[].ruleTree[].category` | string | 否 | 取值来源分类：FORM_FIELD / PROCESS_VARIABLE |
| `data.gatewayConditions[].ruleTree[].fieldKey` | string | 否 | 字段标识（表单 fieldId 或流程变量名） |
| `data.gatewayConditions[].ruleTree[].operator` | string | 否 | 运算符：EQ / NE / GT / LT / GE / LE / IN / NOT_IN / EMPTY / NOT_EMPTY / REGEX |
| `data.gatewayConditions[].ruleTree[].value` | unknown | 否 | 比较目标值 |
| `data.gatewayConditions[].ruleTree[].sort` | integer/int32 | 否 | 同级排序 |
| `data.gatewayConditions[].ruleTree[].children` | ProcessGatewayConditionNodeVO[] | 否 | 子节点列表 |
| `data.gatewayConditions[].ruleTree[].children[]` | ProcessGatewayConditionNodeVO (循环引用) | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "processKey": "",
    "processCategory": "",
    "processName": "",
    "processDescription": "",
    "version": "",
    "status": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "deletable": true,
    "xmlStr": "",
    "rawData": {
      "nodes": [
        {
          "id": "",
          "type": "",
          "position": {
            "x": 0,
            "y": 0
          },
          "data": {}
        }
      ],
      "edges": [
        {
          "id": "",
          "source": "",
          "target": "",
          "sourceHandle": "",
          "targetHandle": "",
          "label": "",
          "data": {}
        }
      ]
    },
    "globalFormBinding": {
      "id": "",
      "formId": "",
      "formVersion": "",
      "bindType": "",
      "nodeId": "",
      "inheritMainForm": ""
    },
    "nodeFormBindings": [
      {
        "id": "",
        "formId": "",
        "formVersion": "",
        "bindType": "",
        "nodeId": "",
        "inheritMainForm": ""
      }
    ],
    "nodeFieldPermissions": [
      {
        "id": "",
        "nodeId": "",
        "fieldKey": "",
        "permission": ""
      }
    ],
    "gatewayConditions": [
      {
        "id": "",
        "sequenceFlowId": "",
        "sourceNodeId": "",
        "targetNodeId": "",
        "conditionType": "",
        "isDefault": true,
        "nativeExpression": "",
        "ruleTree": [
          {
            "id": "",
            "parentId": "",
            "nodeType": "",
            "category": "FORM_FIELD",
            "fieldKey": "",
            "operator": "",
            "value": {},
            "sort": 0,
            "children": []
          }
        ]
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 新增流程定义草稿

**POST** `/processDefinition/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessDefinitionCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `processName` | string | 是 | 流程定义名称 |
| `processCategory` | string | 是 | 流程分类编码（default / oa） |
| `processDescription` | string | 否 | 流程描述 |
| `rawData` | RawData | 是 | 流程设计器画布数据 |
| `rawData.nodes` | DesignerNode[] | 否 | 节点列表 |
| `rawData.nodes[]` | DesignerNode | 否 | 流程画布节点 |
| `rawData.nodes[].id` | string | 否 | 节点 ID |
| `rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / exclusiveGateway / parallelGateway / inclusiveGateway） |
| `rawData.nodes[].position` | DesignerPosition | 否 | 节点坐标 |
| `rawData.nodes[].position.x` | number/double | 否 | X 坐标 |
| `rawData.nodes[].position.y` | number/double | 否 | Y 坐标 |
| `rawData.nodes[].data` | object | 否 | 节点业务配置数据 |
| `rawData.nodes[].data.*` | unknown | 否 |  |
| `rawData.edges` | DesignerEdge[] | 否 | 连线列表 |
| `rawData.edges[]` | DesignerEdge | 否 | 流程画布连线 |
| `rawData.edges[].id` | string | 否 | 连线 ID |
| `rawData.edges[].source` | string | 否 | 源节点 ID |
| `rawData.edges[].target` | string | 否 | 目标节点 ID |
| `rawData.edges[].sourceHandle` | string | 否 | 源节点连接锚点 ID（如网关多分支出口锚点） |
| `rawData.edges[].targetHandle` | string | 否 | 目标节点连接锚点 ID |
| `rawData.edges[].label` | string | 否 | 连线展示标签 |
| `rawData.edges[].data` | object | 否 | 连线业务数据（条件表达式、规则树、默认分支等） |
| `rawData.edges[].data.*` | unknown | 否 |  |
| `globalFormBinding` | ProcessDefinitionFormBindingDTO | 否 | 全局主表单绑定（可选） 流程定义全局表单绑定入参 |
| `globalFormBinding.formId` | string | 否 | 动态表单 ID |
| `globalFormBinding.formVersion` | string | 否 | 绑定的动态表单版本号（必须为已发布版本，不可为 DRAFT） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "processCategory": "a",
  "processName": "a",
  "rawData": {
    "nodes": [
      {
        "id": "",
        "type": "",
        "position": {
          "x": 0,
          "y": 0
        },
        "data": {}
      }
    ],
    "edges": [
      {
        "id": "",
        "source": "",
        "target": "",
        "sourceHandle": "",
        "targetHandle": "",
        "label": "",
        "data": {}
      }
    ]
  },
  "processDescription": "",
  "globalFormBinding": {
    "formId": "",
    "formVersion": ""
  }
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessDefinitionDetailVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessDefinitionDetailVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessDefinitionDetailVO | 否 | 响应数据 流程定义详情信息 |
| `data.id` | integer/int32 | 否 | 流程定义 ID |
| `data.processKey` | string | 否 | Flowable 流程定义 Key |
| `data.processCategory` | string | 否 | 流程分类编码 |
| `data.processName` | string | 否 | 流程定义名称 |
| `data.processDescription` | string | 否 | 流程描述 |
| `data.version` | string | 否 | 当前版本（DRAFT / 1 / 2 ...） |
| `data.status` | string | 否 | 状态：0-草稿 / 1-已发布 / -1-已停用 |
| `data.createBy` | string | 否 | 创建人用户 ID |
| `data.createByName` | string | 否 | 创建人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.deletable` | boolean | 否 | 是否可删除（仅从未发布过的草稿可删除） |
| `data.xmlStr` | string | 否 | BPMN XML 内容 |
| `data.rawData` | RawData | 否 | 流程画布数据 流程设计器画布数据 |
| `data.rawData.nodes` | DesignerNode[] | 否 | 节点列表 |
| `data.rawData.nodes[]` | DesignerNode | 否 | 流程画布节点 |
| `data.rawData.nodes[].id` | string | 否 | 节点 ID |
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / exclusiveGateway / parallelGateway / inclusiveGateway） |
| `data.rawData.nodes[].position` | DesignerPosition | 否 | 节点坐标 |
| `data.rawData.nodes[].position.x` | number/double | 否 | X 坐标 |
| `data.rawData.nodes[].position.y` | number/double | 否 | Y 坐标 |
| `data.rawData.nodes[].data` | object | 否 | 节点业务配置数据 |
| `data.rawData.nodes[].data.*` | unknown | 否 |  |
| `data.rawData.edges` | DesignerEdge[] | 否 | 连线列表 |
| `data.rawData.edges[]` | DesignerEdge | 否 | 流程画布连线 |
| `data.rawData.edges[].id` | string | 否 | 连线 ID |
| `data.rawData.edges[].source` | string | 否 | 源节点 ID |
| `data.rawData.edges[].target` | string | 否 | 目标节点 ID |
| `data.rawData.edges[].sourceHandle` | string | 否 | 源节点连接锚点 ID（如网关多分支出口锚点） |
| `data.rawData.edges[].targetHandle` | string | 否 | 目标节点连接锚点 ID |
| `data.rawData.edges[].label` | string | 否 | 连线展示标签 |
| `data.rawData.edges[].data` | object | 否 | 连线业务数据（条件表达式、规则树、默认分支等） |
| `data.rawData.edges[].data.*` | unknown | 否 |  |
| `data.globalFormBinding` | ProcessDefinitionFormVO | 否 | 全局表单绑定 流程定义表单绑定 |
| `data.globalFormBinding.id` | string | 否 | 绑定记录 ID |
| `data.globalFormBinding.formId` | string | 否 | 表单 ID |
| `data.globalFormBinding.formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.globalFormBinding.bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.globalFormBinding.nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.globalFormBinding.inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFormBindings` | ProcessDefinitionFormVO[] | 否 | 节点表单绑定列表 |
| `data.nodeFormBindings[]` | ProcessDefinitionFormVO | 否 | 流程定义表单绑定 |
| `data.nodeFormBindings[].id` | string | 否 | 绑定记录 ID |
| `data.nodeFormBindings[].formId` | string | 否 | 表单 ID |
| `data.nodeFormBindings[].formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.nodeFormBindings[].bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.nodeFormBindings[].nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.nodeFormBindings[].inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFieldPermissions` | ProcessNodeFieldPermissionVO[] | 否 | 节点字段权限列表 |
| `data.nodeFieldPermissions[]` | ProcessNodeFieldPermissionVO | 否 | 流程节点字段权限 |
| `data.nodeFieldPermissions[].id` | string | 否 | 权限记录 ID |
| `data.nodeFieldPermissions[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.nodeFieldPermissions[].fieldKey` | string | 否 | 字段标识（对应表单字段 key） |
| `data.nodeFieldPermissions[].permission` | string | 否 | 权限：VISIBLE / READONLY / HIDDEN / REQUIRED |
| `data.gatewayConditions` | ProcessGatewayConditionVO[] | 否 | 网关条件配置列表 |
| `data.gatewayConditions[]` | ProcessGatewayConditionVO | 否 | 流程网关条件配置 |
| `data.gatewayConditions[].id` | string | 否 | 条件配置 ID |
| `data.gatewayConditions[].sequenceFlowId` | string | 否 | BPMN sequenceFlow ID |
| `data.gatewayConditions[].sourceNodeId` | string | 否 | 源网关节点 ID |
| `data.gatewayConditions[].targetNodeId` | string | 否 | 目标节点 ID |
| `data.gatewayConditions[].conditionType` | string | 否 | 条件类型：NATIVE / CUSTOM |
| `data.gatewayConditions[].isDefault` | boolean | 否 | 是否为默认走向 |
| `data.gatewayConditions[].nativeExpression` | string | 否 | NATIVE 模式下的 JUEL 表达式 |
| `data.gatewayConditions[].ruleTree` | ProcessGatewayConditionNodeVO[] | 否 | CUSTOM 模式下的规则树 |
| `data.gatewayConditions[].ruleTree[]` | ProcessGatewayConditionNodeVO | 否 | 网关条件规则树节点 |
| `data.gatewayConditions[].ruleTree[].id` | string | 否 | 节点 ID |
| `data.gatewayConditions[].ruleTree[].parentId` | string | 否 | 父节点 ID（根节点为 null） |
| `data.gatewayConditions[].ruleTree[].nodeType` | string | 否 | 节点类型：AND / OR / CONDITION |
| `data.gatewayConditions[].ruleTree[].category` | string | 否 | 取值来源分类：FORM_FIELD / PROCESS_VARIABLE |
| `data.gatewayConditions[].ruleTree[].fieldKey` | string | 否 | 字段标识（表单 fieldId 或流程变量名） |
| `data.gatewayConditions[].ruleTree[].operator` | string | 否 | 运算符：EQ / NE / GT / LT / GE / LE / IN / NOT_IN / EMPTY / NOT_EMPTY / REGEX |
| `data.gatewayConditions[].ruleTree[].value` | unknown | 否 | 比较目标值 |
| `data.gatewayConditions[].ruleTree[].sort` | integer/int32 | 否 | 同级排序 |
| `data.gatewayConditions[].ruleTree[].children` | ProcessGatewayConditionNodeVO[] | 否 | 子节点列表 |
| `data.gatewayConditions[].ruleTree[].children[]` | ProcessGatewayConditionNodeVO (循环引用) | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "processKey": "",
    "processCategory": "",
    "processName": "",
    "processDescription": "",
    "version": "",
    "status": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "deletable": true,
    "xmlStr": "",
    "rawData": {
      "nodes": [
        {
          "id": "",
          "type": "",
          "position": {
            "x": 0,
            "y": 0
          },
          "data": {}
        }
      ],
      "edges": [
        {
          "id": "",
          "source": "",
          "target": "",
          "sourceHandle": "",
          "targetHandle": "",
          "label": "",
          "data": {}
        }
      ]
    },
    "globalFormBinding": {
      "id": "",
      "formId": "",
      "formVersion": "",
      "bindType": "",
      "nodeId": "",
      "inheritMainForm": ""
    },
    "nodeFormBindings": [
      {
        "id": "",
        "formId": "",
        "formVersion": "",
        "bindType": "",
        "nodeId": "",
        "inheritMainForm": ""
      }
    ],
    "nodeFieldPermissions": [
      {
        "id": "",
        "nodeId": "",
        "fieldKey": "",
        "permission": ""
      }
    ],
    "gatewayConditions": [
      {
        "id": "",
        "sequenceFlowId": "",
        "sourceNodeId": "",
        "targetNodeId": "",
        "conditionType": "",
        "isDefault": true,
        "nativeExpression": "",
        "ruleTree": [
          {
            "id": "",
            "parentId": "",
            "nodeType": "",
            "category": "FORM_FIELD",
            "fieldKey": "",
            "operator": "",
            "value": {},
            "sort": 0,
            "children": []
          }
        ]
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询流程定义历史发布版本列表

**GET** `/processDefinition/versions`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 流程定义 ID |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListProcessDefinitionVersionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListProcessDefinitionVersionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessDefinitionVersionVO[] | 否 | 响应数据 |
| `data[]` | ProcessDefinitionVersionVO | 否 | 流程定义历史版本摘要 |
| `data[].id` | string | 否 | 快照记录 ID |
| `data[].processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `data[].version` | string | 否 | 版本号（1 / 2 / 3 ...） |
| `data[].createBy` | string | 否 | 创建人用户 ID |
| `data[].createByName` | string | 否 | 创建人昵称 |
| `data[].createTime` | string | 否 | 发布时间 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "id": "",
      "processDefinitionId": 0,
      "version": "",
      "createBy": "",
      "createByName": "",
      "createTime": "2025-01-01 12:00:00"
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 获取流程发起页表单与候选审批人信息

**GET** `/processDefinition/startInfo`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 流程定义 ID |
| `version` | query | string | 否 | 版本号（可选，留空读当前发布版本） |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `version`

**类型:** `string`

##### 请求示例

```

```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessStartInfoVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessStartInfoVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessStartInfoVO | 否 | 响应数据 流程发起页配置信息 |
| `data.id` | integer/int32 | 否 | 流程定义 ID |
| `data.processKey` | string | 否 | Flowable 流程定义 Key |
| `data.processCategory` | string | 否 | 流程分类编码 |
| `data.processName` | string | 否 | 流程定义名称 |
| `data.processDescription` | string | 否 | 流程描述 |
| `data.version` | string | 否 | 当前版本（DRAFT / 1 / 2 ...） |
| `data.status` | string | 否 | 状态：0-草稿 / 1-已发布 / -1-已停用 |
| `data.createBy` | string | 否 | 创建人用户 ID |
| `data.createByName` | string | 否 | 创建人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.deletable` | boolean | 否 | 是否可删除（仅从未发布过的草稿可删除） |
| `data.startForm` | TaskFormVO | 否 | 发起页表单配置 任务表单渲染数据 |
| `data.startForm.nodeForm` | DynamicFormVO | 否 | 节点独立表单（预留扩展口，当前未启用节点独立表单时恒为 null） 动态表单视图对象 |
| `data.startForm.nodeForm.id` | string | 否 | 表单 ID |
| `data.startForm.nodeForm.name` | string | 否 | 表单名称 |
| `data.startForm.nodeForm.description` | string | 否 | 表单描述 |
| `data.startForm.nodeForm.version` | string | 否 | 版本号（DRAFT 或发布数字版本） |
| `data.startForm.nodeForm.status` | string | 否 | 状态（0 草稿 / 1 已发布 / -1 已停用） |
| `data.startForm.nodeForm.createBy` | string | 否 | 创建人 ID |
| `data.startForm.nodeForm.createByName` | string | 否 | 创建人昵称 |
| `data.startForm.nodeForm.createTime` | string | 否 | 创建时间 |
| `data.startForm.nodeForm.updateTime` | string | 否 | 更新时间 |
| `data.startForm.nodeForm.fields` | DynamicFormFieldVO[] | 否 | 未分组字段列表 |
| `data.startForm.nodeForm.fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.startForm.nodeForm.fields[].id` | string | 否 | 字段记录 ID |
| `data.startForm.nodeForm.fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `data.startForm.nodeForm.fields[].groupId` | string | 否 | 所属分组 ID |
| `data.startForm.nodeForm.fields[].title` | string | 否 | 字段标题 |
| `data.startForm.nodeForm.fields[].type` | string | 否 | 字段类型 |
| `data.startForm.nodeForm.fields[].required` | string | 否 | 是否必填（1 必填 / 0 选填） |
| `data.startForm.nodeForm.fields[].defaultValue` | unknown | 否 | 默认值 |
| `data.startForm.nodeForm.fields[].placeholder` | string | 否 | 占位提示 |
| `data.startForm.nodeForm.fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `data.startForm.nodeForm.fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `data.startForm.nodeForm.fields[].options[].label` | string (截断) | 否 | 选项显示文本 |
| `data.startForm.nodeForm.fields[].options[].value` | string (截断) | 否 | 选项值 |
| `data.startForm.nodeForm.fields[].options[].visible` | boolean (截断) | 否 | 是否可见（默认 true） |
| `data.startForm.nodeForm.fields[].options[].children` | array (截断) | 否 | 子级选项（级联场景使用） |
| `data.startForm.nodeForm.fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `data.startForm.nodeForm.fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `data.startForm.nodeForm.fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `data.startForm.nodeForm.fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `data.startForm.nodeForm.fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `data.startForm.nodeForm.fields[].optionSource.params.*` | unknown (截断) | 否 |  |
| `data.startForm.nodeForm.fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `data.startForm.nodeForm.fields[].optionSource.mapping.listPath` | string (截断) | 否 | 候选项数组路径，响应根数组使用 $ |
| `data.startForm.nodeForm.fields[].optionSource.mapping.labelPath` | string (截断) | 否 | 选项显示文本字段路径 |
| `data.startForm.nodeForm.fields[].optionSource.mapping.valuePath` | string (截断) | 否 | 选项值字段路径 |
| `data.startForm.nodeForm.fields[].optionSource.mapping.childrenPath` | string (截断) | 否 | 子选项字段路径（级联使用） |
| `data.startForm.nodeForm.fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `data.startForm.nodeForm.fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `data.startForm.nodeForm.fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `data.startForm.nodeForm.fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `data.startForm.nodeForm.fields[].pattern` | string | 否 | 正则表达式 |
| `data.startForm.nodeForm.fields[].patternTips` | string | 否 | 正则校验提示 |
| `data.startForm.nodeForm.fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `data.startForm.nodeForm.fields[].sort` | integer/int32 | 否 | 排序 |
| `data.startForm.nodeForm.fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.startForm.nodeForm.fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `data.startForm.nodeForm.fields[].columns[].key` | string (截断) | 否 | 列标识 |
| `data.startForm.nodeForm.fields[].columns[].title` | string (截断) | 否 | 列标题 |
| `data.startForm.nodeForm.fields[].props` | unknown | 否 | 组件扩展配置 |
| `data.startForm.nodeForm.fields[].visible` | boolean | 否 | 是否可见 |
| `data.startForm.nodeForm.fields[].permission` | string | 否 | 运行时字段权限（供流程节点注入） |
| `data.startForm.nodeForm.fields[].value` | unknown | 否 | 运行时实例回填值 |
| `data.startForm.nodeForm.groups` | DynamicFormFieldGroupVO[] | 否 | 字段分组列表 |
| `data.startForm.nodeForm.groups[]` | DynamicFormFieldGroupVO | 否 | 动态表单字段分组视图对象 |
| `data.startForm.nodeForm.groups[].id` | string | 否 | 分组 ID |
| `data.startForm.nodeForm.groups[].name` | string | 否 | 分组名称 |
| `data.startForm.nodeForm.groups[].description` | string | 否 | 分组描述 |
| `data.startForm.nodeForm.groups[].sort` | integer/int32 | 否 | 分组排序（越小越靠前） |
| `data.startForm.nodeForm.groups[].collapsed` | string | 否 | 默认折叠（0 展开 / 1 折叠） |
| `data.startForm.nodeForm.groups[].fields` | DynamicFormFieldVO[] | 否 | 分组内字段列表 |
| `data.startForm.nodeForm.groups[].fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.startForm.nodeForm.groups[].fields[].id` | string (截断) | 否 | 字段记录 ID |
| `data.startForm.nodeForm.groups[].fields[].fieldId` | string (截断) | 否 | 前端设计字段标识 |
| `data.startForm.nodeForm.groups[].fields[].groupId` | string (截断) | 否 | 所属分组 ID |
| `data.startForm.nodeForm.groups[].fields[].title` | string (截断) | 否 | 字段标题 |
| `data.startForm.nodeForm.groups[].fields[].type` | string (截断) | 否 | 字段类型 |
| `data.startForm.nodeForm.groups[].fields[].required` | string (截断) | 否 | 是否必填（1 必填 / 0 选填） |
| `data.startForm.nodeForm.groups[].fields[].defaultValue` | unknown (截断) | 否 | 默认值 |
| `data.startForm.nodeForm.groups[].fields[].placeholder` | string (截断) | 否 | 占位提示 |
| `data.startForm.nodeForm.groups[].fields[].options` | array (截断) | 否 | 静态候选项 |
| `data.startForm.nodeForm.groups[].fields[].optionSource` | DynamicFormOptionSource (截断) | 否 | 远程选项数据源配置 |
| `data.startForm.nodeForm.groups[].fields[].minLength` | integer/int32 (截断) | 否 | 最小长度 / 最少上传数 |
| `data.startForm.nodeForm.groups[].fields[].maxLength` | integer/int32 (截断) | 否 | 最大长度 / 最多上传数 |
| `data.startForm.nodeForm.groups[].fields[].min` | integer/int32 (截断) | 否 | 最小值 / 最少选项或行数 |
| `data.startForm.nodeForm.groups[].fields[].max` | integer/int32 (截断) | 否 | 最大值 / 最多选项或行数 |
| `data.startForm.nodeForm.groups[].fields[].pattern` | string (截断) | 否 | 正则表达式 |
| `data.startForm.nodeForm.groups[].fields[].patternTips` | string (截断) | 否 | 正则校验提示 |
| `data.startForm.nodeForm.groups[].fields[].span` | integer/int32 (截断) | 否 | 栅格宽度（1-24） |
| `data.startForm.nodeForm.groups[].fields[].sort` | integer/int32 (截断) | 否 | 排序 |
| `data.startForm.nodeForm.groups[].fields[].columns` | array (截断) | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.startForm.nodeForm.groups[].fields[].props` | unknown (截断) | 否 | 组件扩展配置 |
| `data.startForm.nodeForm.groups[].fields[].visible` | boolean (截断) | 否 | 是否可见 |
| `data.startForm.nodeForm.groups[].fields[].permission` | string (截断) | 否 | 运行时字段权限（供流程节点注入） |
| `data.startForm.nodeForm.groups[].fields[].value` | unknown (截断) | 否 | 运行时实例回填值 |
| `data.startForm.nodeForm.linkageRules` | DynamicFormLinkageRuleVO[] | 否 | 字段联动规则列表 |
| `data.startForm.nodeForm.linkageRules[]` | DynamicFormLinkageRuleVO | 否 | 动态表单字段联动规则视图对象 |
| `data.startForm.nodeForm.linkageRules[].id` | string | 否 | 规则 ID |
| `data.startForm.nodeForm.linkageRules[].name` | string | 否 | 规则名称 |
| `data.startForm.nodeForm.linkageRules[].targetFieldId` | string | 否 | 目标字段 fieldId |
| `data.startForm.nodeForm.linkageRules[].actionType` | string | 否 | 动作类型 |
| `data.startForm.nodeForm.linkageRules[].actionValue` | unknown | 否 | 动作参数 |
| `data.startForm.nodeForm.linkageRules[].enable` | boolean | 否 | 是否启用 |
| `data.startForm.nodeForm.linkageRules[].sortOrder` | integer/int32 | 否 | 排序 |
| `data.startForm.nodeForm.linkageRules[].conditionTree` | DynamicFormLinkageNodeVO[] | 否 | 条件树根节点列表 |
| `data.startForm.nodeForm.linkageRules[].conditionTree[]` | DynamicFormLinkageNodeVO | 否 | 动态表单联动条件节点视图对象 |
| `data.startForm.nodeForm.linkageRules[].conditionTree[].id` | string (截断) | 否 | 节点 ID |
| `data.startForm.nodeForm.linkageRules[].conditionTree[].ruleId` | string (截断) | 否 | 所属规则 ID |
| `data.startForm.nodeForm.linkageRules[].conditionTree[].parentId` | string (截断) | 否 | 父节点 ID |
| `data.startForm.nodeForm.linkageRules[].conditionTree[].nodeType` | string (截断) | 否 | 节点类型：AND / OR / CONDITION |
| `data.startForm.nodeForm.linkageRules[].conditionTree[].triggerFieldId` | string (截断) | 否 | 触发字段 fieldId（仅 CONDITION 有效） |
| `data.startForm.nodeForm.linkageRules[].conditionTree[].triggerCondition` | string (截断) | 否 | 条件运算符（EQ/NE/GT/LT/GE/LE/IN/NOT_IN/EMPTY/NOT_EMPTY/REGEX） |
| `data.startForm.nodeForm.linkageRules[].conditionTree[].triggerValue` | unknown (截断) | 否 | 触发值（仅 CONDITION 有效） |
| `data.startForm.nodeForm.linkageRules[].conditionTree[].sortOrder` | integer/int32 (截断) | 否 | 排序 |
| `data.startForm.nodeForm.linkageRules[].conditionTree[].children` | array (截断) | 否 | 子节点列表（AND / OR 逻辑节点） |
| `data.startForm.nodeForm.formInstanceId` | string | 否 | 关联表单实例 ID（实例详情回填时有值） |
| `data.startForm.globalForm` | DynamicFormVO | 否 | 全局主表单（含字段定义、节点字段权限、当前填报值、分组与联动规则；当前场景下表单统一落位在此字段） 动态表单视图对象 |
| `data.startForm.globalForm.id` | string | 否 | 表单 ID |
| `data.startForm.globalForm.name` | string | 否 | 表单名称 |
| `data.startForm.globalForm.description` | string | 否 | 表单描述 |
| `data.startForm.globalForm.version` | string | 否 | 版本号（DRAFT 或发布数字版本） |
| `data.startForm.globalForm.status` | string | 否 | 状态（0 草稿 / 1 已发布 / -1 已停用） |
| `data.startForm.globalForm.createBy` | string | 否 | 创建人 ID |
| `data.startForm.globalForm.createByName` | string | 否 | 创建人昵称 |
| `data.startForm.globalForm.createTime` | string | 否 | 创建时间 |
| `data.startForm.globalForm.updateTime` | string | 否 | 更新时间 |
| `data.startForm.globalForm.fields` | DynamicFormFieldVO[] | 否 | 未分组字段列表 |
| `data.startForm.globalForm.fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.startForm.globalForm.fields[].id` | string | 否 | 字段记录 ID |
| `data.startForm.globalForm.fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `data.startForm.globalForm.fields[].groupId` | string | 否 | 所属分组 ID |
| `data.startForm.globalForm.fields[].title` | string | 否 | 字段标题 |
| `data.startForm.globalForm.fields[].type` | string | 否 | 字段类型 |
| `data.startForm.globalForm.fields[].required` | string | 否 | 是否必填（1 必填 / 0 选填） |
| `data.startForm.globalForm.fields[].defaultValue` | unknown | 否 | 默认值 |
| `data.startForm.globalForm.fields[].placeholder` | string | 否 | 占位提示 |
| `data.startForm.globalForm.fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `data.startForm.globalForm.fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `data.startForm.globalForm.fields[].options[].label` | string (截断) | 否 | 选项显示文本 |
| `data.startForm.globalForm.fields[].options[].value` | string (截断) | 否 | 选项值 |
| `data.startForm.globalForm.fields[].options[].visible` | boolean (截断) | 否 | 是否可见（默认 true） |
| `data.startForm.globalForm.fields[].options[].children` | array (截断) | 否 | 子级选项（级联场景使用） |
| `data.startForm.globalForm.fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `data.startForm.globalForm.fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `data.startForm.globalForm.fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `data.startForm.globalForm.fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `data.startForm.globalForm.fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `data.startForm.globalForm.fields[].optionSource.params.*` | unknown (截断) | 否 |  |
| `data.startForm.globalForm.fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `data.startForm.globalForm.fields[].optionSource.mapping.listPath` | string (截断) | 否 | 候选项数组路径，响应根数组使用 $ |
| `data.startForm.globalForm.fields[].optionSource.mapping.labelPath` | string (截断) | 否 | 选项显示文本字段路径 |
| `data.startForm.globalForm.fields[].optionSource.mapping.valuePath` | string (截断) | 否 | 选项值字段路径 |
| `data.startForm.globalForm.fields[].optionSource.mapping.childrenPath` | string (截断) | 否 | 子选项字段路径（级联使用） |
| `data.startForm.globalForm.fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `data.startForm.globalForm.fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `data.startForm.globalForm.fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `data.startForm.globalForm.fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `data.startForm.globalForm.fields[].pattern` | string | 否 | 正则表达式 |
| `data.startForm.globalForm.fields[].patternTips` | string | 否 | 正则校验提示 |
| `data.startForm.globalForm.fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `data.startForm.globalForm.fields[].sort` | integer/int32 | 否 | 排序 |
| `data.startForm.globalForm.fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.startForm.globalForm.fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `data.startForm.globalForm.fields[].columns[].key` | string (截断) | 否 | 列标识 |
| `data.startForm.globalForm.fields[].columns[].title` | string (截断) | 否 | 列标题 |
| `data.startForm.globalForm.fields[].props` | unknown | 否 | 组件扩展配置 |
| `data.startForm.globalForm.fields[].visible` | boolean | 否 | 是否可见 |
| `data.startForm.globalForm.fields[].permission` | string | 否 | 运行时字段权限（供流程节点注入） |
| `data.startForm.globalForm.fields[].value` | unknown | 否 | 运行时实例回填值 |
| `data.startForm.globalForm.groups` | DynamicFormFieldGroupVO[] | 否 | 字段分组列表 |
| `data.startForm.globalForm.groups[]` | DynamicFormFieldGroupVO | 否 | 动态表单字段分组视图对象 |
| `data.startForm.globalForm.groups[].id` | string | 否 | 分组 ID |
| `data.startForm.globalForm.groups[].name` | string | 否 | 分组名称 |
| `data.startForm.globalForm.groups[].description` | string | 否 | 分组描述 |
| `data.startForm.globalForm.groups[].sort` | integer/int32 | 否 | 分组排序（越小越靠前） |
| `data.startForm.globalForm.groups[].collapsed` | string | 否 | 默认折叠（0 展开 / 1 折叠） |
| `data.startForm.globalForm.groups[].fields` | DynamicFormFieldVO[] | 否 | 分组内字段列表 |
| `data.startForm.globalForm.groups[].fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.startForm.globalForm.groups[].fields[].id` | string (截断) | 否 | 字段记录 ID |
| `data.startForm.globalForm.groups[].fields[].fieldId` | string (截断) | 否 | 前端设计字段标识 |
| `data.startForm.globalForm.groups[].fields[].groupId` | string (截断) | 否 | 所属分组 ID |
| `data.startForm.globalForm.groups[].fields[].title` | string (截断) | 否 | 字段标题 |
| `data.startForm.globalForm.groups[].fields[].type` | string (截断) | 否 | 字段类型 |
| `data.startForm.globalForm.groups[].fields[].required` | string (截断) | 否 | 是否必填（1 必填 / 0 选填） |
| `data.startForm.globalForm.groups[].fields[].defaultValue` | unknown (截断) | 否 | 默认值 |
| `data.startForm.globalForm.groups[].fields[].placeholder` | string (截断) | 否 | 占位提示 |
| `data.startForm.globalForm.groups[].fields[].options` | array (截断) | 否 | 静态候选项 |
| `data.startForm.globalForm.groups[].fields[].optionSource` | DynamicFormOptionSource (截断) | 否 | 远程选项数据源配置 |
| `data.startForm.globalForm.groups[].fields[].minLength` | integer/int32 (截断) | 否 | 最小长度 / 最少上传数 |
| `data.startForm.globalForm.groups[].fields[].maxLength` | integer/int32 (截断) | 否 | 最大长度 / 最多上传数 |
| `data.startForm.globalForm.groups[].fields[].min` | integer/int32 (截断) | 否 | 最小值 / 最少选项或行数 |
| `data.startForm.globalForm.groups[].fields[].max` | integer/int32 (截断) | 否 | 最大值 / 最多选项或行数 |
| `data.startForm.globalForm.groups[].fields[].pattern` | string (截断) | 否 | 正则表达式 |
| `data.startForm.globalForm.groups[].fields[].patternTips` | string (截断) | 否 | 正则校验提示 |
| `data.startForm.globalForm.groups[].fields[].span` | integer/int32 (截断) | 否 | 栅格宽度（1-24） |
| `data.startForm.globalForm.groups[].fields[].sort` | integer/int32 (截断) | 否 | 排序 |
| `data.startForm.globalForm.groups[].fields[].columns` | array (截断) | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.startForm.globalForm.groups[].fields[].props` | unknown (截断) | 否 | 组件扩展配置 |
| `data.startForm.globalForm.groups[].fields[].visible` | boolean (截断) | 否 | 是否可见 |
| `data.startForm.globalForm.groups[].fields[].permission` | string (截断) | 否 | 运行时字段权限（供流程节点注入） |
| `data.startForm.globalForm.groups[].fields[].value` | unknown (截断) | 否 | 运行时实例回填值 |
| `data.startForm.globalForm.linkageRules` | DynamicFormLinkageRuleVO[] | 否 | 字段联动规则列表 |
| `data.startForm.globalForm.linkageRules[]` | DynamicFormLinkageRuleVO | 否 | 动态表单字段联动规则视图对象 |
| `data.startForm.globalForm.linkageRules[].id` | string | 否 | 规则 ID |
| `data.startForm.globalForm.linkageRules[].name` | string | 否 | 规则名称 |
| `data.startForm.globalForm.linkageRules[].targetFieldId` | string | 否 | 目标字段 fieldId |
| `data.startForm.globalForm.linkageRules[].actionType` | string | 否 | 动作类型 |
| `data.startForm.globalForm.linkageRules[].actionValue` | unknown | 否 | 动作参数 |
| `data.startForm.globalForm.linkageRules[].enable` | boolean | 否 | 是否启用 |
| `data.startForm.globalForm.linkageRules[].sortOrder` | integer/int32 | 否 | 排序 |
| `data.startForm.globalForm.linkageRules[].conditionTree` | DynamicFormLinkageNodeVO[] | 否 | 条件树根节点列表 |
| `data.startForm.globalForm.linkageRules[].conditionTree[]` | DynamicFormLinkageNodeVO | 否 | 动态表单联动条件节点视图对象 |
| `data.startForm.globalForm.linkageRules[].conditionTree[].id` | string (截断) | 否 | 节点 ID |
| `data.startForm.globalForm.linkageRules[].conditionTree[].ruleId` | string (截断) | 否 | 所属规则 ID |
| `data.startForm.globalForm.linkageRules[].conditionTree[].parentId` | string (截断) | 否 | 父节点 ID |
| `data.startForm.globalForm.linkageRules[].conditionTree[].nodeType` | string (截断) | 否 | 节点类型：AND / OR / CONDITION |
| `data.startForm.globalForm.linkageRules[].conditionTree[].triggerFieldId` | string (截断) | 否 | 触发字段 fieldId（仅 CONDITION 有效） |
| `data.startForm.globalForm.linkageRules[].conditionTree[].triggerCondition` | string (截断) | 否 | 条件运算符（EQ/NE/GT/LT/GE/LE/IN/NOT_IN/EMPTY/NOT_EMPTY/REGEX） |
| `data.startForm.globalForm.linkageRules[].conditionTree[].triggerValue` | unknown (截断) | 否 | 触发值（仅 CONDITION 有效） |
| `data.startForm.globalForm.linkageRules[].conditionTree[].sortOrder` | integer/int32 (截断) | 否 | 排序 |
| `data.startForm.globalForm.linkageRules[].conditionTree[].children` | array (截断) | 否 | 子节点列表（AND / OR 逻辑节点） |
| `data.startForm.globalForm.formInstanceId` | string | 否 | 关联表单实例 ID（实例详情回填时有值） |
| `data.nextUserTaskInfos` | NextUserTaskInfoVO[] | 否 | 下一跳用户任务候选信息 |
| `data.nextUserTaskInfos[]` | NextUserTaskInfoVO | 否 | 下一个用户任务节点信息 |
| `data.nextUserTaskInfos[].type` | integer/int32 | 否 | 审批类型编码（0~9） |
| `data.nextUserTaskInfos[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.nextUserTaskInfos[].nodeName` | string | 否 | 节点名称 |
| `data.nextUserTaskInfos[].candidateUsers` | UserSelectorVO[] | 否 | 可选候选人列表（仅 CHOOSE / CHOOSE_COUNTERSIGN / CHOOSE_OR_SIGN 类型有值） |
| `data.nextUserTaskInfos[].candidateUsers[]` | UserSelectorVO | 否 | 人员选择器视图对象 |
| `data.nextUserTaskInfos[].candidateUsers[].id` | integer/int32 | 否 | 用户 ID |
| `data.nextUserTaskInfos[].candidateUsers[].username` | string | 否 | 用户名 |
| `data.nextUserTaskInfos[].candidateUsers[].nickname` | string | 否 | 用户昵称 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "processKey": "",
    "processCategory": "",
    "processName": "",
    "processDescription": "",
    "version": "",
    "status": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "deletable": true,
    "startForm": {
      "nodeForm": {
        "id": "",
        "name": "",
        "description": "",
        "version": "",
        "status": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "fields": [
          {
            "id": "",
            "fieldId": "",
            "groupId": "",
            "title": "",
            "type": "INPUT",
            "required": "",
            "defaultValue": {},
            "placeholder": "",
            "options": [
              {
                "label": "",
                "value": "",
                "visible": true,
                "children": []
              }
            ],
            "optionSource": {
              "type": "",
              "url": "",
              "method": "",
              "params": {},
              "mapping": {
                "listPath": "",
                "labelPath": "",
                "valuePath": "",
                "childrenPath": ""
              }
            },
            "minLength": 0,
            "maxLength": 0,
            "min": 0,
            "max": 0,
            "pattern": "",
            "patternTips": "",
            "span": 0,
            "sort": 0,
            "columns": [
              {
                "key": "",
                "title": ""
              }
            ],
            "props": {},
            "visible": true,
            "permission": "",
            "value": {}
          }
        ],
        "groups": [
          {
            "id": "",
            "name": "",
            "description": "",
            "sort": 0,
            "collapsed": "",
            "fields": [
              {
                "id": "",
                "fieldId": "",
                "groupId": "",
                "title": "",
                "type": "INPUT",
                "required": "",
                "defaultValue": {},
                "placeholder": "",
                "options": [
                  {
                    "label": "",
                    "value": "",
                    "visible": true,
                    "children": []
                  }
                ],
                "optionSource": {
                  "type": "",
                  "url": "",
                  "method": "",
                  "params": {},
                  "mapping": {
                    "listPath": "",
                    "labelPath": "",
                    "valuePath": "",
                    "childrenPath": ""
                  }
                },
                "minLength": 0,
                "maxLength": 0,
                "min": 0,
                "max": 0,
                "pattern": "",
                "patternTips": "",
                "span": 0,
                "sort": 0,
                "columns": [
                  {
                    "key": "",
                    "title": ""
                  }
                ],
                "props": {},
                "visible": true,
                "permission": "",
                "value": {}
              }
            ]
          }
        ],
        "linkageRules": [
          {
            "id": "",
            "name": "",
            "targetFieldId": "",
            "actionType": "SHOW",
            "actionValue": {},
            "enable": true,
            "sortOrder": 0,
            "conditionTree": [
              {
                "id": "",
                "ruleId": "",
                "parentId": "",
                "nodeType": "",
                "triggerFieldId": "",
                "triggerCondition": "",
                "triggerValue": {},
                "sortOrder": 0,
                "children": []
              }
            ]
          }
        ],
        "formInstanceId": ""
      },
      "globalForm": {
        "id": "",
        "name": "",
        "description": "",
        "version": "",
        "status": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "fields": [
          {
            "id": "",
            "fieldId": "",
            "groupId": "",
            "title": "",
            "type": "INPUT",
            "required": "",
            "defaultValue": {},
            "placeholder": "",
            "options": [
              {
                "label": "",
                "value": "",
                "visible": true,
                "children": []
              }
            ],
            "optionSource": {
              "type": "",
              "url": "",
              "method": "",
              "params": {},
              "mapping": {
                "listPath": "",
                "labelPath": "",
                "valuePath": "",
                "childrenPath": ""
              }
            },
            "minLength": 0,
            "maxLength": 0,
            "min": 0,
            "max": 0,
            "pattern": "",
            "patternTips": "",
            "span": 0,
            "sort": 0,
            "columns": [
              {
                "key": "",
                "title": ""
              }
            ],
            "props": {},
            "visible": true,
            "permission": "",
            "value": {}
          }
        ],
        "groups": [
          {
            "id": "",
            "name": "",
            "description": "",
            "sort": 0,
            "collapsed": "",
            "fields": [
              {
                "id": "",
                "fieldId": "",
                "groupId": "",
                "title": "",
                "type": "INPUT",
                "required": "",
                "defaultValue": {},
                "placeholder": "",
                "options": [
                  {
                    "label": "",
                    "value": "",
                    "visible": true,
                    "children": []
                  }
                ],
                "optionSource": {
                  "type": "",
                  "url": "",
                  "method": "",
                  "params": {},
                  "mapping": {
                    "listPath": "",
                    "labelPath": "",
                    "valuePath": "",
                    "childrenPath": ""
                  }
                },
                "minLength": 0,
                "maxLength": 0,
                "min": 0,
                "max": 0,
                "pattern": "",
                "patternTips": "",
                "span": 0,
                "sort": 0,
                "columns": [
                  {
                    "key": "",
                    "title": ""
                  }
                ],
                "props": {},
                "visible": true,
                "permission": "",
                "value": {}
              }
            ]
          }
        ],
        "linkageRules": [
          {
            "id": "",
            "name": "",
            "targetFieldId": "",
            "actionType": "SHOW",
            "actionValue": {},
            "enable": true,
            "sortOrder": 0,
            "conditionTree": [
              {
                "id": "",
                "ruleId": "",
                "parentId": "",
                "nodeType": "",
                "triggerFieldId": "",
                "triggerCondition": "",
                "triggerValue": {},
                "sortOrder": 0,
                "children": []
              }
            ]
          }
        ],
        "formInstanceId": ""
      }
    },
    "nextUserTaskInfos": [
      {
        "type": 0,
        "nodeId": "",
        "nodeName": "",
        "candidateUsers": [
          {
            "id": 0,
            "username": "",
            "nickname": ""
          }
        ]
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询流程定义详情

**GET** `/processDefinition/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 流程定义 ID |
| `version` | query | string | 否 | 版本号（可选；留空时已发布读当前版本，草稿/停用读 DRAFT） |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `version`

**类型:** `string`

##### 请求示例

```

```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessDefinitionDetailVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessDefinitionDetailVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessDefinitionDetailVO | 否 | 响应数据 流程定义详情信息 |
| `data.id` | integer/int32 | 否 | 流程定义 ID |
| `data.processKey` | string | 否 | Flowable 流程定义 Key |
| `data.processCategory` | string | 否 | 流程分类编码 |
| `data.processName` | string | 否 | 流程定义名称 |
| `data.processDescription` | string | 否 | 流程描述 |
| `data.version` | string | 否 | 当前版本（DRAFT / 1 / 2 ...） |
| `data.status` | string | 否 | 状态：0-草稿 / 1-已发布 / -1-已停用 |
| `data.createBy` | string | 否 | 创建人用户 ID |
| `data.createByName` | string | 否 | 创建人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.deletable` | boolean | 否 | 是否可删除（仅从未发布过的草稿可删除） |
| `data.xmlStr` | string | 否 | BPMN XML 内容 |
| `data.rawData` | RawData | 否 | 流程画布数据 流程设计器画布数据 |
| `data.rawData.nodes` | DesignerNode[] | 否 | 节点列表 |
| `data.rawData.nodes[]` | DesignerNode | 否 | 流程画布节点 |
| `data.rawData.nodes[].id` | string | 否 | 节点 ID |
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / exclusiveGateway / parallelGateway / inclusiveGateway） |
| `data.rawData.nodes[].position` | DesignerPosition | 否 | 节点坐标 |
| `data.rawData.nodes[].position.x` | number/double | 否 | X 坐标 |
| `data.rawData.nodes[].position.y` | number/double | 否 | Y 坐标 |
| `data.rawData.nodes[].data` | object | 否 | 节点业务配置数据 |
| `data.rawData.nodes[].data.*` | unknown | 否 |  |
| `data.rawData.edges` | DesignerEdge[] | 否 | 连线列表 |
| `data.rawData.edges[]` | DesignerEdge | 否 | 流程画布连线 |
| `data.rawData.edges[].id` | string | 否 | 连线 ID |
| `data.rawData.edges[].source` | string | 否 | 源节点 ID |
| `data.rawData.edges[].target` | string | 否 | 目标节点 ID |
| `data.rawData.edges[].sourceHandle` | string | 否 | 源节点连接锚点 ID（如网关多分支出口锚点） |
| `data.rawData.edges[].targetHandle` | string | 否 | 目标节点连接锚点 ID |
| `data.rawData.edges[].label` | string | 否 | 连线展示标签 |
| `data.rawData.edges[].data` | object | 否 | 连线业务数据（条件表达式、规则树、默认分支等） |
| `data.rawData.edges[].data.*` | unknown | 否 |  |
| `data.globalFormBinding` | ProcessDefinitionFormVO | 否 | 全局表单绑定 流程定义表单绑定 |
| `data.globalFormBinding.id` | string | 否 | 绑定记录 ID |
| `data.globalFormBinding.formId` | string | 否 | 表单 ID |
| `data.globalFormBinding.formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.globalFormBinding.bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.globalFormBinding.nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.globalFormBinding.inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFormBindings` | ProcessDefinitionFormVO[] | 否 | 节点表单绑定列表 |
| `data.nodeFormBindings[]` | ProcessDefinitionFormVO | 否 | 流程定义表单绑定 |
| `data.nodeFormBindings[].id` | string | 否 | 绑定记录 ID |
| `data.nodeFormBindings[].formId` | string | 否 | 表单 ID |
| `data.nodeFormBindings[].formVersion` | string | 否 | 绑定的表单版本号（快照锁定） |
| `data.nodeFormBindings[].bindType` | string | 否 | 绑定类型：GLOBAL-全局默认 / NODE-节点绑定 |
| `data.nodeFormBindings[].nodeId` | string | 否 | BPMN 节点 ID（GLOBAL 时为空） |
| `data.nodeFormBindings[].inheritMainForm` | string | 否 | 节点是否继承主表单字段：0-否 / 1-是 |
| `data.nodeFieldPermissions` | ProcessNodeFieldPermissionVO[] | 否 | 节点字段权限列表 |
| `data.nodeFieldPermissions[]` | ProcessNodeFieldPermissionVO | 否 | 流程节点字段权限 |
| `data.nodeFieldPermissions[].id` | string | 否 | 权限记录 ID |
| `data.nodeFieldPermissions[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.nodeFieldPermissions[].fieldKey` | string | 否 | 字段标识（对应表单字段 key） |
| `data.nodeFieldPermissions[].permission` | string | 否 | 权限：VISIBLE / READONLY / HIDDEN / REQUIRED |
| `data.gatewayConditions` | ProcessGatewayConditionVO[] | 否 | 网关条件配置列表 |
| `data.gatewayConditions[]` | ProcessGatewayConditionVO | 否 | 流程网关条件配置 |
| `data.gatewayConditions[].id` | string | 否 | 条件配置 ID |
| `data.gatewayConditions[].sequenceFlowId` | string | 否 | BPMN sequenceFlow ID |
| `data.gatewayConditions[].sourceNodeId` | string | 否 | 源网关节点 ID |
| `data.gatewayConditions[].targetNodeId` | string | 否 | 目标节点 ID |
| `data.gatewayConditions[].conditionType` | string | 否 | 条件类型：NATIVE / CUSTOM |
| `data.gatewayConditions[].isDefault` | boolean | 否 | 是否为默认走向 |
| `data.gatewayConditions[].nativeExpression` | string | 否 | NATIVE 模式下的 JUEL 表达式 |
| `data.gatewayConditions[].ruleTree` | ProcessGatewayConditionNodeVO[] | 否 | CUSTOM 模式下的规则树 |
| `data.gatewayConditions[].ruleTree[]` | ProcessGatewayConditionNodeVO | 否 | 网关条件规则树节点 |
| `data.gatewayConditions[].ruleTree[].id` | string | 否 | 节点 ID |
| `data.gatewayConditions[].ruleTree[].parentId` | string | 否 | 父节点 ID（根节点为 null） |
| `data.gatewayConditions[].ruleTree[].nodeType` | string | 否 | 节点类型：AND / OR / CONDITION |
| `data.gatewayConditions[].ruleTree[].category` | string | 否 | 取值来源分类：FORM_FIELD / PROCESS_VARIABLE |
| `data.gatewayConditions[].ruleTree[].fieldKey` | string | 否 | 字段标识（表单 fieldId 或流程变量名） |
| `data.gatewayConditions[].ruleTree[].operator` | string | 否 | 运算符：EQ / NE / GT / LT / GE / LE / IN / NOT_IN / EMPTY / NOT_EMPTY / REGEX |
| `data.gatewayConditions[].ruleTree[].value` | unknown | 否 | 比较目标值 |
| `data.gatewayConditions[].ruleTree[].sort` | integer/int32 | 否 | 同级排序 |
| `data.gatewayConditions[].ruleTree[].children` | ProcessGatewayConditionNodeVO[] | 否 | 子节点列表 |
| `data.gatewayConditions[].ruleTree[].children[]` | ProcessGatewayConditionNodeVO (循环引用) | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "processKey": "",
    "processCategory": "",
    "processName": "",
    "processDescription": "",
    "version": "",
    "status": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "deletable": true,
    "xmlStr": "",
    "rawData": {
      "nodes": [
        {
          "id": "",
          "type": "",
          "position": {
            "x": 0,
            "y": 0
          },
          "data": {}
        }
      ],
      "edges": [
        {
          "id": "",
          "source": "",
          "target": "",
          "sourceHandle": "",
          "targetHandle": "",
          "label": "",
          "data": {}
        }
      ]
    },
    "globalFormBinding": {
      "id": "",
      "formId": "",
      "formVersion": "",
      "bindType": "",
      "nodeId": "",
      "inheritMainForm": ""
    },
    "nodeFormBindings": [
      {
        "id": "",
        "formId": "",
        "formVersion": "",
        "bindType": "",
        "nodeId": "",
        "inheritMainForm": ""
      }
    ],
    "nodeFieldPermissions": [
      {
        "id": "",
        "nodeId": "",
        "fieldKey": "",
        "permission": ""
      }
    ],
    "gatewayConditions": [
      {
        "id": "",
        "sequenceFlowId": "",
        "sourceNodeId": "",
        "targetNodeId": "",
        "conditionType": "",
        "isDefault": true,
        "nativeExpression": "",
        "ruleTree": [
          {
            "id": "",
            "parentId": "",
            "nodeType": "",
            "category": "FORM_FIELD",
            "fieldKey": "",
            "operator": "",
            "value": {},
            "sort": 0,
            "children": []
          }
        ]
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询已发布可发起的流程定义列表

**GET** `/processDefinition/deployList`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `processCategory` | query | string | 否 | 流程分类编码（可选） |

#### 请求参数 `processCategory`

**类型:** `string`

##### 请求示例

```

```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListProcessDefinitionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListProcessDefinitionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessDefinitionVO[] | 否 | 响应数据 |
| `data[]` | ProcessDefinitionVO | 否 | 流程定义摘要信息 |
| `data[].id` | integer/int32 | 否 | 流程定义 ID |
| `data[].processKey` | string | 否 | Flowable 流程定义 Key |
| `data[].processCategory` | string | 否 | 流程分类编码 |
| `data[].processName` | string | 否 | 流程定义名称 |
| `data[].processDescription` | string | 否 | 流程描述 |
| `data[].version` | string | 否 | 当前版本（DRAFT / 1 / 2 ...） |
| `data[].status` | string | 否 | 状态：0-草稿 / 1-已发布 / -1-已停用 |
| `data[].createBy` | string | 否 | 创建人用户 ID |
| `data[].createByName` | string | 否 | 创建人昵称 |
| `data[].createTime` | string | 否 | 创建时间 |
| `data[].updateTime` | string | 否 | 更新时间 |
| `data[].deletable` | boolean | 否 | 是否可删除（仅从未发布过的草稿可删除） |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "id": 0,
      "processKey": "",
      "processCategory": "",
      "processName": "",
      "processDescription": "",
      "version": "",
      "status": "",
      "createBy": "",
      "createByName": "",
      "createTime": "2025-01-01 12:00:00",
      "updateTime": "2025-01-01 12:00:00",
      "deletable": true
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询可选的 ServiceTask 委托表达式列表

**GET** `/processDefinition/delegateExpressions`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListSelectOption |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListSelectOption`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | SelectOption[] | 否 | 响应数据 |
| `data[]` | SelectOption | 否 | 通用下拉选择器选项 |
| `data[].key` | unknown | 否 | 选项值（ID/编码） |
| `data[].value` | string | 否 | 选项显示文本 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "key": {},
      "value": ""
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

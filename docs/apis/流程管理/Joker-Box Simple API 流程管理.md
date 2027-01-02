# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 流程任务管理
待办/待认领/待重提任务分页、角标统计与认领/通过/拒绝/驳回接口

## 转办任务给目标审批人

**POST** `/processTask/transfer`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskTransferDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |
| `targetUserId` | integer/int32 | 是 | 转办目标用户 ID |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "targetUserId": 0,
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

## 受托人回复委派并归还原委派人

**POST** `/processTask/resolveDelegate`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskResolveDelegateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |
| `globalFormData` | object | 否 | 受托人补充修改的全局表单数据（可选，字段权限跟随当前节点） |
| `globalFormData.*` | unknown | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "taskId": "a",
  "remark": "",
  "globalFormData": {}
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

## 拒绝任务并终止流程

**POST** `/processTask/reject`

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

## 审批通过任务（含申请中心驳回重提）

**POST** `/processTask/pass`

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

## 委派任务给目标受托人

**POST** `/processTask/delegate`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskDelegateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |
| `targetUserId` | integer/int32 | 是 | 委派目标用户 ID |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "targetUserId": 0,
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

## 任务办理页手动抄送（含申请中心驳回重提页，不改变任务状态与表单数据）

**POST** `/processTask/copy`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskCopyDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |
| `targetUserIds` | integer/int32[] | 是 | 抄送目标用户 ID 列表（至少包含 1 名用户） |
| `targetUserIds[]` | integer/int32 | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "targetUserIds": [
    0
  ],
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

## 认领待办任务

**POST** `/processTask/claim`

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

**POST** `/processTask/back`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskBackDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |
| `targetNodeId` | string | 否 | 目标回退节点 ID（仅节点配置为 choose 自选模式时必填） |
| `returnStrategy` | string | 否 | 重提后流转策略：normal / direct_return（仅节点配置为 choose_on_back 动态选择模式时必填） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "taskId": "a",
  "remark": "",
  "targetNodeId": "",
  "returnStrategy": ""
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

## 审批中心·待审批/待认领/我委派的任务分页（todo / to_claim / delegated）

**POST** `/processTask/approval/page`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ApprovalTaskQueryDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `processCategory` | string | 是 | 流程分类编码（default / oa，必填） |
| `processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `processStatus` | string | 否 | 流程状态（0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起） |
| `startTime` | string | 否 | 创建时间起始（yyyy-MM-dd HH:mm:ss） |
| `endTime` | string | 否 | 创建时间结束（yyyy-MM-dd HH:mm:ss） |
| `tab` | string | 否 | 任务视角：todo-待审批 / to_claim-待认领 / delegated-我委派的（缺省 todo） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "processCategory": "default",
  "size": 10,
  "current": 1,
  "search": "",
  "processDefinitionId": 0,
  "processStatus": "",
  "startTime": "",
  "endTime": "",
  "tab": "todo"
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultProcessTaskVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultProcessTaskVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultProcessTaskVO | 否 | 响应数据 分页响应结果 |
| `data.records` | ProcessTaskVO[] | 否 | 当前页数据列表 |
| `data.records[]` | ProcessTaskVO | 否 | 流程运行时任务信息 |
| `data.records[].taskId` | string | 否 | Flowable 运行时任务 ID（表格唯一键） |
| `data.records[].taskName` | string | 否 | 当前任务节点名称 |
| `data.records[].taskDefinitionKey` | string | 否 | 当前任务 BPMN 节点 Key |
| `data.records[].taskCreateTime` | string | 否 | 任务到达时间 |
| `data.records[].delegationState` | string | 否 | 委派状态（PENDING-待受托人回复 / RESOLVED-已回复归还） |
| `data.records[].owner` | string | 否 | 原委派人用户 ID |
| `data.records[].ownerName` | string | 否 | 原委派人昵称 |
| `data.records[].assignee` | string | 否 | 当前办理人/受托人用户 ID |
| `data.records[].assigneeName` | string | 否 | 当前办理人/受托人昵称 |
| `data.records[].addSignType` | string | 否 | 临时加签类型（before-前加签 / after-后加签；非临时加签任务为空） |
| `data.records[].addSignFromUserId` | string | 否 | 加签发起人用户 ID |
| `data.records[].addSignFromUserName` | string | 否 | 加签发起人昵称 |
| `data.records[].instanceId` | integer/int32 | 否 | 所属流程实例业务 ID |
| `data.records[].processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.records[].processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `data.records[].processDefinitionVersion` | string | 否 | 流程定义版本 |
| `data.records[].processDefinitionName` | string | 否 | 流程定义名称 |
| `data.records[].processCategory` | string | 否 | 流程分类编码 |
| `data.records[].processCategoryName` | string | 否 | 流程分类名称 |
| `data.records[].title` | string | 否 | 流程标题 |
| `data.records[].code` | string | 否 | 流程编号 |
| `data.records[].processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.records[].createBy` | string | 否 | 申请人用户 ID |
| `data.records[].createByName` | string | 否 | 申请人昵称 |
| `data.records[].createTime` | string | 否 | 流程创建时间 |
| `data.records[].updateTime` | string | 否 | 流程更新时间 |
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
        "taskId": "",
        "taskName": "",
        "taskDefinitionKey": "",
        "taskCreateTime": "2025-01-01 12:00:00",
        "delegationState": "",
        "owner": "",
        "ownerName": "",
        "assignee": "",
        "assigneeName": "",
        "addSignType": "",
        "addSignFromUserId": "",
        "addSignFromUserName": "",
        "instanceId": 0,
        "processInstanceId": "",
        "processDefinitionId": 0,
        "processDefinitionVersion": "",
        "processDefinitionName": "",
        "processCategory": "",
        "processCategoryName": "",
        "title": "",
        "code": "",
        "processStatus": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00"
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

## 申请中心·驳回待重提任务分页

**POST** `/processTask/application/page`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessQueryBaseDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `processCategory` | string | 是 | 流程分类编码（default / oa，必填） |
| `processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `processStatus` | string | 否 | 流程状态（0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起） |
| `startTime` | string | 否 | 创建时间起始（yyyy-MM-dd HH:mm:ss） |
| `endTime` | string | 否 | 创建时间结束（yyyy-MM-dd HH:mm:ss） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "processCategory": "default",
  "size": 10,
  "current": 1,
  "search": "",
  "processDefinitionId": 0,
  "processStatus": "",
  "startTime": "",
  "endTime": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultProcessTaskVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultProcessTaskVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultProcessTaskVO | 否 | 响应数据 分页响应结果 |
| `data.records` | ProcessTaskVO[] | 否 | 当前页数据列表 |
| `data.records[]` | ProcessTaskVO | 否 | 流程运行时任务信息 |
| `data.records[].taskId` | string | 否 | Flowable 运行时任务 ID（表格唯一键） |
| `data.records[].taskName` | string | 否 | 当前任务节点名称 |
| `data.records[].taskDefinitionKey` | string | 否 | 当前任务 BPMN 节点 Key |
| `data.records[].taskCreateTime` | string | 否 | 任务到达时间 |
| `data.records[].delegationState` | string | 否 | 委派状态（PENDING-待受托人回复 / RESOLVED-已回复归还） |
| `data.records[].owner` | string | 否 | 原委派人用户 ID |
| `data.records[].ownerName` | string | 否 | 原委派人昵称 |
| `data.records[].assignee` | string | 否 | 当前办理人/受托人用户 ID |
| `data.records[].assigneeName` | string | 否 | 当前办理人/受托人昵称 |
| `data.records[].addSignType` | string | 否 | 临时加签类型（before-前加签 / after-后加签；非临时加签任务为空） |
| `data.records[].addSignFromUserId` | string | 否 | 加签发起人用户 ID |
| `data.records[].addSignFromUserName` | string | 否 | 加签发起人昵称 |
| `data.records[].instanceId` | integer/int32 | 否 | 所属流程实例业务 ID |
| `data.records[].processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.records[].processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `data.records[].processDefinitionVersion` | string | 否 | 流程定义版本 |
| `data.records[].processDefinitionName` | string | 否 | 流程定义名称 |
| `data.records[].processCategory` | string | 否 | 流程分类编码 |
| `data.records[].processCategoryName` | string | 否 | 流程分类名称 |
| `data.records[].title` | string | 否 | 流程标题 |
| `data.records[].code` | string | 否 | 流程编号 |
| `data.records[].processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.records[].createBy` | string | 否 | 申请人用户 ID |
| `data.records[].createByName` | string | 否 | 申请人昵称 |
| `data.records[].createTime` | string | 否 | 流程创建时间 |
| `data.records[].updateTime` | string | 否 | 流程更新时间 |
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
        "taskId": "",
        "taskName": "",
        "taskDefinitionKey": "",
        "taskCreateTime": "2025-01-01 12:00:00",
        "delegationState": "",
        "owner": "",
        "ownerName": "",
        "assignee": "",
        "assigneeName": "",
        "addSignType": "",
        "addSignFromUserId": "",
        "addSignFromUserName": "",
        "instanceId": 0,
        "processInstanceId": "",
        "processDefinitionId": 0,
        "processDefinitionVersion": "",
        "processDefinitionName": "",
        "processCategory": "",
        "processCategoryName": "",
        "title": "",
        "code": "",
        "processStatus": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00"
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

## 任务办理页加签（支持前加签、后加签与多实例并加签）

**POST** `/processTask/addSign`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessTaskAddSignDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `taskId` | string | 是 | Flowable 任务 ID |
| `remark` | string | 否 | 审批意见/操作备注 |
| `addSignType` | string | 是 | 加签方式（before-前加签 / after-后加签 / parallel-并加签） |
| `targetUserIds` | integer/int32[] | 是 | 加签目标用户 ID 列表（前/后加签按此顺序依次审批，至少包含 1 名用户） |
| `targetUserIds[]` | integer/int32 | 否 |  |
| `globalFormData` | object | 否 | 全局表单数据（可选，后加签场景可同步保存已填写的表单值） |
| `globalFormData.*` | unknown | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "addSignType": "before",
  "targetUserIds": [
    0
  ],
  "taskId": "a",
  "remark": "",
  "globalFormData": {}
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

## 查询任务驳回配置

**GET** `/processTask/backConfig`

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
| `data.backReturnStrategy` | string | 否 | 重提后流转策略：normal / direct_return / choose_on_back |
| `data.backGatewayGuard` | boolean | 否 | 是否开启直返网关防绕过 |
| `data.backParallelPolicy` | string | 否 | 并行分支退回粒度：collapse_all / current_branch_only / forbid_in_parallel |
| `data.backBlockedReason` | string | 否 | 当前无法执行驳回时的受阻原因（非空时前端置灰按钮并展示提示） |
| `data.resolvedBackTarget` | BackTargetNodeVO | 否 | 预计退回目标节点（prev / specific 且未受阻时返回，供确认弹窗提示） 可驳回目标节点 |
| `data.resolvedBackTarget.nodeId` | string | 否 | BPMN 节点 ID |
| `data.resolvedBackTarget.nodeName` | string | 否 | 节点名称 |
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
    "backReturnStrategy": "",
    "backGatewayGuard": true,
    "backParallelPolicy": "",
    "backBlockedReason": "",
    "resolvedBackTarget": {
      "nodeId": "",
      "nodeName": ""
    },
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

**GET** `/processTask/availableBackTargets`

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

## 审批中心·Tab 角标计数（待审批 / 待认领 / 我委派的 / 未读抄送）

**GET** `/processTask/approval/counts`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `processCategory` | query | string | 是 | 流程分类编码（default / oa，必填） |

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
| 200 | OK | HttpResultApprovalTaskCountsVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultApprovalTaskCountsVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ApprovalTaskCountsVO | 否 | 响应数据 审批中心 Tab 角标计数 |
| `data.todo` | integer/int64 | 否 | 待审批任务数 |
| `data.toClaim` | integer/int64 | 否 | 待认领任务数 |
| `data.delegated` | integer/int64 | 否 | 我委派的待回复任务数 |
| `data.unreadCc` | integer/int64 | 否 | 未读抄送数 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "todo": 0,
    "toClaim": 0,
    "delegated": 0,
    "unreadCc": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 弹窗懒加载转办/委派/抄送/加签候选人列表（仅 candidate_pool / specified 范围）

**GET** `/processTask/actionCandidates`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `taskId` | query | string | 是 | Flowable 任务 ID |
| `action` | query | string | 是 | 操作类型（transfer / delegate / copy / add_sign） |

#### 请求参数 `taskId`

**类型:** `string`

##### 请求示例

```

```

#### 请求参数 `action`

**类型:** `string`

##### 请求示例

```

```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListUserSelectorVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListUserSelectorVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | UserSelectorVO[] | 否 | 响应数据 |
| `data[]` | UserSelectorVO | 否 | 人员选择器视图对象 |
| `data[].id` | integer/int32 | 否 | 用户 ID |
| `data[].username` | string | 否 | 用户名 |
| `data[].nickname` | string | 否 | 用户昵称 |
| `data[].orgIds` | integer/int32[] | 否 | 所属机构 ID 列表 |
| `data[].orgIds[]` | integer/int32 | 否 |  |
| `data[].orgNames` | string[] | 否 | 所属机构完整路径名称列表 |
| `data[].orgNames[]` | string | 否 |  |
| `data[].deleted` | boolean | 否 | 是否已删除（兜底回显标记） |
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
      "username": "",
      "nickname": "",
      "orgIds": [
        0
      ],
      "orgNames": [
        ""
      ],
      "deleted": true
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# 流程定义管理
流程设计、版本发布、停用回滚与发起配置接口

## 画布发布预校验（只读不落库，返回全量错误与风险警告）

**POST** `/processDefinition/validate`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessDefinitionValidateDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 否 | 流程定义 ID（可选，新建未保存草稿时可不传） |
| `processName` | string | 否 | 流程定义名称 |
| `processCategory` | string | 否 | 流程分类编码（default / oa） |
| `processDescription` | string | 否 | 流程描述 |
| `rawData` | RawData | 否 | 流程设计器画布数据 |
| `rawData.nodes` | DesignerNode[] | 否 | 节点列表 |
| `rawData.nodes[]` | DesignerNode | 否 | 流程画布节点 |
| `rawData.nodes[].id` | string | 否 | 节点 ID |
| `rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / ccNode / exclusiveGateway / parallelGateway / inclusiveGateway） |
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
  "processName": "",
  "processCategory": "",
  "processDescription": "",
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
    "formId": "",
    "formVersion": ""
  }
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultProcessValidationResultVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultProcessValidationResultVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ProcessValidationResultVO | 否 | 响应数据 流程定义发布预校验结果 |
| `data.valid` | boolean | 否 | 是否可发布（errors 为空时为 true，warnings 不阻断发布） |
| `data.errors` | ProcessValidationIssueVO[] | 否 | 阻断发布的错误列表 |
| `data.errors[]` | ProcessValidationIssueVO | 否 | 流程定义校验问题项 |
| `data.errors[].scope` | string | 否 | 归属层级（GLOBAL / NODE / EDGE） |
| `data.errors[].targetId` | string | 否 | 画布节点 ID 或连线 ID（GLOBAL 时为 null） |
| `data.errors[].targetName` | string | 否 | 节点或连线显示名称 |
| `data.errors[].field` | string | 否 | 出错配置项键名 |
| `data.errors[].message` | string | 否 | 面向用户的中文说明 |
| `data.warnings` | ProcessValidationIssueVO[] | 否 | 非阻断风险提醒列表 |
| `data.warnings[]` | ProcessValidationIssueVO | 否 | 流程定义校验问题项 |
| `data.warnings[].scope` | string | 否 | 归属层级（GLOBAL / NODE / EDGE） |
| `data.warnings[].targetId` | string | 否 | 画布节点 ID 或连线 ID（GLOBAL 时为 null） |
| `data.warnings[].targetName` | string | 否 | 节点或连线显示名称 |
| `data.warnings[].field` | string | 否 | 出错配置项键名 |
| `data.warnings[].message` | string | 否 | 面向用户的中文说明 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "valid": true,
    "errors": [
      {
        "scope": "",
        "targetId": "",
        "targetName": "",
        "field": "",
        "message": ""
      }
    ],
    "warnings": [
      {
        "scope": "",
        "targetId": "",
        "targetName": "",
        "field": "",
        "message": ""
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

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
| `rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / ccNode / exclusiveGateway / parallelGateway / inclusiveGateway） |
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
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / ccNode / exclusiveGateway / parallelGateway / inclusiveGateway） |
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
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / ccNode / exclusiveGateway / parallelGateway / inclusiveGateway） |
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

## 画布选人策略组实时预览（纯静态求值，返回命中总数、各组命中数、排除数与前 50 名人员）

**POST** `/processDefinition/previewCandidatePool`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CandidatePoolPreviewDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `groups` | RuleGroupDTO[] | 是 | 策略组列表（组间取保序并集） |
| `groups[]` | RuleGroupDTO | 否 | 策略组（组内规则条目取交集） |
| `groups[].rules` | RuleItemDTO[] | 是 | 组内规则条目列表（条目间取交集） |
| `groups[].rules[]` | RuleItemDTO | 否 | 选人规则条目（单条内目标 ID 取并集） |
| `groups[].rules[].type` | string | 是 | 规则维度类型（user / role / dept / group[预留]） |
| `groups[].rules[].ids` | integer/int32[] | 是 | 目标正整数 ID 列表 |
| `groups[].rules[].ids[]` | integer/int32 | 否 |  |
| `groups[].rules[].includeSubDept` | boolean | 否 | 是否包含下级子孙部门（仅 type=dept 时生效，默认 false） |
| `excludes` | RuleItemDTO[] | 否 | 顶层平铺排除规则列表（可选，条目间并集后做人级集合差集） |
| `excludes[]` | RuleItemDTO | 否 | 选人规则条目（单条内目标 ID 取并集） |
| `excludes[].type` | string | 是 | 规则维度类型（user / role / dept / group[预留]） |
| `excludes[].ids` | integer/int32[] | 是 | 目标正整数 ID 列表 |
| `excludes[].ids[]` | integer/int32 | 否 |  |
| `excludes[].includeSubDept` | boolean | 否 | 是否包含下级子孙部门（仅 type=dept 时生效，默认 false） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "groups": [
    {
      "rules": [
        {
          "ids": [
            0
          ],
          "type": "dept",
          "includeSubDept": true
        }
      ]
    }
  ],
  "excludes": [
    {
      "ids": [
        0
      ],
      "type": "dept",
      "includeSubDept": true
    }
  ]
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCandidatePoolPreviewVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCandidatePoolPreviewVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CandidatePoolPreviewVO | 否 | 响应数据 选人策略组实时预览结果 |
| `data.total` | integer/int32 | 否 | 排除后最终命中的活跃用户总人数 |
| `data.groupCounts` | integer/int32[] | 否 | 各策略组各自交集命中人数数组（与入参 groups 下标一一对应） |
| `data.groupCounts[]` | integer/int32 | 否 |  |
| `data.excludedCount` | integer/int32 | 否 | 排除条件实际从主体并集中过滤掉的人数 |
| `data.truncated` | boolean | 否 | 人员列表是否因超过预览上限(50人)而被截断 |
| `data.users` | UserSelectorVO[] | 否 | 按最终顺序返回的前 50 名命中用户明细 |
| `data.users[]` | UserSelectorVO | 否 | 人员选择器视图对象 |
| `data.users[].id` | integer/int32 | 否 | 用户 ID |
| `data.users[].username` | string | 否 | 用户名 |
| `data.users[].nickname` | string | 否 | 用户昵称 |
| `data.users[].orgIds` | integer/int32[] | 否 | 所属机构 ID 列表 |
| `data.users[].orgIds[]` | integer/int32 | 否 |  |
| `data.users[].orgNames` | string[] | 否 | 所属机构完整路径名称列表 |
| `data.users[].orgNames[]` | string | 否 |  |
| `data.users[].deleted` | boolean | 否 | 是否已删除（兜底回显标记） |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "total": 0,
    "groupCounts": [
      0
    ],
    "excludedCount": 0,
    "truncated": true,
    "users": [
      {
        "id": 0,
        "username": "",
        "nickname": "",
        "orgIds": [
          0
        ],
        "orgNames": [
          ""
        ],
        "deleted": true
      }
    ]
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
| `publishRemark` | query | string | 否 | 版本发布说明（可选） |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `publishRemark`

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
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / ccNode / exclusiveGateway / parallelGateway / inclusiveGateway） |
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
| `rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / ccNode / exclusiveGateway / parallelGateway / inclusiveGateway） |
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
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / ccNode / exclusiveGateway / parallelGateway / inclusiveGateway） |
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
| `data[].id` | string | 否 | 版本主键 ID |
| `data[].processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `data[].version` | string | 否 | 版本标识（1 / 2 / 3 ...） |
| `data[].versionNum` | integer/int32 | 否 | 数字版本号 |
| `data[].flowableDeploymentId` | string | 否 | Flowable 部署 ID |
| `data[].flowableProcDefId` | string | 否 | Flowable 流程定义 ID |
| `data[].publishRemark` | string | 否 | 版本发布说明/变更备注 |
| `data[].createBy` | string | 否 | 发布人用户 ID |
| `data[].createByName` | string | 否 | 发布人昵称 |
| `data[].createTime` | string | 否 | 发布时间 |
| `data[].updateTime` | string | 否 | 更新时间 |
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
      "versionNum": 0,
      "flowableDeploymentId": "",
      "flowableProcDefId": "",
      "publishRemark": "",
      "createBy": "",
      "createByName": "",
      "createTime": "2025-01-01 12:00:00",
      "updateTime": "2025-01-01 12:00:00"
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 获取流程发起页表单、候选审批人与发起抄送配置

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
| `data.startForm.globalForm.fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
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
| `data.startForm.globalForm.fields[].displayValue` | unknown | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.startForm.globalForm.fields[].displaySummary` | string | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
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
| `data.startForm.globalForm.groups[].fields[].customType` | string (截断) | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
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
| `data.startForm.globalForm.groups[].fields[].displayValue` | unknown (截断) | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.startForm.globalForm.groups[].fields[].displaySummary` | string (截断) | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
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
| `data.nextUserTaskInfos[].assigneeStrategy` | string | 否 | 审批人分配策略编码（applicant_self / specified / random / prev_choose） |
| `data.nextUserTaskInfos[].approvalMode` | string | 否 | 审批办理模式编码（single / claim / countersign / sequential_countersign / or_sign） |
| `data.nextUserTaskInfos[].chooseSelectable` | boolean | 否 | 当前办理页是否需要展示下一跳选人框 |
| `data.nextUserTaskInfos[].chooseRequired` | boolean | 否 | 当前操作人本次提交是否必须选择至少 1 名审批人 |
| `data.nextUserTaskInfos[].chooseMultiple` | boolean | 否 | 选人时是否允许多选（true 多选，false 单选） |
| `data.nextUserTaskInfos[].chooseMultiPolicy` | string | 否 | 多前置审批人指定聚合策略（last-终签人决定 / union-全员汇总取并集） |
| `data.nextUserTaskInfos[].accumulatedCandidateUserIds` | integer/int32[] | 否 | union 模式下当前节点本轮前序审批人已提名的用户 ID 列表 |
| `data.nextUserTaskInfos[].accumulatedCandidateUserIds[]` | integer/int32 | 否 |  |
| `data.nextUserTaskInfos[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.nextUserTaskInfos[].nodeName` | string | 否 | 节点名称 |
| `data.nextUserTaskInfos[].candidateUsers` | UserSelectorVO[] | 否 | 可选候选人列表（仅 chooseSelectable=true 时有值） |
| `data.nextUserTaskInfos[].candidateUsers[]` | UserSelectorVO | 否 | 人员选择器视图对象 |
| `data.nextUserTaskInfos[].candidateUsers[].id` | integer/int32 | 否 | 用户 ID |
| `data.nextUserTaskInfos[].candidateUsers[].username` | string | 否 | 用户名 |
| `data.nextUserTaskInfos[].candidateUsers[].nickname` | string | 否 | 用户昵称 |
| `data.nextUserTaskInfos[].candidateUsers[].orgIds` | integer/int32[] | 否 | 所属机构 ID 列表 |
| `data.nextUserTaskInfos[].candidateUsers[].orgIds[]` | integer/int32 | 否 |  |
| `data.nextUserTaskInfos[].candidateUsers[].orgNames` | string[] | 否 | 所属机构完整路径名称列表 |
| `data.nextUserTaskInfos[].candidateUsers[].orgNames[]` | string | 否 |  |
| `data.nextUserTaskInfos[].candidateUsers[].deleted` | boolean | 否 | 是否已删除（兜底回显标记） |
| `data.allowCopy` | boolean | 否 | 是否允许发起阶段手动抄送 |
| `data.copyScope` | string | 否 | 发起阶段抄送选人范围（all / same_org / specified，仅 allowCopy 为 true 时返回） |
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
            "customType": "",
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
            "value": {},
            "displayValue": {},
            "displaySummary": ""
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
                "customType": "",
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
                "value": {},
                "displayValue": {},
                "displaySummary": ""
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
        "assigneeStrategy": "",
        "approvalMode": "",
        "chooseSelectable": true,
        "chooseRequired": true,
        "chooseMultiple": true,
        "chooseMultiPolicy": "",
        "accumulatedCandidateUserIds": [
          0
        ],
        "nodeId": "",
        "nodeName": "",
        "candidateUsers": [
          {
            "id": 0,
            "username": "",
            "nickname": "",
            "orgIds": [
              0
            ],
            "orgNames": [
              ""
            ],
            "deleted": true
          }
        ]
      }
    ],
    "allowCopy": true,
    "copyScope": ""
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 弹窗懒加载发起阶段/草稿页手动抄送候选人（仅 specified 范围）

**GET** `/processDefinition/startCopyCandidates`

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
| 200 | OK | HttpResultListUserSelectorVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListUserSelectorVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | UserSelectorVO[] | 否 | 响应数据 |
| `data[]` | UserSelectorVO | 否 | 人员选择器视图对象 |
| `data[].id` | integer/int32 | 否 | 用户 ID |
| `data[].username` | string | 否 | 用户名 |
| `data[].nickname` | string | 否 | 用户昵称 |
| `data[].orgIds` | integer/int32[] | 否 | 所属机构 ID 列表 |
| `data[].orgIds[]` | integer/int32 | 否 |  |
| `data[].orgNames` | string[] | 否 | 所属机构完整路径名称列表 |
| `data[].orgNames[]` | string | 否 |  |
| `data[].deleted` | boolean | 否 | 是否已删除（兜底回显标记） |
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
      "username": "",
      "nickname": "",
      "orgIds": [
        0
      ],
      "orgNames": [
        ""
      ],
      "deleted": true
    }
  ],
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
| `data.rawData.nodes[].type` | string | 否 | 节点类型（startEvent / endEvent / userTask / serviceTask / ccNode / exclusiveGateway / parallelGateway / inclusiveGateway） |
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
| `processCategory` | query | string | 是 | 流程分类编码（default / oa，必填） |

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

# 流程实例管理
草稿暂存、流程发起、详情轨迹及流程实例级分页查询接口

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
| `ccUserIds` | integer/int32[] | 否 | 发起阶段自选抄送人 ID 列表（仅开始节点开启允许抄送时可用） |
| `ccUserIds[]` | integer/int32 | 否 |  |
| `ccRemark` | string | 否 | 发起阶段手动抄送附言（可选，最长 500 字） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "processDefinitionId": 0,
  "title": "",
  "globalFormData": {},
  "nodeCandidateUsersChoose": {},
  "ccUserIds": [
    0
  ],
  "ccRemark": ""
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
| `data.processCategory` | string | 否 | 流程分类编码 |
| `data.processCategoryName` | string | 否 | 流程分类名称 |
| `data.title` | string | 否 | 流程标题 |
| `data.code` | string | 否 | 流程编号 |
| `data.processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.createBy` | string | 否 | 申请人用户 ID |
| `data.createByName` | string | 否 | 申请人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.lastHandleTime` | string | 否 | 当前用户最后一次办理时间（仅审批中心我已办列表有值） |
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
    "processCategory": "",
    "processCategoryName": "",
    "title": "",
    "code": "",
    "processInstanceId": "",
    "processStatus": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "lastHandleTime": "2025-01-01 12:00:00"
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
| `data.processCategory` | string | 否 | 流程分类编码 |
| `data.processCategoryName` | string | 否 | 流程分类名称 |
| `data.title` | string | 否 | 流程标题 |
| `data.code` | string | 否 | 流程编号 |
| `data.processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.createBy` | string | 否 | 申请人用户 ID |
| `data.createByName` | string | 否 | 申请人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.lastHandleTime` | string | 否 | 当前用户最后一次办理时间（仅审批中心我已办列表有值） |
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
    "processCategory": "",
    "processCategoryName": "",
    "title": "",
    "code": "",
    "processInstanceId": "",
    "processStatus": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "lastHandleTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 审批中心·我已办流程分页

**POST** `/processInstance/approval/donePage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessQueryBaseDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `processCategory` | string | 是 | 流程分类编码（default / oa，必填） |
| `processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `processStatus` | string | 否 | 流程状态（0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起） |
| `startTime` | string | 否 | 创建时间起始（yyyy-MM-dd HH:mm:ss） |
| `endTime` | string | 否 | 创建时间结束（yyyy-MM-dd HH:mm:ss） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "processCategory": "default",
  "size": 10,
  "current": 1,
  "search": "",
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
| `data.records[].processCategory` | string | 否 | 流程分类编码 |
| `data.records[].processCategoryName` | string | 否 | 流程分类名称 |
| `data.records[].title` | string | 否 | 流程标题 |
| `data.records[].code` | string | 否 | 流程编号 |
| `data.records[].processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.records[].processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.records[].createBy` | string | 否 | 申请人用户 ID |
| `data.records[].createByName` | string | 否 | 申请人昵称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 更新时间 |
| `data.records[].lastHandleTime` | string | 否 | 当前用户最后一次办理时间（仅审批中心我已办列表有值） |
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
        "processCategory": "",
        "processCategoryName": "",
        "title": "",
        "code": "",
        "processInstanceId": "",
        "processStatus": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "lastHandleTime": "2025-01-01 12:00:00"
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

## 标记单条抄送已读（幂等）

**POST** `/processInstance/approval/ccRead`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessCcReadDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `instanceId` | integer/int32 | 是 | 流程实例业务 ID |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "instanceId": 0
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

## 按流程分类一键全部标记抄送已读

**POST** `/processInstance/approval/ccReadAll`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessCcReadAllDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `processCategory` | string | 是 | 流程分类编码（default / oa，必填） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "processCategory": "oa"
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

## 审批中心·抄送我的分页列表

**POST** `/processInstance/approval/ccPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProcessCcQueryDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `processCategory` | string | 是 | 流程分类编码（default / oa，必填） |
| `processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `processStatus` | string | 否 | 流程状态（0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起） |
| `startTime` | string | 否 | 创建时间起始（yyyy-MM-dd HH:mm:ss） |
| `endTime` | string | 否 | 创建时间结束（yyyy-MM-dd HH:mm:ss） |
| `readStatus` | string | 否 | 阅读状态筛选：0-未读 / 1-已读 / 留空-全部 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "processCategory": "default",
  "size": 10,
  "current": 1,
  "search": "",
  "processDefinitionId": 0,
  "processStatus": "",
  "startTime": "",
  "endTime": "",
  "readStatus": "0"
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultProcessCcVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultProcessCcVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultProcessCcVO | 否 | 响应数据 分页响应结果 |
| `data.records` | ProcessCcVO[] | 否 | 当前页数据列表 |
| `data.records[]` | ProcessCcVO | 否 | 流程抄送收件箱项 |
| `data.records[].ccId` | integer/int32 | 否 | 抄送记录 ID |
| `data.records[].instanceId` | integer/int32 | 否 | 流程实例业务 ID |
| `data.records[].processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.records[].processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `data.records[].processDefinitionVersion` | string | 否 | 流程定义版本 |
| `data.records[].processDefinitionName` | string | 否 | 流程定义名称 |
| `data.records[].processCategory` | string | 否 | 流程分类编码 |
| `data.records[].processCategoryName` | string | 否 | 流程分类名称 |
| `data.records[].title` | string | 否 | 流程标题 |
| `data.records[].code` | string | 否 | 流程编号 |
| `data.records[].processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.records[].createBy` | string | 否 | 申请人用户 ID |
| `data.records[].createByName` | string | 否 | 申请人昵称 |
| `data.records[].createTime` | string | 否 | 流程发起时间 |
| `data.records[].lastNodeId` | string | 否 | 最近一次触发抄送的节点 ID |
| `data.records[].lastNodeName` | string | 否 | 最近一次触发抄送的节点名称 |
| `data.records[].lastSourceType` | string | 否 | 最近一次抄送来源：AUTO-自动抄送节点 / MANUAL-手动抄送 |
| `data.records[].lastFromUserId` | string | 否 | 最近一次抄送发起人 ID（自动抄送节点为空） |
| `data.records[].lastFromUserName` | string | 否 | 最近一次抄送发起人昵称 |
| `data.records[].lastRemark` | string | 否 | 最近一次抄送附言 |
| `data.records[].ccCount` | integer/int32 | 否 | 该流程实例累计抄送次数 |
| `data.records[].readStatus` | string | 否 | 阅读状态：0-未读 / 1-已读 |
| `data.records[].readTime` | string | 否 | 最近一次阅读时间 |
| `data.records[].lastCcTime` | string | 否 | 最近一次抄送时间 |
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
        "ccId": 0,
        "instanceId": 0,
        "processInstanceId": "",
        "processDefinitionId": 0,
        "processDefinitionVersion": "",
        "processDefinitionName": "",
        "processCategory": "",
        "processCategoryName": "",
        "title": "",
        "code": "",
        "processStatus": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "lastNodeId": "",
        "lastNodeName": "",
        "lastSourceType": "",
        "lastFromUserId": "",
        "lastFromUserName": "",
        "lastRemark": "",
        "ccCount": 0,
        "readStatus": "",
        "readTime": "2025-01-01 12:00:00",
        "lastCcTime": "2025-01-01 12:00:00"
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

## 申请中心·我的申请流程分页（draft / running / all）

**POST** `/processInstance/application/page`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ApplicationInstanceQueryDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `processCategory` | string | 是 | 流程分类编码（default / oa，必填） |
| `processDefinitionId` | integer/int32 | 否 | 流程定义 ID |
| `processStatus` | string | 否 | 流程状态（0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起） |
| `startTime` | string | 否 | 创建时间起始（yyyy-MM-dd HH:mm:ss） |
| `endTime` | string | 否 | 创建时间结束（yyyy-MM-dd HH:mm:ss） |
| `tab` | string | 否 | 列表视角：draft-草稿 / running-审批中 / all-全部（缺省 all） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "processCategory": "default",
  "size": 10,
  "current": 1,
  "search": "",
  "processDefinitionId": 0,
  "processStatus": "",
  "startTime": "",
  "endTime": "",
  "tab": "all"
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
| `data.records[].processCategory` | string | 否 | 流程分类编码 |
| `data.records[].processCategoryName` | string | 否 | 流程分类名称 |
| `data.records[].title` | string | 否 | 流程标题 |
| `data.records[].code` | string | 否 | 流程编号 |
| `data.records[].processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.records[].processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.records[].createBy` | string | 否 | 申请人用户 ID |
| `data.records[].createByName` | string | 否 | 申请人昵称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 更新时间 |
| `data.records[].lastHandleTime` | string | 否 | 当前用户最后一次办理时间（仅审批中心我已办列表有值） |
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
        "processCategory": "",
        "processCategoryName": "",
        "title": "",
        "code": "",
        "processInstanceId": "",
        "processStatus": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "lastHandleTime": "2025-01-01 12:00:00"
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

## 查询流程实例或任务详情（纯只读）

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
| `data.processCategory` | string | 否 | 流程分类编码 |
| `data.processCategoryName` | string | 否 | 流程分类名称 |
| `data.title` | string | 否 | 流程标题 |
| `data.code` | string | 否 | 流程编号 |
| `data.processInstanceId` | string | 否 | Flowable 流程实例 ID |
| `data.processStatus` | string | 否 | 流程状态：0-草稿 / 1-审批中 / 10-已完成 / 11-已终止 / 20-已挂起 |
| `data.createBy` | string | 否 | 申请人用户 ID |
| `data.createByName` | string | 否 | 申请人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.lastHandleTime` | string | 否 | 当前用户最后一次办理时间（仅审批中心我已办列表有值） |
| `data.taskId` | string | 否 | 当前办理任务 ID |
| `data.taskName` | string | 否 | 当前办理任务名称 |
| `data.delegationState` | string | 否 | 当前任务委派状态（PENDING-待回复 / RESOLVED-已归还） |
| `data.owner` | string | 否 | 当前任务原委派人用户 ID |
| `data.ownerName` | string | 否 | 当前任务原委派人昵称 |
| `data.assignee` | string | 否 | 当前任务办理人/受托人用户 ID |
| `data.assigneeName` | string | 否 | 当前任务办理人/受托人昵称 |
| `data.transferScope` | string | 否 | 当前任务转办选人范围（all / same_org / candidate_pool / specified） |
| `data.delegateScope` | string | 否 | 当前任务委派选人范围（all / same_org / candidate_pool / specified） |
| `data.allowCopy` | boolean | 否 | 草稿态是否允许发起时手动抄送 |
| `data.copyScope` | string | 否 | 当前抄送选人范围（草稿态：all / same_org / specified；任务办理态：all / same_org / candidate_pool / specified） |
| `data.addSignScope` | string | 否 | 当前任务加签选人范围（all / same_org / candidate_pool / specified） |
| `data.allowedAddSignTypes` | string[] | 否 | 当前任务允许的加签方式列表（单人/认领：[before, after]；多实例：[before, after, parallel]） |
| `data.allowedAddSignTypes[]` | string | 否 |  |
| `data.addSignType` | string | 否 | 当前任务所处的临时加签方式（before-前加签 / after-后加签） |
| `data.addSignFromUserId` | string | 否 | 当前任务加签发起人用户 ID |
| `data.addSignFromUserName` | string | 否 | 当前任务加签发起人昵称 |
| `data.addSignPendingCount` | integer/int32 | 否 | 当前临时加签链在当前办理人之后剩余待审人数（0 表示当前为链尾最后一人） |
| `data.buttonActions` | string[] | 否 | 当前任务允许的操作按钮列表 |
| `data.buttonActions[]` | string | 否 |  |
| `data.backConfig` | BackConfigVO | 否 | 当前任务驳回配置 节点驳回配置 |
| `data.backConfig.allowBack` | boolean | 否 | 是否允许驳回 |
| `data.backConfig.backType` | string | 否 | 驳回方式：prev / specific / choose |
| `data.backConfig.backNodeId` | string | 否 | 固定驳回目标节点 ID |
| `data.backConfig.backAssigneePolicy` | string | 否 | 回退后分配策略：auto / last_handler / reassign |
| `data.backConfig.backReturnStrategy` | string | 否 | 重提后流转策略：normal / direct_return / choose_on_back |
| `data.backConfig.backGatewayGuard` | boolean | 否 | 是否开启直返网关防绕过 |
| `data.backConfig.backParallelPolicy` | string | 否 | 并行分支退回粒度：collapse_all / current_branch_only / forbid_in_parallel |
| `data.backConfig.backBlockedReason` | string | 否 | 当前无法执行驳回时的受阻原因（非空时前端置灰按钮并展示提示） |
| `data.backConfig.resolvedBackTarget` | BackTargetNodeVO | 否 | 预计退回目标节点（prev / specific 且未受阻时返回，供确认弹窗提示） 可驳回目标节点 |
| `data.backConfig.resolvedBackTarget.nodeId` | string | 否 | BPMN 节点 ID |
| `data.backConfig.resolvedBackTarget.nodeName` | string | 否 | 节点名称 |
| `data.backConfig.availableBackTargets` | BackTargetNodeVO[] | 否 | 可驳回的目标节点列表 |
| `data.backConfig.availableBackTargets[]` | BackTargetNodeVO | 否 | 可驳回目标节点 |
| `data.backConfig.availableBackTargets[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.backConfig.availableBackTargets[].nodeName` | string | 否 | 节点名称 |
| `data.pendingDirectReturn` | PendingDirectReturnVO | 否 | 当前待办命中直返栈时的提示信息（无待直返时为 null） 待直返目标提示 |
| `data.pendingDirectReturn.returnToNodeId` | string | 否 | 提交后将直返的目标节点 ID |
| `data.pendingDirectReturn.returnToNodeName` | string | 否 | 提交后将直返的目标节点名称 |
| `data.pendingDirectReturn.gatewayGuardEnabled` | boolean | 否 | 是否开启网关防绕过（true 时修改分支条件字段将自动降级按原流程重走） |
| `data.taskForm` | TaskFormVO | 否 | 当前任务表单渲染数据 任务表单渲染数据 |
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
| `data.taskForm.globalForm.fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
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
| `data.taskForm.globalForm.fields[].displayValue` | unknown | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.taskForm.globalForm.fields[].displaySummary` | string | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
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
| `data.taskForm.globalForm.groups[].fields[].customType` | string (截断) | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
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
| `data.taskForm.globalForm.groups[].fields[].displayValue` | unknown (截断) | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.taskForm.globalForm.groups[].fields[].displaySummary` | string (截断) | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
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
| `data.nextUserTaskInfos[].assigneeStrategy` | string | 否 | 审批人分配策略编码（applicant_self / specified / random / prev_choose） |
| `data.nextUserTaskInfos[].approvalMode` | string | 否 | 审批办理模式编码（single / claim / countersign / sequential_countersign / or_sign） |
| `data.nextUserTaskInfos[].chooseSelectable` | boolean | 否 | 当前办理页是否需要展示下一跳选人框 |
| `data.nextUserTaskInfos[].chooseRequired` | boolean | 否 | 当前操作人本次提交是否必须选择至少 1 名审批人 |
| `data.nextUserTaskInfos[].chooseMultiple` | boolean | 否 | 选人时是否允许多选（true 多选，false 单选） |
| `data.nextUserTaskInfos[].chooseMultiPolicy` | string | 否 | 多前置审批人指定聚合策略（last-终签人决定 / union-全员汇总取并集） |
| `data.nextUserTaskInfos[].accumulatedCandidateUserIds` | integer/int32[] | 否 | union 模式下当前节点本轮前序审批人已提名的用户 ID 列表 |
| `data.nextUserTaskInfos[].accumulatedCandidateUserIds[]` | integer/int32 | 否 |  |
| `data.nextUserTaskInfos[].nodeId` | string | 否 | BPMN 节点 ID |
| `data.nextUserTaskInfos[].nodeName` | string | 否 | 节点名称 |
| `data.nextUserTaskInfos[].candidateUsers` | UserSelectorVO[] | 否 | 可选候选人列表（仅 chooseSelectable=true 时有值） |
| `data.nextUserTaskInfos[].candidateUsers[]` | UserSelectorVO | 否 | 人员选择器视图对象 |
| `data.nextUserTaskInfos[].candidateUsers[].id` | integer/int32 | 否 | 用户 ID |
| `data.nextUserTaskInfos[].candidateUsers[].username` | string | 否 | 用户名 |
| `data.nextUserTaskInfos[].candidateUsers[].nickname` | string | 否 | 用户昵称 |
| `data.nextUserTaskInfos[].candidateUsers[].orgIds` | integer/int32[] | 否 | 所属机构 ID 列表 |
| `data.nextUserTaskInfos[].candidateUsers[].orgIds[]` | integer/int32 | 否 |  |
| `data.nextUserTaskInfos[].candidateUsers[].orgNames` | string[] | 否 | 所属机构完整路径名称列表 |
| `data.nextUserTaskInfos[].candidateUsers[].orgNames[]` | string | 否 |  |
| `data.nextUserTaskInfos[].candidateUsers[].deleted` | boolean | 否 | 是否已删除（兜底回显标记） |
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
    "processCategory": "",
    "processCategoryName": "",
    "title": "",
    "code": "",
    "processInstanceId": "",
    "processStatus": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "lastHandleTime": "2025-01-01 12:00:00",
    "taskId": "",
    "taskName": "",
    "delegationState": "",
    "owner": "",
    "ownerName": "",
    "assignee": "",
    "assigneeName": "",
    "transferScope": "",
    "delegateScope": "",
    "allowCopy": true,
    "copyScope": "",
    "addSignScope": "",
    "allowedAddSignTypes": [
      ""
    ],
    "addSignType": "",
    "addSignFromUserId": "",
    "addSignFromUserName": "",
    "addSignPendingCount": 0,
    "buttonActions": [
      ""
    ],
    "backConfig": {
      "allowBack": true,
      "backType": "",
      "backNodeId": "",
      "backAssigneePolicy": "",
      "backReturnStrategy": "",
      "backGatewayGuard": true,
      "backParallelPolicy": "",
      "backBlockedReason": "",
      "resolvedBackTarget": {
        "nodeId": "",
        "nodeName": ""
      },
      "availableBackTargets": [
        {
          "nodeId": "",
          "nodeName": ""
        }
      ]
    },
    "pendingDirectReturn": {
      "returnToNodeId": "",
      "returnToNodeName": "",
      "gatewayGuardEnabled": true
    },
    "taskForm": {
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
            "customType": "",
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
            "value": {},
            "displayValue": {},
            "displaySummary": ""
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
                "customType": "",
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
                "value": {},
                "displayValue": {},
                "displaySummary": ""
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
        "assigneeStrategy": "",
        "approvalMode": "",
        "chooseSelectable": true,
        "chooseRequired": true,
        "chooseMultiple": true,
        "chooseMultiPolicy": "",
        "accumulatedCandidateUserIds": [
          0
        ],
        "nodeId": "",
        "nodeName": "",
        "candidateUsers": [
          {
            "id": 0,
            "username": "",
            "nickname": "",
            "orgIds": [
              0
            ],
            "orgNames": [
              ""
            ],
            "deleted": true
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

## 申请中心·Tab 角标计数（待重提 / 草稿 / 审批中）

**GET** `/processInstance/application/counts`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `processCategory` | query | string | 是 | 流程分类编码（default / oa，必填） |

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
| 200 | OK | HttpResultApplicationCountsVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultApplicationCountsVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ApplicationCountsVO | 否 | 响应数据 申请中心 Tab 角标计数 |
| `data.pendingResubmit` | integer/int64 | 否 | 驳回待重提任务数 |
| `data.draft` | integer/int64 | 否 | 草稿数 |
| `data.running` | integer/int64 | 否 | 审批中流程数 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "pendingResubmit": 0,
    "draft": 0,
    "running": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

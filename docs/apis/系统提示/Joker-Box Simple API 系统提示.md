# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 系统提示

## 修改系统提示

**POST** `/systemPrompt/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `SystemPromptUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 系统提示 ID |
| `prompt` | string | 是 | 系统提示消息 |
| `deadTime` | string | 是 | 截止生效时间（yyyy-MM-dd HH:mm:ss） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "deadTime": "2025-01-01 12:00:00",
  "id": 0,
  "prompt": ""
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

## 删除系统提示

**POST** `/systemPrompt/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 系统提示 ID |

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

## 分页查询系统提示

**POST** `/systemPrompt/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `SystemPromptQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `activeOnly` | boolean | 否 | 是否仅查当前未过期提示（true-仅生效中，false/null-全部） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "activeOnly": true
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultSystemPromptVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultSystemPromptVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultSystemPromptVO | 否 | 响应数据 分页响应结果 |
| `data.records` | SystemPromptVO[] | 否 | 当前页数据列表 |
| `data.records[]` | SystemPromptVO | 否 | 系统提示信息 |
| `data.records[].id` | integer/int32 | 否 | 系统提示 ID |
| `data.records[].prompt` | string | 否 | 系统提示消息 |
| `data.records[].createBy` | string | 否 | 创建人 ID |
| `data.records[].createByName` | string | 否 | 创建人名称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].deadTime` | string | 否 | 截止生效时间 |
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
        "prompt": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "deadTime": "2025-01-01 12:00:00"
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

## 新增系统提示

**POST** `/systemPrompt/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `SystemPromptCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `prompt` | string | 是 | 系统提示消息 |
| `deadTime` | string | 是 | 截止生效时间（yyyy-MM-dd HH:mm:ss） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "deadTime": "2025-01-01 12:00:00",
  "prompt": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultInteger |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultInteger`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | integer/int32 | 否 | 响应数据 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": 0,
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 系统提示详情

**GET** `/systemPrompt/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 系统提示 ID |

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
| 200 | OK | HttpResultSystemPromptVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultSystemPromptVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | SystemPromptVO | 否 | 响应数据 系统提示信息 |
| `data.id` | integer/int32 | 否 | 系统提示 ID |
| `data.prompt` | string | 否 | 系统提示消息 |
| `data.createBy` | string | 否 | 创建人 ID |
| `data.createByName` | string | 否 | 创建人名称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.deadTime` | string | 否 | 截止生效时间 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "prompt": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "deadTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询当前生效的系统提示

**GET** `/systemPrompt/active`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListSystemPromptVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListSystemPromptVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | SystemPromptVO[] | 否 | 响应数据 |
| `data[]` | SystemPromptVO | 否 | 系统提示信息 |
| `data[].id` | integer/int32 | 否 | 系统提示 ID |
| `data[].prompt` | string | 否 | 系统提示消息 |
| `data[].createBy` | string | 否 | 创建人 ID |
| `data[].createByName` | string | 否 | 创建人名称 |
| `data[].createTime` | string | 否 | 创建时间 |
| `data[].deadTime` | string | 否 | 截止生效时间 |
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
      "prompt": "",
      "createBy": "",
      "createByName": "",
      "createTime": "2025-01-01 12:00:00",
      "deadTime": "2025-01-01 12:00:00"
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

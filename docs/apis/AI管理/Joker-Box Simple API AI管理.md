# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# AI 系统提示词管理

## 修改系统提示词

**POST** `/ai/systemPrompt/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiSystemPromptUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 提示词 ID |
| `description` | string | 否 | 提示词描述 |
| `prompt` | string | 是 | 提示词正文 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "prompt": "a",
  "description": ""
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

## 分页查询系统提示词

**POST** `/ai/systemPrompt/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `PageQuery` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultAiSystemPromptVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultAiSystemPromptVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultAiSystemPromptVO | 否 | 响应数据 分页响应结果 |
| `data.records` | AiSystemPromptVO[] | 否 | 当前页数据列表 |
| `data.records[]` | AiSystemPromptVO | 否 | AI 系统提示词视图对象 |
| `data.records[].id` | integer/int32 | 否 | 提示词 ID |
| `data.records[].description` | string | 否 | 描述 |
| `data.records[].prompt` | string | 否 | 提示词正文 |
| `data.records[].createBy` | string | 否 | 创建人用户 ID |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 更新时间 |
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
        "description": "",
        "prompt": "",
        "createBy": "",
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

## 删除系统提示词

**POST** `/ai/systemPrompt/delete`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 提示词 ID |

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

## 新增系统提示词

**POST** `/ai/systemPrompt/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiSystemPromptCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `description` | string | 否 | 提示词描述 |
| `prompt` | string | 是 | 提示词正文 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "prompt": "a",
  "description": ""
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

## 系统提示词详情

**GET** `/ai/systemPrompt/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 提示词 ID |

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
| 200 | OK | HttpResultAiSystemPromptVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultAiSystemPromptVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | AiSystemPromptVO | 否 | 响应数据 AI 系统提示词视图对象 |
| `data.id` | integer/int32 | 否 | 提示词 ID |
| `data.description` | string | 否 | 描述 |
| `data.prompt` | string | 否 | 提示词正文 |
| `data.createBy` | string | 否 | 创建人用户 ID |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "description": "",
    "prompt": "",
    "createBy": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# AI 供应商管理

## 修改供应商

**POST** `/ai/provider/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiProviderUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 供应商 ID |
| `name` | string | 是 | 供应商名称 |
| `baseUrl` | string | 是 | 供应商默认 Base URL |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "baseUrl": "a",
  "id": 0,
  "name": ""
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

## 删除供应商

**POST** `/ai/provider/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 供应商 ID |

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

## 分页查询供应商

**POST** `/ai/provider/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `PageQuery` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultAiProviderVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultAiProviderVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultAiProviderVO | 否 | 响应数据 分页响应结果 |
| `data.records` | AiProviderVO[] | 否 | 当前页数据列表 |
| `data.records[]` | AiProviderVO | 否 | AI 供应商视图对象 |
| `data.records[].id` | integer/int32 | 否 | 供应商 ID |
| `data.records[].name` | string | 否 | 供应商名称 |
| `data.records[].baseUrl` | string | 否 | 供应商默认 Base URL |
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
        "name": "",
        "baseUrl": ""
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

## 新增供应商

**POST** `/ai/provider/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiProviderCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | string | 是 | 供应商名称 |
| `baseUrl` | string | 是 | 供应商默认 Base URL |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "baseUrl": "a",
  "name": ""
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

## 供应商详情

**GET** `/ai/provider/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 供应商 ID |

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
| 200 | OK | HttpResultAiProviderVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultAiProviderVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | AiProviderVO | 否 | 响应数据 AI 供应商视图对象 |
| `data.id` | integer/int32 | 否 | 供应商 ID |
| `data.name` | string | 否 | 供应商名称 |
| `data.baseUrl` | string | 否 | 供应商默认 Base URL |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "name": "",
    "baseUrl": ""
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# AI 模型管理

## 修改模型

**POST** `/ai/model/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiModelUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 模型 ID |
| `name` | string | 是 | 模型展示名称 |
| `model` | string | 是 | 底层模型标识 |
| `channelId` | integer/int32 | 否 | 所属渠道 ID |
| `type` | string | 是 | 模型类型（CHAT / EMBEDDING） |
| `dimension` | integer/int32 | 否 | 向量维度（EMBEDDING 模型使用） |
| `baseUrl` | string | 否 | 模型级覆盖 Base URL |
| `vision` | boolean | 否 | 是否支持图像理解 |
| `completionsPath` | string | 否 | 自定义 completions 请求路径 |
| `embeddingsPath` | string | 否 | 自定义 embeddings 请求路径 |
| `apiKey` | string | 否 | 新的 API Key（留空表示保留原密钥不变） |
| `description` | string | 否 | 模型描述 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": "a",
  "model": "a",
  "name": "a",
  "type": "a",
  "channelId": 0,
  "dimension": 0,
  "baseUrl": "",
  "vision": true,
  "completionsPath": "",
  "embeddingsPath": "",
  "apiKey": "",
  "description": ""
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

## 设置默认模型

**POST** `/ai/model/setDefaultModel`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | query | string | 是 | 模型类型（CHAT / EMBEDDING） |
| `modelId` | query | string | 是 | 模型 ID |

#### 请求参数 `type`

**类型:** `string`

##### 请求示例

```
a
```

#### 请求参数 `modelId`

**类型:** `string`

##### 请求示例

```
a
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

## 删除模型

**POST** `/ai/model/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | string | 是 | 模型 ID |

#### 请求参数 `id`

**类型:** `string`

##### 请求示例

```
a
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

## 分页查询模型

**POST** `/ai/model/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiModelQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `type` | string | 否 | 模型类型（CHAT / EMBEDDING） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "type": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultAiModelVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultAiModelVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultAiModelVO | 否 | 响应数据 分页响应结果 |
| `data.records` | AiModelVO[] | 否 | 当前页数据列表 |
| `data.records[]` | AiModelVO | 否 | AI 模型视图对象 |
| `data.records[].id` | string | 否 | 模型 ID |
| `data.records[].name` | string | 否 | 模型展示名称 |
| `data.records[].model` | string | 否 | 底层模型标识 |
| `data.records[].channelId` | integer/int32 | 否 | 渠道 ID |
| `data.records[].type` | string | 否 | 模型类型（CHAT / EMBEDDING） |
| `data.records[].dimension` | integer/int32 | 否 | 向量维度 |
| `data.records[].baseUrl` | string | 否 | 模型级 Base URL |
| `data.records[].vision` | boolean | 否 | 是否支持图像理解 |
| `data.records[].completionsPath` | string | 否 | completions 请求路径 |
| `data.records[].embeddingsPath` | string | 否 | embeddings 请求路径 |
| `data.records[].apiKeyMasked` | string | 否 | 模型级 API Key 脱敏展示值 |
| `data.records[].hasApiKey` | boolean | 否 | 是否已配置模型级 API Key |
| `data.records[].description` | string | 否 | 模型描述 |
| `data.records[].userId` | string | 否 | 创建人用户 ID |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].providerName` | string | 否 | 供应商名称 |
| `data.records[].providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data.records[].channelName` | string | 否 | 渠道名称 |
| `data.records[].channelBaseUrl` | string | 否 | 渠道 Base URL |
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
        "id": "",
        "name": "",
        "model": "",
        "channelId": 0,
        "type": "",
        "dimension": 0,
        "baseUrl": "",
        "vision": true,
        "completionsPath": "",
        "embeddingsPath": "",
        "apiKeyMasked": "",
        "hasApiKey": true,
        "description": "",
        "userId": "",
        "createTime": "2025-01-01 12:00:00",
        "providerName": "",
        "providerBaseUrl": "",
        "channelName": "",
        "channelBaseUrl": ""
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

## 解绑默认模型

**POST** `/ai/model/clearDefaultModel`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | query | string | 是 | 模型类型（CHAT / EMBEDDING） |

#### 请求参数 `type`

**类型:** `string`

##### 请求示例

```
a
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

## 新增模型

**POST** `/ai/model/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiModelCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | string | 是 | 模型展示名称 |
| `model` | string | 是 | 底层模型标识（例如 gpt-4o、bge-m3） |
| `channelId` | integer/int32 | 否 | 所属渠道 ID（为空表示自定义独立模型） |
| `type` | string | 是 | 模型类型（CHAT / EMBEDDING） |
| `dimension` | integer/int32 | 否 | 向量维度（EMBEDDING 模型使用） |
| `baseUrl` | string | 否 | 模型级覆盖 Base URL |
| `vision` | boolean | 否 | 是否支持图像理解 |
| `completionsPath` | string | 否 | 自定义 completions 请求路径 |
| `embeddingsPath` | string | 否 | 自定义 embeddings 请求路径 |
| `apiKey` | string | 否 | 模型级 API Key（明文提交，入库前自动加密） |
| `description` | string | 否 | 模型描述 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "model": "a",
  "name": "a",
  "type": "a",
  "channelId": 0,
  "dimension": 0,
  "baseUrl": "",
  "vision": true,
  "completionsPath": "",
  "embeddingsPath": "",
  "apiKey": "",
  "description": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultString |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultString`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | string | 否 | 响应数据 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": "",
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 模型详情

**GET** `/ai/model/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | string | 是 | 模型 ID |

#### 请求参数 `id`

**类型:** `string`

##### 请求示例

```
a
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultAiModelVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultAiModelVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | AiModelVO | 否 | 响应数据 AI 模型视图对象 |
| `data.id` | string | 否 | 模型 ID |
| `data.name` | string | 否 | 模型展示名称 |
| `data.model` | string | 否 | 底层模型标识 |
| `data.channelId` | integer/int32 | 否 | 渠道 ID |
| `data.type` | string | 否 | 模型类型（CHAT / EMBEDDING） |
| `data.dimension` | integer/int32 | 否 | 向量维度 |
| `data.baseUrl` | string | 否 | 模型级 Base URL |
| `data.vision` | boolean | 否 | 是否支持图像理解 |
| `data.completionsPath` | string | 否 | completions 请求路径 |
| `data.embeddingsPath` | string | 否 | embeddings 请求路径 |
| `data.apiKeyMasked` | string | 否 | 模型级 API Key 脱敏展示值 |
| `data.hasApiKey` | boolean | 否 | 是否已配置模型级 API Key |
| `data.description` | string | 否 | 模型描述 |
| `data.userId` | string | 否 | 创建人用户 ID |
| `data.createTime` | string | 否 | 创建时间 |
| `data.providerName` | string | 否 | 供应商名称 |
| `data.providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data.channelName` | string | 否 | 渠道名称 |
| `data.channelBaseUrl` | string | 否 | 渠道 Base URL |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": "",
    "name": "",
    "model": "",
    "channelId": 0,
    "type": "",
    "dimension": 0,
    "baseUrl": "",
    "vision": true,
    "completionsPath": "",
    "embeddingsPath": "",
    "apiKeyMasked": "",
    "hasApiKey": true,
    "description": "",
    "userId": "",
    "createTime": "2025-01-01 12:00:00",
    "providerName": "",
    "providerBaseUrl": "",
    "channelName": "",
    "channelBaseUrl": ""
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询默认模型配置

**GET** `/ai/model/defaultModelSettings`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultMapStringAiModelVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultMapStringAiModelVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | object | 否 | 响应数据 |
| `data.*` | AiModelVO | 否 | AI 模型视图对象 |
| `data.*.id` | string | 否 | 模型 ID |
| `data.*.name` | string | 否 | 模型展示名称 |
| `data.*.model` | string | 否 | 底层模型标识 |
| `data.*.channelId` | integer/int32 | 否 | 渠道 ID |
| `data.*.type` | string | 否 | 模型类型（CHAT / EMBEDDING） |
| `data.*.dimension` | integer/int32 | 否 | 向量维度 |
| `data.*.baseUrl` | string | 否 | 模型级 Base URL |
| `data.*.vision` | boolean | 否 | 是否支持图像理解 |
| `data.*.completionsPath` | string | 否 | completions 请求路径 |
| `data.*.embeddingsPath` | string | 否 | embeddings 请求路径 |
| `data.*.apiKeyMasked` | string | 否 | 模型级 API Key 脱敏展示值 |
| `data.*.hasApiKey` | boolean | 否 | 是否已配置模型级 API Key |
| `data.*.description` | string | 否 | 模型描述 |
| `data.*.userId` | string | 否 | 创建人用户 ID |
| `data.*.createTime` | string | 否 | 创建时间 |
| `data.*.providerName` | string | 否 | 供应商名称 |
| `data.*.providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data.*.channelName` | string | 否 | 渠道名称 |
| `data.*.channelBaseUrl` | string | 否 | 渠道 Base URL |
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

# AI 对话接口

## 分页查询当前用户会话列表

**POST** `/ai/completions/sessions`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `PageQuery` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultChatSessionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultChatSessionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultChatSessionVO | 否 | 响应数据 分页响应结果 |
| `data.records` | ChatSessionVO[] | 否 | 当前页数据列表 |
| `data.records[]` | ChatSessionVO | 否 | AI 对话会话视图对象 |
| `data.records[].id` | integer/int32 | 否 | 主键 ID |
| `data.records[].sessionId` | string | 否 | 会话唯一标识（UUID） |
| `data.records[].userId` | string | 否 | 所属用户 ID |
| `data.records[].title` | string | 否 | 会话标题 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 最后更新时间 |
| `data.records[].generating` | boolean | 否 | 该会话当前是否正在后台生成回复（由 Redis 活跃态水合，非持久化字段） |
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
        "sessionId": "",
        "userId": "",
        "title": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "generating": true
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

## 游标分页查询当前用户会话列表

**POST** `/ai/completions/sessions/cursorPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CursorQuery` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cursor` | string | 否 | 游标令牌（首次查询不传；后续翻页原样回传上次响应的 nextCursor） |
| `size` | integer/int32 | 否 | 每页条数（1~100，默认 20） |
| `search` | string | 否 | 通用搜索关键字 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "cursor": "",
  "size": 20,
  "search": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCursorResultChatSessionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCursorResultChatSessionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CursorResultChatSessionVO | 否 | 响应数据 游标分页响应结果 |
| `data.records` | ChatSessionVO[] | 否 | 当前页数据列表（无数据时为空数组） |
| `data.records[]` | ChatSessionVO | 否 | AI 对话会话视图对象 |
| `data.records[].id` | integer/int32 | 否 | 主键 ID |
| `data.records[].sessionId` | string | 否 | 会话唯一标识（UUID） |
| `data.records[].userId` | string | 否 | 所属用户 ID |
| `data.records[].title` | string | 否 | 会话标题 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 最后更新时间 |
| `data.records[].generating` | boolean | 否 | 该会话当前是否正在后台生成回复（由 Redis 活跃态水合，非持久化字段） |
| `data.hasMore` | boolean | 否 | 是否还有下一页数据 |
| `data.nextCursor` | string | 否 | 下一页游标令牌（无更多数据时为空） |
| `data.size` | integer/int32 | 否 | 本次查询页大小 |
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
        "sessionId": "",
        "userId": "",
        "title": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "generating": true
      }
    ],
    "hasMore": true,
    "nextCursor": "",
    "size": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 分页查询会话历史消息（页间倒序取最新第 N 页、页内正序返回）

**POST** `/ai/completions/messages`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ChatMessageQueryDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `sessionId` | string | 是 | 会话唯一标识（UUID） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "sessionId": "a",
  "size": 10,
  "current": 1,
  "search": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultChatMessageVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultChatMessageVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultChatMessageVO | 否 | 响应数据 分页响应结果 |
| `data.records` | ChatMessageVO[] | 否 | 当前页数据列表 |
| `data.records[]` | ChatMessageVO | 否 | AI 对话消息视图对象 |
| `data.records[].id` | integer/int32 | 否 | 主键 ID |
| `data.records[].messageId` | string | 否 | 消息唯一标识（UUID） |
| `data.records[].sessionId` | string | 否 | 会话唯一标识（UUID） |
| `data.records[].role` | string | 否 | 角色（SYSTEM / USER / ASSISTANT / TOOL） |
| `data.records[].content` | string | 否 | 消息正文内容 |
| `data.records[].files` | FileInfoVO[] | 否 | 消息附带文件列表 |
| `data.records[].files[]` | FileInfoVO | 否 | 文件信息视图对象 |
| `data.records[].files[].id` | string | 否 | 文件唯一 ID |
| `data.records[].files[].filename` | string | 否 | 文件名或文件夹名 |
| `data.records[].files[].contentType` | string | 否 | MIME 类型 |
| `data.records[].files[].type` | string | 否 | 类型（file-文件，folder-文件夹） |
| `data.records[].files[].parentId` | string | 否 | 父级文件夹 ID（根目录为 0） |
| `data.records[].files[].size` | integer/int64 | 否 | 文件大小（字节） |
| `data.records[].files[].userId` | integer/int32 | 否 | 创建人 ID |
| `data.records[].files[].createTime` | string | 否 | 创建时间 |
| `data.records[].files[].updateTime` | string | 否 | 更新时间 |
| `data.records[].reasonContent` | string | 否 | 深度思考/推理过程内容 |
| `data.records[].tokenCount` | integer/int32 | 否 | 该条消息消耗的 Token 总数 |
| `data.records[].status` | string | 否 | 消息状态（STREAMING / COMPLETED / FAILED） |
| `data.records[].errorMsg` | string | 否 | 失败提示文案（仅 status=FAILED 时返回） |
| `data.records[].parentMessageId` | string | 否 | 关联提问消息 ID（仅 ASSISTANT 消息返回） |
| `data.records[].runId` | string | 否 | 流式生成任务 ID（仅 ASSISTANT 消息返回） |
| `data.records[].modelId` | string | 否 | 使用的模型 ID（仅 ASSISTANT 消息返回） |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 最后更新时间 |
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
        "messageId": "",
        "sessionId": "",
        "role": "",
        "content": "",
        "files": [
          {
            "id": "",
            "filename": "",
            "contentType": "",
            "type": "",
            "parentId": "",
            "size": 0,
            "userId": 0,
            "createTime": "2025-01-01 12:00:00",
            "updateTime": "2025-01-01 12:00:00"
          }
        ],
        "reasonContent": "",
        "tokenCount": 0,
        "status": "",
        "errorMsg": "",
        "parentMessageId": "",
        "runId": "",
        "modelId": "",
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

## 游标分页查询会话历史消息（按最新倒序截断后正序返回）

**POST** `/ai/completions/messages/cursorPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ChatMessageCursorQueryDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cursor` | string | 否 | 游标令牌（首次查询不传；后续翻页原样回传上次响应的 nextCursor） |
| `size` | integer/int32 | 否 | 每页条数（1~100，默认 20） |
| `search` | string | 否 | 通用搜索关键字 |
| `sessionId` | string | 是 | 会话唯一标识（UUID） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "sessionId": "a",
  "cursor": "",
  "size": 20,
  "search": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCursorResultChatMessageVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCursorResultChatMessageVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CursorResultChatMessageVO | 否 | 响应数据 游标分页响应结果 |
| `data.records` | ChatMessageVO[] | 否 | 当前页数据列表（无数据时为空数组） |
| `data.records[]` | ChatMessageVO | 否 | AI 对话消息视图对象 |
| `data.records[].id` | integer/int32 | 否 | 主键 ID |
| `data.records[].messageId` | string | 否 | 消息唯一标识（UUID） |
| `data.records[].sessionId` | string | 否 | 会话唯一标识（UUID） |
| `data.records[].role` | string | 否 | 角色（SYSTEM / USER / ASSISTANT / TOOL） |
| `data.records[].content` | string | 否 | 消息正文内容 |
| `data.records[].files` | FileInfoVO[] | 否 | 消息附带文件列表 |
| `data.records[].files[]` | FileInfoVO | 否 | 文件信息视图对象 |
| `data.records[].files[].id` | string | 否 | 文件唯一 ID |
| `data.records[].files[].filename` | string | 否 | 文件名或文件夹名 |
| `data.records[].files[].contentType` | string | 否 | MIME 类型 |
| `data.records[].files[].type` | string | 否 | 类型（file-文件，folder-文件夹） |
| `data.records[].files[].parentId` | string | 否 | 父级文件夹 ID（根目录为 0） |
| `data.records[].files[].size` | integer/int64 | 否 | 文件大小（字节） |
| `data.records[].files[].userId` | integer/int32 | 否 | 创建人 ID |
| `data.records[].files[].createTime` | string | 否 | 创建时间 |
| `data.records[].files[].updateTime` | string | 否 | 更新时间 |
| `data.records[].reasonContent` | string | 否 | 深度思考/推理过程内容 |
| `data.records[].tokenCount` | integer/int32 | 否 | 该条消息消耗的 Token 总数 |
| `data.records[].status` | string | 否 | 消息状态（STREAMING / COMPLETED / FAILED） |
| `data.records[].errorMsg` | string | 否 | 失败提示文案（仅 status=FAILED 时返回） |
| `data.records[].parentMessageId` | string | 否 | 关联提问消息 ID（仅 ASSISTANT 消息返回） |
| `data.records[].runId` | string | 否 | 流式生成任务 ID（仅 ASSISTANT 消息返回） |
| `data.records[].modelId` | string | 否 | 使用的模型 ID（仅 ASSISTANT 消息返回） |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 最后更新时间 |
| `data.hasMore` | boolean | 否 | 是否还有下一页数据 |
| `data.nextCursor` | string | 否 | 下一页游标令牌（无更多数据时为空） |
| `data.size` | integer/int32 | 否 | 本次查询页大小 |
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
        "messageId": "",
        "sessionId": "",
        "role": "",
        "content": "",
        "files": [
          {
            "id": "",
            "filename": "",
            "contentType": "",
            "type": "",
            "parentId": "",
            "size": 0,
            "userId": 0,
            "createTime": "2025-01-01 12:00:00",
            "updateTime": "2025-01-01 12:00:00"
          }
        ],
        "reasonContent": "",
        "tokenCount": 0,
        "status": "",
        "errorMsg": "",
        "parentMessageId": "",
        "runId": "",
        "modelId": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00"
      }
    ],
    "hasMore": true,
    "nextCursor": "",
    "size": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 上传对话附件（图片或文档）

**POST** `/ai/completions/fileUpload`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `multipart/form-data` · **类型:** `object` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `uploadFile` | string/binary | 是 | 附件文件 |

#### 请求示例

**Content-Type:** `multipart/form-data`

```
{
  "uploadFile": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultFileInfoVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultFileInfoVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | FileInfoVO | 否 | 响应数据 文件信息视图对象 |
| `data.id` | string | 否 | 文件唯一 ID |
| `data.filename` | string | 否 | 文件名或文件夹名 |
| `data.contentType` | string | 否 | MIME 类型 |
| `data.type` | string | 否 | 类型（file-文件，folder-文件夹） |
| `data.parentId` | string | 否 | 父级文件夹 ID（根目录为 0） |
| `data.size` | integer/int64 | 否 | 文件大小（字节） |
| `data.userId` | integer/int32 | 否 | 创建人 ID |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": "",
    "filename": "",
    "contentType": "",
    "type": "",
    "parentId": "",
    "size": 0,
    "userId": 0,
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 发起对话（支持同步响应与 SSE 流式推送）

**POST** `/ai/completions/chat`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ChatRequestDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `modelId` | string | 否 | 模型 ID（不传时回退至默认 CHAT 模型） |
| `sessionId` | string | 否 | 会话 UUID（不传时创建新会话） |
| `content` | string | 是 | 用户输入内容 |
| `fileIds` | string[] | 否 | 本次对话附带的 Agent 文件 ID 列表 |
| `fileIds[]` | string | 否 |  |
| `stream` | boolean | 否 | 是否使用 SSE 流式响应（默认 false） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "content": "a",
  "modelId": "",
  "sessionId": "",
  "fileIds": [
    ""
  ],
  "stream": true
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | object |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{}
```

---

## 主动停止流式生成（跨节点取消上游、删除本轮预插记录并回滚记忆）

**POST** `/ai/completions/chat/stop`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ChatStopDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `sessionId` | string | 是 | 会话唯一标识（UUID） |
| `runId` | string | 否 | 目标生成任务 ID（可选，不传时停止当前会话进行中的任务） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "sessionId": "a",
  "runId": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultChatStopVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultChatStopVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ChatStopVO | 否 | 响应数据 AI 流式对话主动停止响应对象 |
| `data.stopped` | boolean | 否 | 是否成功执行了停止操作 |
| `data.sessionDeleted` | boolean | 否 | 新会话因删除本轮预插记录后变空而同步删除时为 true |
| `data.sessionId` | string | 否 | 会话唯一标识（UUID） |
| `data.messageId` | string | 否 | 已停止并清理的助手消息 ID |
| `data.parentMessageId` | string | 否 | 一并清理的关联用户提问消息 ID |
| `data.runId` | string | 否 | 已停止的生成任务 ID |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "stopped": true,
    "sessionDeleted": true,
    "sessionId": "",
    "messageId": "",
    "parentMessageId": "",
    "runId": ""
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 原地重试当前会话末尾失败的助手消息（复用原提问，支持切换模型）

**POST** `/ai/completions/chat/retry`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ChatRetryDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `sessionId` | string | 是 | 会话唯一标识（UUID） |
| `messageId` | string | 是 | 当前会话末尾失败的助手消息 ID（messageId） |
| `modelId` | string | 否 | 本次重试选用的模型 ID（可选，不传时回退原消息模型或默认 CHAT 模型） |
| `stream` | boolean | 否 | 是否使用 SSE 流式响应（默认 true） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "messageId": "a",
  "sessionId": "a",
  "modelId": "",
  "stream": true
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | object |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{}
```

---

## 断线/刷新续接流式对话（静态路由，任意集群节点可接续）

**POST** `/ai/completions/chat/resume`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ChatResumeDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `sessionId` | string | 是 | 会话唯一标识（UUID） |
| `runId` | string | 否 | 目标生成任务 ID（可选，不传时按会话当前最新任务自动定位） |
| `lastEventId` | string | 否 | 上次已消费的 SSE 事件 ID（Redis Stream Entry ID，不传时从头回放） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "sessionId": "a",
  "runId": "",
  "lastEventId": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | SseEmitter |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `SseEmitter`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `timeout` | string | 否 |  |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "timeout": ""
}
```

---

## 可用对话模型列表

**GET** `/ai/completions/models`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListAiModelVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListAiModelVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | AiModelVO[] | 否 | 响应数据 |
| `data[]` | AiModelVO | 否 | AI 模型视图对象 |
| `data[].id` | string | 否 | 模型 ID |
| `data[].name` | string | 否 | 模型展示名称 |
| `data[].model` | string | 否 | 底层模型标识 |
| `data[].channelId` | integer/int32 | 否 | 渠道 ID |
| `data[].type` | string | 否 | 模型类型（CHAT / EMBEDDING） |
| `data[].dimension` | integer/int32 | 否 | 向量维度 |
| `data[].baseUrl` | string | 否 | 模型级 Base URL |
| `data[].vision` | boolean | 否 | 是否支持图像理解 |
| `data[].completionsPath` | string | 否 | completions 请求路径 |
| `data[].embeddingsPath` | string | 否 | embeddings 请求路径 |
| `data[].apiKeyMasked` | string | 否 | 模型级 API Key 脱敏展示值 |
| `data[].hasApiKey` | boolean | 否 | 是否已配置模型级 API Key |
| `data[].description` | string | 否 | 模型描述 |
| `data[].userId` | string | 否 | 创建人用户 ID |
| `data[].createTime` | string | 否 | 创建时间 |
| `data[].providerName` | string | 否 | 供应商名称 |
| `data[].providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data[].channelName` | string | 否 | 渠道名称 |
| `data[].channelBaseUrl` | string | 否 | 渠道 Base URL |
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
      "name": "",
      "model": "",
      "channelId": 0,
      "type": "",
      "dimension": 0,
      "baseUrl": "",
      "vision": true,
      "completionsPath": "",
      "embeddingsPath": "",
      "apiKeyMasked": "",
      "hasApiKey": true,
      "description": "",
      "userId": "",
      "createTime": "2025-01-01 12:00:00",
      "providerName": "",
      "providerBaseUrl": "",
      "channelName": "",
      "channelBaseUrl": ""
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 下载对话附件

**GET** `/ai/completions/fileDownload`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `fileId` | query | string | 是 | 文件唯一 ID |

#### 请求参数 `fileId`

**类型:** `string`

##### 请求示例

```
a
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK |  |

---

## 查询当前用户后台正在生成的活跃会话任务列表

**GET** `/ai/completions/chat/activeRuns`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListChatActiveRunVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListChatActiveRunVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ChatActiveRunVO[] | 否 | 响应数据 |
| `data[]` | ChatActiveRunVO | 否 | AI 活跃生成任务摘要对象 |
| `data[].sessionId` | string | 否 | 会话唯一标识（UUID） |
| `data[].runId` | string | 否 | 本轮生成任务 ID |
| `data[].messageId` | string | 否 | 助手占位消息 ID |
| `data[].title` | string | 否 | 会话标题 |
| `data[].stage` | string | 否 | 当前执行阶段 |
| `data[].statusText` | string | 否 | 当前阶段中文提示文案 |
| `data[].startTime` | string | 否 | 任务启动时间 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "sessionId": "",
      "runId": "",
      "messageId": "",
      "title": "",
      "stage": "",
      "statusText": "",
      "startTime": "2025-01-01 12:00:00"
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 按渠道分组的可用对话模型列表

**GET** `/ai/completions/channelsWithModels`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListAiChannelVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListAiChannelVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | AiChannelVO[] | 否 | 响应数据 |
| `data[]` | AiChannelVO | 否 | AI 模型渠道视图对象 |
| `data[].id` | integer/int32 | 否 | 渠道 ID |
| `data[].name` | string | 否 | 渠道名称 |
| `data[].providerId` | integer/int32 | 否 | 供应商 ID |
| `data[].baseUrl` | string | 否 | 自定义 Base URL |
| `data[].apiKeyMasked` | string | 否 | API Key 脱敏展示值 |
| `data[].hasApiKey` | boolean | 否 | 是否已配置 API Key |
| `data[].isCustom` | boolean | 否 | 是否自定义渠道 |
| `data[].providerName` | string | 否 | 供应商名称 |
| `data[].providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data[].models` | AiModelVO[] | 否 | 渠道下模型列表 |
| `data[].models[]` | AiModelVO | 否 | AI 模型视图对象 |
| `data[].models[].id` | string | 否 | 模型 ID |
| `data[].models[].name` | string | 否 | 模型展示名称 |
| `data[].models[].model` | string | 否 | 底层模型标识 |
| `data[].models[].channelId` | integer/int32 | 否 | 渠道 ID |
| `data[].models[].type` | string | 否 | 模型类型（CHAT / EMBEDDING） |
| `data[].models[].dimension` | integer/int32 | 否 | 向量维度 |
| `data[].models[].baseUrl` | string | 否 | 模型级 Base URL |
| `data[].models[].vision` | boolean | 否 | 是否支持图像理解 |
| `data[].models[].completionsPath` | string | 否 | completions 请求路径 |
| `data[].models[].embeddingsPath` | string | 否 | embeddings 请求路径 |
| `data[].models[].apiKeyMasked` | string | 否 | 模型级 API Key 脱敏展示值 |
| `data[].models[].hasApiKey` | boolean | 否 | 是否已配置模型级 API Key |
| `data[].models[].description` | string | 否 | 模型描述 |
| `data[].models[].userId` | string | 否 | 创建人用户 ID |
| `data[].models[].createTime` | string | 否 | 创建时间 |
| `data[].models[].providerName` | string | 否 | 供应商名称 |
| `data[].models[].providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data[].models[].channelName` | string | 否 | 渠道名称 |
| `data[].models[].channelBaseUrl` | string | 否 | 渠道 Base URL |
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
      "name": "",
      "providerId": 0,
      "baseUrl": "",
      "apiKeyMasked": "",
      "hasApiKey": true,
      "isCustom": true,
      "providerName": "",
      "providerBaseUrl": "",
      "models": [
        {
          "id": "",
          "name": "",
          "model": "",
          "channelId": 0,
          "type": "",
          "dimension": 0,
          "baseUrl": "",
          "vision": true,
          "completionsPath": "",
          "embeddingsPath": "",
          "apiKeyMasked": "",
          "hasApiKey": true,
          "description": "",
          "userId": "",
          "createTime": "2025-01-01 12:00:00",
          "providerName": "",
          "providerBaseUrl": "",
          "channelName": "",
          "channelBaseUrl": ""
        }
      ]
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# AI 模型渠道管理

## 修改渠道

**POST** `/ai/channel/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiChannelUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 渠道 ID |
| `name` | string | 是 | 渠道名称 |
| `providerId` | integer/int32 | 否 | 关联供应商 ID（为空表示自定义渠道） |
| `baseUrl` | string | 否 | 自定义 Base URL |
| `apiKey` | string | 否 | 新的 API Key（留空表示保留原密钥不变） |
| `models` | AiChannelModelItemDTO[] | 否 | 渠道下全量同步的模型列表（为 null 时不同步模型列表） |
| `models[]` | AiChannelModelItemDTO | 否 | 渠道关联模型项 |
| `models[].model` | string | 否 | 底层模型标识（例如 gpt-4o） |
| `models[].name` | string | 否 | 展示名称 |
| `models[].vision` | boolean | 否 | 是否支持图像理解 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "name": "a",
  "providerId": 0,
  "baseUrl": "",
  "apiKey": "",
  "models": [
    {
      "model": "",
      "name": "",
      "vision": true
    }
  ]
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

## 测试渠道连通性

**POST** `/ai/channel/test`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiChannelProbeDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `channelId` | integer/int32 | 否 | 已保存渠道 ID（可选；提供且未传 apiKey 时自动复用已加密密钥） |
| `providerId` | integer/int32 | 否 | 供应商 ID（可选；优先使用对应供应商 Base URL） |
| `baseUrl` | string | 否 | 自定义 Base URL（未指定 providerId 时使用） |
| `apiKey` | string | 否 | API Key（测试未保存配置或覆盖测试时传入） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "channelId": 0,
  "providerId": 0,
  "baseUrl": "",
  "apiKey": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultBoolean |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultBoolean`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | boolean | 否 | 响应数据 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": true,
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 删除渠道

**POST** `/ai/channel/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 渠道 ID |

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

## 分页查询渠道

**POST** `/ai/channel/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `PageQuery` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultAiChannelVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultAiChannelVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultAiChannelVO | 否 | 响应数据 分页响应结果 |
| `data.records` | AiChannelVO[] | 否 | 当前页数据列表 |
| `data.records[]` | AiChannelVO | 否 | AI 模型渠道视图对象 |
| `data.records[].id` | integer/int32 | 否 | 渠道 ID |
| `data.records[].name` | string | 否 | 渠道名称 |
| `data.records[].providerId` | integer/int32 | 否 | 供应商 ID |
| `data.records[].baseUrl` | string | 否 | 自定义 Base URL |
| `data.records[].apiKeyMasked` | string | 否 | API Key 脱敏展示值 |
| `data.records[].hasApiKey` | boolean | 否 | 是否已配置 API Key |
| `data.records[].isCustom` | boolean | 否 | 是否自定义渠道 |
| `data.records[].providerName` | string | 否 | 供应商名称 |
| `data.records[].providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data.records[].models` | AiModelVO[] | 否 | 渠道下模型列表 |
| `data.records[].models[]` | AiModelVO | 否 | AI 模型视图对象 |
| `data.records[].models[].id` | string | 否 | 模型 ID |
| `data.records[].models[].name` | string | 否 | 模型展示名称 |
| `data.records[].models[].model` | string | 否 | 底层模型标识 |
| `data.records[].models[].channelId` | integer/int32 | 否 | 渠道 ID |
| `data.records[].models[].type` | string | 否 | 模型类型（CHAT / EMBEDDING） |
| `data.records[].models[].dimension` | integer/int32 | 否 | 向量维度 |
| `data.records[].models[].baseUrl` | string | 否 | 模型级 Base URL |
| `data.records[].models[].vision` | boolean | 否 | 是否支持图像理解 |
| `data.records[].models[].completionsPath` | string | 否 | completions 请求路径 |
| `data.records[].models[].embeddingsPath` | string | 否 | embeddings 请求路径 |
| `data.records[].models[].apiKeyMasked` | string | 否 | 模型级 API Key 脱敏展示值 |
| `data.records[].models[].hasApiKey` | boolean | 否 | 是否已配置模型级 API Key |
| `data.records[].models[].description` | string | 否 | 模型描述 |
| `data.records[].models[].userId` | string | 否 | 创建人用户 ID |
| `data.records[].models[].createTime` | string | 否 | 创建时间 |
| `data.records[].models[].providerName` | string | 否 | 供应商名称 |
| `data.records[].models[].providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data.records[].models[].channelName` | string | 否 | 渠道名称 |
| `data.records[].models[].channelBaseUrl` | string | 否 | 渠道 Base URL |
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
        "name": "",
        "providerId": 0,
        "baseUrl": "",
        "apiKeyMasked": "",
        "hasApiKey": true,
        "isCustom": true,
        "providerName": "",
        "providerBaseUrl": "",
        "models": [
          {
            "id": "",
            "name": "",
            "model": "",
            "channelId": 0,
            "type": "",
            "dimension": 0,
            "baseUrl": "",
            "vision": true,
            "completionsPath": "",
            "embeddingsPath": "",
            "apiKeyMasked": "",
            "hasApiKey": true,
            "description": "",
            "userId": "",
            "createTime": "2025-01-01 12:00:00",
            "providerName": "",
            "providerBaseUrl": "",
            "channelName": "",
            "channelBaseUrl": ""
          }
        ]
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

## 拉取远端渠道模型列表

**POST** `/ai/channel/models`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiChannelProbeDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `channelId` | integer/int32 | 否 | 已保存渠道 ID（可选；提供且未传 apiKey 时自动复用已加密密钥） |
| `providerId` | integer/int32 | 否 | 供应商 ID（可选；优先使用对应供应商 Base URL） |
| `baseUrl` | string | 否 | 自定义 Base URL（未指定 providerId 时使用） |
| `apiKey` | string | 否 | API Key（测试未保存配置或覆盖测试时传入） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "channelId": 0,
  "providerId": 0,
  "baseUrl": "",
  "apiKey": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListAiRemoteModelVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListAiRemoteModelVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | AiRemoteModelVO[] | 否 | 响应数据 |
| `data[]` | AiRemoteModelVO | 否 | 远端渠道模型条目 |
| `data[].model` | string | 否 | 底层模型标识 |
| `data[].name` | string | 否 | 展示名称 |
| `data[].vision` | boolean | 否 | 是否支持图像理解 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "model": "",
      "name": "",
      "vision": true
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 新增渠道

**POST** `/ai/channel/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `AiChannelCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | string | 是 | 渠道名称 |
| `providerId` | integer/int32 | 否 | 关联供应商 ID（为空表示自定义渠道） |
| `baseUrl` | string | 否 | 自定义 Base URL |
| `apiKey` | string | 否 | 渠道 API Key（明文提交，入库前自动加密） |
| `models` | AiChannelModelItemDTO[] | 否 | 渠道下同步创建的模型列表 |
| `models[]` | AiChannelModelItemDTO | 否 | 渠道关联模型项 |
| `models[].model` | string | 否 | 底层模型标识（例如 gpt-4o） |
| `models[].name` | string | 否 | 展示名称 |
| `models[].vision` | boolean | 否 | 是否支持图像理解 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "name": "a",
  "providerId": 0,
  "baseUrl": "",
  "apiKey": "",
  "models": [
    {
      "model": "",
      "name": "",
      "vision": true
    }
  ]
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

## 按模型类型分组查询渠道及模型

**GET** `/ai/channel/listByType`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | query | string | 是 | 模型类型（CHAT / EMBEDDING） |

#### 请求参数 `type`

**类型:** `string`

##### 请求示例

```
a
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListAiChannelVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListAiChannelVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | AiChannelVO[] | 否 | 响应数据 |
| `data[]` | AiChannelVO | 否 | AI 模型渠道视图对象 |
| `data[].id` | integer/int32 | 否 | 渠道 ID |
| `data[].name` | string | 否 | 渠道名称 |
| `data[].providerId` | integer/int32 | 否 | 供应商 ID |
| `data[].baseUrl` | string | 否 | 自定义 Base URL |
| `data[].apiKeyMasked` | string | 否 | API Key 脱敏展示值 |
| `data[].hasApiKey` | boolean | 否 | 是否已配置 API Key |
| `data[].isCustom` | boolean | 否 | 是否自定义渠道 |
| `data[].providerName` | string | 否 | 供应商名称 |
| `data[].providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data[].models` | AiModelVO[] | 否 | 渠道下模型列表 |
| `data[].models[]` | AiModelVO | 否 | AI 模型视图对象 |
| `data[].models[].id` | string | 否 | 模型 ID |
| `data[].models[].name` | string | 否 | 模型展示名称 |
| `data[].models[].model` | string | 否 | 底层模型标识 |
| `data[].models[].channelId` | integer/int32 | 否 | 渠道 ID |
| `data[].models[].type` | string | 否 | 模型类型（CHAT / EMBEDDING） |
| `data[].models[].dimension` | integer/int32 | 否 | 向量维度 |
| `data[].models[].baseUrl` | string | 否 | 模型级 Base URL |
| `data[].models[].vision` | boolean | 否 | 是否支持图像理解 |
| `data[].models[].completionsPath` | string | 否 | completions 请求路径 |
| `data[].models[].embeddingsPath` | string | 否 | embeddings 请求路径 |
| `data[].models[].apiKeyMasked` | string | 否 | 模型级 API Key 脱敏展示值 |
| `data[].models[].hasApiKey` | boolean | 否 | 是否已配置模型级 API Key |
| `data[].models[].description` | string | 否 | 模型描述 |
| `data[].models[].userId` | string | 否 | 创建人用户 ID |
| `data[].models[].createTime` | string | 否 | 创建时间 |
| `data[].models[].providerName` | string | 否 | 供应商名称 |
| `data[].models[].providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data[].models[].channelName` | string | 否 | 渠道名称 |
| `data[].models[].channelBaseUrl` | string | 否 | 渠道 Base URL |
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
      "name": "",
      "providerId": 0,
      "baseUrl": "",
      "apiKeyMasked": "",
      "hasApiKey": true,
      "isCustom": true,
      "providerName": "",
      "providerBaseUrl": "",
      "models": [
        {
          "id": "",
          "name": "",
          "model": "",
          "channelId": 0,
          "type": "",
          "dimension": 0,
          "baseUrl": "",
          "vision": true,
          "completionsPath": "",
          "embeddingsPath": "",
          "apiKeyMasked": "",
          "hasApiKey": true,
          "description": "",
          "userId": "",
          "createTime": "2025-01-01 12:00:00",
          "providerName": "",
          "providerBaseUrl": "",
          "channelName": "",
          "channelBaseUrl": ""
        }
      ]
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 渠道详情

**GET** `/ai/channel/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 渠道 ID |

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
| 200 | OK | HttpResultAiChannelVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultAiChannelVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | AiChannelVO | 否 | 响应数据 AI 模型渠道视图对象 |
| `data.id` | integer/int32 | 否 | 渠道 ID |
| `data.name` | string | 否 | 渠道名称 |
| `data.providerId` | integer/int32 | 否 | 供应商 ID |
| `data.baseUrl` | string | 否 | 自定义 Base URL |
| `data.apiKeyMasked` | string | 否 | API Key 脱敏展示值 |
| `data.hasApiKey` | boolean | 否 | 是否已配置 API Key |
| `data.isCustom` | boolean | 否 | 是否自定义渠道 |
| `data.providerName` | string | 否 | 供应商名称 |
| `data.providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data.models` | AiModelVO[] | 否 | 渠道下模型列表 |
| `data.models[]` | AiModelVO | 否 | AI 模型视图对象 |
| `data.models[].id` | string | 否 | 模型 ID |
| `data.models[].name` | string | 否 | 模型展示名称 |
| `data.models[].model` | string | 否 | 底层模型标识 |
| `data.models[].channelId` | integer/int32 | 否 | 渠道 ID |
| `data.models[].type` | string | 否 | 模型类型（CHAT / EMBEDDING） |
| `data.models[].dimension` | integer/int32 | 否 | 向量维度 |
| `data.models[].baseUrl` | string | 否 | 模型级 Base URL |
| `data.models[].vision` | boolean | 否 | 是否支持图像理解 |
| `data.models[].completionsPath` | string | 否 | completions 请求路径 |
| `data.models[].embeddingsPath` | string | 否 | embeddings 请求路径 |
| `data.models[].apiKeyMasked` | string | 否 | 模型级 API Key 脱敏展示值 |
| `data.models[].hasApiKey` | boolean | 否 | 是否已配置模型级 API Key |
| `data.models[].description` | string | 否 | 模型描述 |
| `data.models[].userId` | string | 否 | 创建人用户 ID |
| `data.models[].createTime` | string | 否 | 创建时间 |
| `data.models[].providerName` | string | 否 | 供应商名称 |
| `data.models[].providerBaseUrl` | string | 否 | 供应商 Base URL |
| `data.models[].channelName` | string | 否 | 渠道名称 |
| `data.models[].channelBaseUrl` | string | 否 | 渠道 Base URL |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "name": "",
    "providerId": 0,
    "baseUrl": "",
    "apiKeyMasked": "",
    "hasApiKey": true,
    "isCustom": true,
    "providerName": "",
    "providerBaseUrl": "",
    "models": [
      {
        "id": "",
        "name": "",
        "model": "",
        "channelId": 0,
        "type": "",
        "dimension": 0,
        "baseUrl": "",
        "vision": true,
        "completionsPath": "",
        "embeddingsPath": "",
        "apiKeyMasked": "",
        "hasApiKey": true,
        "description": "",
        "userId": "",
        "createTime": "2025-01-01 12:00:00",
        "providerName": "",
        "providerBaseUrl": "",
        "channelName": "",
        "channelBaseUrl": ""
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

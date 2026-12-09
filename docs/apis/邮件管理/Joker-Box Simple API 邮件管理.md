# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 邮件记录

## 分页查询邮件记录

**POST** `/mailInfo/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `MailInfoQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `toMail` | string | 否 | 收件人邮箱（模糊匹配） |
| `subject` | string | 否 | 邮件主题（模糊匹配） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "toMail": "",
  "subject": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultMailInfoVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultMailInfoVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultMailInfoVO | 否 | 响应数据 分页响应结果 |
| `data.records` | MailInfoVO[] | 否 | 当前页数据列表 |
| `data.records[]` | MailInfoVO | 否 | 邮件发送记录视图对象 |
| `data.records[].id` | integer/int32 | 否 | 邮件记录 ID |
| `data.records[].toMail` | string | 否 | 收件人邮箱 |
| `data.records[].subject` | string | 否 | 邮件主题 |
| `data.records[].content` | string | 否 | 邮件 HTML 内容（列表查询时不返回，详情接口返回） |
| `data.records[].variable` | string | 否 | 模板变量 JSON（列表查询时不返回，详情接口返回） |
| `data.records[].sendTime` | string | 否 | 发送时间 |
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
        "toMail": "",
        "subject": "",
        "content": "",
        "variable": "",
        "sendTime": "2025-01-01 12:00:00"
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

## 邮件记录详情

**GET** `/mailInfo/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 邮件记录 ID |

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
| 200 | OK | HttpResultMailInfoVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultMailInfoVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | MailInfoVO | 否 | 响应数据 邮件发送记录视图对象 |
| `data.id` | integer/int32 | 否 | 邮件记录 ID |
| `data.toMail` | string | 否 | 收件人邮箱 |
| `data.subject` | string | 否 | 邮件主题 |
| `data.content` | string | 否 | 邮件 HTML 内容（列表查询时不返回，详情接口返回） |
| `data.variable` | string | 否 | 模板变量 JSON（列表查询时不返回，详情接口返回） |
| `data.sendTime` | string | 否 | 发送时间 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "toMail": "",
    "subject": "",
    "content": "",
    "variable": "",
    "sendTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

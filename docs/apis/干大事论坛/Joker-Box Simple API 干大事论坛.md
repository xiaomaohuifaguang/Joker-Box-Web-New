# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 干大事论坛

## 删除帖子

**POST** `/ganDaShiPost/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 帖子 ID |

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

## 分页检索帖子

**POST** `/ganDaShiPost/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `GanDaShiPostQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `createUsername` | string | 否 | 按创建人用户名精确筛选 |
| `userId` | string | 否 | 按创建人用户 ID 精确筛选 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "createUsername": "",
  "userId": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultGanDaShiPostVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultGanDaShiPostVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultGanDaShiPostVO | 否 | 响应数据 分页响应结果 |
| `data.records` | GanDaShiPostVO[] | 否 | 当前页数据列表 |
| `data.records[]` | GanDaShiPostVO | 否 | 干大事帖子视图对象 |
| `data.records[].id` | integer/int32 | 否 | 帖子 ID |
| `data.records[].title` | string | 否 | 标题 |
| `data.records[].content` | string | 否 | 帖子内容（列表检索可省略或按需返回） |
| `data.records[].text` | string | 否 | 纯文本正文 |
| `data.records[].digest` | string | 否 | 摘要 |
| `data.records[].createBy` | string | 否 | 创建人用户 ID |
| `data.records[].createUsername` | string | 否 | 创建人用户名 |
| `data.records[].createByName` | string | 否 | 创建人昵称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].viewCount` | integer/int32 | 否 | 浏览次数 |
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
        "title": "",
        "content": "",
        "text": "",
        "digest": "",
        "createBy": "",
        "createUsername": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "viewCount": 0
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

## 游标分页检索帖子（支持 OpenSearch 无限深分页与 MySQL 自动降级）

**POST** `/ganDaShiPost/cursorPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `GanDaShiPostCursorQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cursor` | string | 否 | 游标令牌（首次查询不传；后续翻页原样回传上次响应的 nextCursor） |
| `size` | integer/int32 | 否 | 每页条数（1~100，默认 20） |
| `search` | string | 否 | 通用搜索关键字 |
| `createUsername` | string | 否 | 按创建人用户名精确筛选 |
| `userId` | string | 否 | 按创建人用户 ID 精确筛选 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "cursor": "",
  "size": 20,
  "search": "",
  "createUsername": "",
  "userId": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCursorResultGanDaShiPostVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCursorResultGanDaShiPostVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CursorResultGanDaShiPostVO | 否 | 响应数据 游标分页响应结果 |
| `data.records` | GanDaShiPostVO[] | 否 | 当前页数据列表（无数据时为空数组） |
| `data.records[]` | GanDaShiPostVO | 否 | 干大事帖子视图对象 |
| `data.records[].id` | integer/int32 | 否 | 帖子 ID |
| `data.records[].title` | string | 否 | 标题 |
| `data.records[].content` | string | 否 | 帖子内容（列表检索可省略或按需返回） |
| `data.records[].text` | string | 否 | 纯文本正文 |
| `data.records[].digest` | string | 否 | 摘要 |
| `data.records[].createBy` | string | 否 | 创建人用户 ID |
| `data.records[].createUsername` | string | 否 | 创建人用户名 |
| `data.records[].createByName` | string | 否 | 创建人昵称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].viewCount` | integer/int32 | 否 | 浏览次数 |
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
        "title": "",
        "content": "",
        "text": "",
        "digest": "",
        "createBy": "",
        "createUsername": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "viewCount": 0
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

## 发布新帖

**POST** `/ganDaShiPost/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `GanDaShiPostCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `title` | string | 否 | 帖子标题（留空默认为“无标题”） |
| `content` | string | 是 | 帖子富文本/Markdown 内容 |
| `text` | string | 否 | 帖子纯文本内容（用于自动生成摘要与全文/向量检索） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "content": "a",
  "title": "",
  "text": ""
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

## 帖子详情

**GET** `/ganDaShiPost/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 帖子 ID |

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
| 200 | OK | HttpResultGanDaShiPostVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultGanDaShiPostVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | GanDaShiPostVO | 否 | 响应数据 干大事帖子视图对象 |
| `data.id` | integer/int32 | 否 | 帖子 ID |
| `data.title` | string | 否 | 标题 |
| `data.content` | string | 否 | 帖子内容（列表检索可省略或按需返回） |
| `data.text` | string | 否 | 纯文本正文 |
| `data.digest` | string | 否 | 摘要 |
| `data.createBy` | string | 否 | 创建人用户 ID |
| `data.createUsername` | string | 否 | 创建人用户名 |
| `data.createByName` | string | 否 | 创建人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.viewCount` | integer/int32 | 否 | 浏览次数 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "title": "",
    "content": "",
    "text": "",
    "digest": "",
    "createBy": "",
    "createUsername": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "viewCount": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# 干大事论坛评论

## 删除评论

**POST** `/ganDaShiComment/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 评论 ID |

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

## 分页查询帖子评论

**POST** `/ganDaShiComment/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `GanDaShiCommentQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `postId` | string | 否 | 所属帖子 ID |
| `parentId` | string | 否 | 一级主评论 ID（为空查询一级评论列表，非空查询该主评下的二级回复列表） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "postId": "",
  "parentId": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultGanDaShiCommentVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultGanDaShiCommentVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultGanDaShiCommentVO | 否 | 响应数据 分页响应结果 |
| `data.records` | GanDaShiCommentVO[] | 否 | 当前页数据列表 |
| `data.records[]` | GanDaShiCommentVO | 否 | 干大事帖子评论视图对象 |
| `data.records[].id` | integer/int32 | 否 | 评论 ID |
| `data.records[].postId` | string | 否 | 所属帖子 ID |
| `data.records[].parentId` | string | 否 | 一级主评论 ID |
| `data.records[].replayId` | string | 否 | 被回复评论 ID |
| `data.records[].replayName` | string | 否 | 被回复评论人昵称 |
| `data.records[].comment` | string | 否 | 评论内容 |
| `data.records[].createBy` | string | 否 | 评论人用户 ID |
| `data.records[].createByName` | string | 否 | 评论人昵称 |
| `data.records[].createTime` | string | 否 | 评论时间 |
| `data.records[].replayCount` | integer/int32 | 否 | 二级回复数量 |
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
        "postId": "",
        "parentId": "",
        "replayId": "",
        "replayName": "",
        "comment": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "replayCount": 0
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

## 游标分页查询帖子评论（主评倒序游标，二级回复正序游标）

**POST** `/ganDaShiComment/cursorPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `GanDaShiCommentCursorQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cursor` | string | 否 | 游标令牌（首次查询不传；后续翻页原样回传上次响应的 nextCursor） |
| `size` | integer/int32 | 否 | 每页条数（1~100，默认 20） |
| `search` | string | 否 | 通用搜索关键字 |
| `postId` | string | 否 | 所属帖子 ID |
| `parentId` | string | 否 | 一级主评论 ID（为空查询一级主评倒序游标，非空查询该主评下二级回复正序游标） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "cursor": "",
  "size": 20,
  "search": "",
  "postId": "",
  "parentId": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCursorResultGanDaShiCommentVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCursorResultGanDaShiCommentVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CursorResultGanDaShiCommentVO | 否 | 响应数据 游标分页响应结果 |
| `data.records` | GanDaShiCommentVO[] | 否 | 当前页数据列表（无数据时为空数组） |
| `data.records[]` | GanDaShiCommentVO | 否 | 干大事帖子评论视图对象 |
| `data.records[].id` | integer/int32 | 否 | 评论 ID |
| `data.records[].postId` | string | 否 | 所属帖子 ID |
| `data.records[].parentId` | string | 否 | 一级主评论 ID |
| `data.records[].replayId` | string | 否 | 被回复评论 ID |
| `data.records[].replayName` | string | 否 | 被回复评论人昵称 |
| `data.records[].comment` | string | 否 | 评论内容 |
| `data.records[].createBy` | string | 否 | 评论人用户 ID |
| `data.records[].createByName` | string | 否 | 评论人昵称 |
| `data.records[].createTime` | string | 否 | 评论时间 |
| `data.records[].replayCount` | integer/int32 | 否 | 二级回复数量 |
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
        "postId": "",
        "parentId": "",
        "replayId": "",
        "replayName": "",
        "comment": "",
        "createBy": "",
        "createByName": "",
        "createTime": "2025-01-01 12:00:00",
        "replayCount": 0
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

## 发表评论或二级回复

**POST** `/ganDaShiComment/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `GanDaShiCommentCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `postId` | string | 是 | 所属帖子 ID |
| `parentId` | string | 否 | 一级主评论 ID（发表一级评论时留空） |
| `replayId` | string | 否 | 被回复评论 ID（二级回复指定对象时传入） |
| `comment` | string | 是 | 评论正文 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "comment": "a",
  "postId": "a",
  "parentId": "",
  "replayId": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultGanDaShiCommentVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultGanDaShiCommentVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | GanDaShiCommentVO | 否 | 响应数据 干大事帖子评论视图对象 |
| `data.id` | integer/int32 | 否 | 评论 ID |
| `data.postId` | string | 否 | 所属帖子 ID |
| `data.parentId` | string | 否 | 一级主评论 ID |
| `data.replayId` | string | 否 | 被回复评论 ID |
| `data.replayName` | string | 否 | 被回复评论人昵称 |
| `data.comment` | string | 否 | 评论内容 |
| `data.createBy` | string | 否 | 评论人用户 ID |
| `data.createByName` | string | 否 | 评论人昵称 |
| `data.createTime` | string | 否 | 评论时间 |
| `data.replayCount` | integer/int32 | 否 | 二级回复数量 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "postId": "",
    "parentId": "",
    "replayId": "",
    "replayName": "",
    "comment": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "replayCount": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 评论详情

**GET** `/ganDaShiComment/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 评论 ID |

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
| 200 | OK | HttpResultGanDaShiCommentVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultGanDaShiCommentVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | GanDaShiCommentVO | 否 | 响应数据 干大事帖子评论视图对象 |
| `data.id` | integer/int32 | 否 | 评论 ID |
| `data.postId` | string | 否 | 所属帖子 ID |
| `data.parentId` | string | 否 | 一级主评论 ID |
| `data.replayId` | string | 否 | 被回复评论 ID |
| `data.replayName` | string | 否 | 被回复评论人昵称 |
| `data.comment` | string | 否 | 评论内容 |
| `data.createBy` | string | 否 | 评论人用户 ID |
| `data.createByName` | string | 否 | 评论人昵称 |
| `data.createTime` | string | 否 | 评论时间 |
| `data.replayCount` | integer/int32 | 否 | 二级回复数量 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "postId": "",
    "parentId": "",
    "replayId": "",
    "replayName": "",
    "comment": "",
    "createBy": "",
    "createByName": "",
    "createTime": "2025-01-01 12:00:00",
    "replayCount": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

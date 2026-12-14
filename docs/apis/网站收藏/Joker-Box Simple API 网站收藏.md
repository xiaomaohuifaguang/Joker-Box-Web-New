# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 网站收藏

## 修改网站收藏

**POST** `/website/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `WebsiteUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 网站收藏 ID |
| `groupName` | string | 否 | 分组名称（留空默认归入“默认”） |
| `url` | string | 是 | 网站地址 |
| `title` | string | 是 | 网站标题 |
| `description` | string | 否 | 网站简介 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "title": "",
  "url": "",
  "groupName": "",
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

## 分页查询网站收藏

**POST** `/website/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `WebsiteQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `groupName` | string | 否 | 分组名称（精确匹配） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "groupName": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultWebsiteVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultWebsiteVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultWebsiteVO | 否 | 响应数据 分页响应结果 |
| `data.records` | WebsiteVO[] | 否 | 当前页数据列表 |
| `data.records[]` | WebsiteVO | 否 | 网站收藏信息 |
| `data.records[].id` | integer/int32 | 否 | 主键 ID |
| `data.records[].groupName` | string | 否 | 分组名称 |
| `data.records[].url` | string | 否 | 网站地址 |
| `data.records[].title` | string | 否 | 网站标题 |
| `data.records[].description` | string | 否 | 网站简介 |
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
        "groupName": "",
        "url": "",
        "title": "",
        "description": "",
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

## 删除网站收藏

**POST** `/website/delete`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 网站收藏 ID |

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

## 新增网站收藏

**POST** `/website/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `WebsiteCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `groupName` | string | 否 | 分组名称（留空默认归入“默认”） |
| `url` | string | 是 | 网站地址 |
| `title` | string | 是 | 网站标题 |
| `description` | string | 否 | 网站简介 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "title": "",
  "url": "",
  "groupName": "",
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

## 网站收藏详情

**GET** `/website/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 网站收藏 ID |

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
| 200 | OK | HttpResultWebsiteVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultWebsiteVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | WebsiteVO | 否 | 响应数据 网站收藏信息 |
| `data.id` | integer/int32 | 否 | 主键 ID |
| `data.groupName` | string | 否 | 分组名称 |
| `data.url` | string | 否 | 网站地址 |
| `data.title` | string | 否 | 网站标题 |
| `data.description` | string | 否 | 网站简介 |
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
    "groupName": "",
    "url": "",
    "title": "",
    "description": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 分组查询网站收藏

**GET** `/website/group`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListWebsiteGroupVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListWebsiteGroupVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | WebsiteGroupVO[] | 否 | 响应数据 |
| `data[]` | WebsiteGroupVO | 否 | 网站收藏分组视图 |
| `data[].groupName` | string | 否 | 分组名称 |
| `data[].child` | WebsiteVO[] | 否 | 该分组下的网站列表 |
| `data[].child[]` | WebsiteVO | 否 | 网站收藏信息 |
| `data[].child[].id` | integer/int32 | 否 | 主键 ID |
| `data[].child[].groupName` | string | 否 | 分组名称 |
| `data[].child[].url` | string | 否 | 网站地址 |
| `data[].child[].title` | string | 否 | 网站标题 |
| `data[].child[].description` | string | 否 | 网站简介 |
| `data[].child[].createTime` | string | 否 | 创建时间 |
| `data[].child[].updateTime` | string | 否 | 更新时间 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "groupName": "",
      "child": [
        {
          "id": 0,
          "groupName": "",
          "url": "",
          "title": "",
          "description": "",
          "createTime": "2025-01-01 12:00:00",
          "updateTime": "2025-01-01 12:00:00"
        }
      ]
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 码表管理

## 更新码表

**POST** `/code-table/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CodeTableUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 码表 ID |
| `code` | string | 是 | 码表编码 |
| `name` | string | 是 | 码表名称 |
| `tree` | string | 是 | 是否树形（0-否，1-是） |
| `status` | string | 是 | 状态（0-停用，1-启用） |
| `remark` | string | 否 | 备注 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "code": "a",
  "id": "a",
  "name": "",
  "status": "0",
  "tree": "0",
  "remark": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCodeTableVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCodeTableVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CodeTableVO | 否 | 响应数据 码表视图对象 |
| `data.id` | string | 否 | 码表 ID |
| `data.code` | string | 否 | 码表编码 |
| `data.name` | string | 否 | 码表名称 |
| `data.tree` | string | 否 | 是否树形（0-否，1-是） |
| `data.status` | string | 否 | 状态（0-停用，1-启用） |
| `data.remark` | string | 否 | 备注 |
| `data.createBy` | string | 否 | 创建人 |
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
    "code": "",
    "name": "",
    "tree": "",
    "status": "",
    "remark": "",
    "createBy": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 码表分页

**POST** `/code-table/page`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CodeTableQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `code` | string | 否 | 码表编码（模糊匹配） |
| `name` | string | 否 | 码表名称（模糊匹配） |
| `tree` | string | 否 | 是否树形（0-否，1-是） |
| `status` | string | 否 | 状态（0-停用，1-启用） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "code": "",
  "name": "",
  "tree": "",
  "status": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultCodeTableVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultCodeTableVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultCodeTableVO | 否 | 响应数据 分页响应结果 |
| `data.records` | CodeTableVO[] | 否 | 当前页数据列表 |
| `data.records[]` | CodeTableVO | 否 | 码表视图对象 |
| `data.records[].id` | string | 否 | 码表 ID |
| `data.records[].code` | string | 否 | 码表编码 |
| `data.records[].name` | string | 否 | 码表名称 |
| `data.records[].tree` | string | 否 | 是否树形（0-否，1-是） |
| `data.records[].status` | string | 否 | 状态（0-停用，1-启用） |
| `data.records[].remark` | string | 否 | 备注 |
| `data.records[].createBy` | string | 否 | 创建人 |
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
        "id": "",
        "code": "",
        "name": "",
        "tree": "",
        "status": "",
        "remark": "",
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

## 删除码表

**POST** `/code-table/delete`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | string | 是 | 码表 ID |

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

## 新增码表

**POST** `/code-table/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CodeTableCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | string | 是 | 码表编码 |
| `name` | string | 是 | 码表名称 |
| `tree` | string | 是 | 是否树形（0-否，1-是） |
| `status` | string | 是 | 状态（0-停用，1-启用） |
| `remark` | string | 否 | 备注 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "code": "a",
  "name": "",
  "status": "0",
  "tree": "0",
  "remark": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCodeTableVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCodeTableVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CodeTableVO | 否 | 响应数据 码表视图对象 |
| `data.id` | string | 否 | 码表 ID |
| `data.code` | string | 否 | 码表编码 |
| `data.name` | string | 否 | 码表名称 |
| `data.tree` | string | 否 | 是否树形（0-否，1-是） |
| `data.status` | string | 否 | 状态（0-停用，1-启用） |
| `data.remark` | string | 否 | 备注 |
| `data.createBy` | string | 否 | 创建人 |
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
    "code": "",
    "name": "",
    "tree": "",
    "status": "",
    "remark": "",
    "createBy": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 码表选项

**GET** `/code-table/options`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `code` | query | string | 是 | 码表编码 |

#### 请求参数 `code`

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
| 200 | OK | HttpResultListCodeOptionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListCodeOptionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CodeOptionVO[] | 否 | 响应数据 |
| `data[]` | CodeOptionVO | 否 | 码表选项视图对象 |
| `data[].label` | string | 否 | 标签 |
| `data[].value` | string | 否 | 值 |
| `data[].children` | CodeOptionVO[] | 否 | 子级选项 |
| `data[].children[]` | CodeOptionVO (循环引用) | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "label": "",
      "value": "",
      "children": []
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 码表详情

**GET** `/code-table/detail`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | string | 是 | 码表 ID |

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
| 200 | OK | HttpResultCodeTableVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCodeTableVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CodeTableVO | 否 | 响应数据 码表视图对象 |
| `data.id` | string | 否 | 码表 ID |
| `data.code` | string | 否 | 码表编码 |
| `data.name` | string | 否 | 码表名称 |
| `data.tree` | string | 否 | 是否树形（0-否，1-是） |
| `data.status` | string | 否 | 状态（0-停用，1-启用） |
| `data.remark` | string | 否 | 备注 |
| `data.createBy` | string | 否 | 创建人 |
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
    "code": "",
    "name": "",
    "tree": "",
    "status": "",
    "remark": "",
    "createBy": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# 码表项管理

## 更新码表项

**POST** `/code-item/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CodeItemUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 码表项 ID |
| `tableId` | string | 是 | 码表 ID |
| `parentId` | string | 否 | 父级码表项 ID（仅树形码表有效，留空表示顶级） |
| `label` | string | 是 | 展示标签 |
| `value` | string | 是 | 选项值 |
| `sort` | integer/int32 | 否 | 排序值（默认 0） |
| `status` | string | 是 | 状态（0-停用，1-启用） |
| `remark` | string | 否 | 备注 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": "a",
  "label": "",
  "status": "0",
  "tableId": "a",
  "value": "",
  "parentId": "",
  "sort": 0,
  "remark": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCodeItemVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCodeItemVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CodeItemVO | 否 | 响应数据 码表项视图对象 |
| `data.id` | string | 否 | 码表项 ID |
| `data.tableId` | string | 否 | 码表 ID |
| `data.parentId` | string | 否 | 父级码表项 ID |
| `data.label` | string | 否 | 标签 |
| `data.value` | string | 否 | 值 |
| `data.sort` | integer/int32 | 否 | 排序 |
| `data.status` | string | 否 | 状态（0-停用，1-启用） |
| `data.remark` | string | 否 | 备注 |
| `data.createBy` | string | 否 | 创建人 |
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
    "tableId": "",
    "parentId": "",
    "label": "",
    "value": "",
    "sort": 0,
    "status": "",
    "remark": "",
    "createBy": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 码表项树

**POST** `/code-item/tree`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CodeItemQueryDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `tableId` | string | 是 | 码表 ID |
| `parentId` | string | 否 | 父级码表项 ID |
| `label` | string | 否 | 标签（模糊匹配） |
| `value` | string | 否 | 值（模糊匹配） |
| `status` | string | 否 | 状态（0-停用，1-启用） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "tableId": "a",
  "parentId": "",
  "label": "",
  "value": "",
  "status": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListCodeOptionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListCodeOptionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CodeOptionVO[] | 否 | 响应数据 |
| `data[]` | CodeOptionVO | 否 | 码表选项视图对象 |
| `data[].label` | string | 否 | 标签 |
| `data[].value` | string | 否 | 值 |
| `data[].children` | CodeOptionVO[] | 否 | 子级选项 |
| `data[].children[]` | CodeOptionVO (循环引用) | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "label": "",
      "value": "",
      "children": []
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 码表项列表

**POST** `/code-item/list`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CodeItemQueryDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `tableId` | string | 是 | 码表 ID |
| `parentId` | string | 否 | 父级码表项 ID |
| `label` | string | 否 | 标签（模糊匹配） |
| `value` | string | 否 | 值（模糊匹配） |
| `status` | string | 否 | 状态（0-停用，1-启用） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "tableId": "a",
  "parentId": "",
  "label": "",
  "value": "",
  "status": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListCodeItemVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListCodeItemVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CodeItemVO[] | 否 | 响应数据 |
| `data[]` | CodeItemVO | 否 | 码表项视图对象 |
| `data[].id` | string | 否 | 码表项 ID |
| `data[].tableId` | string | 否 | 码表 ID |
| `data[].parentId` | string | 否 | 父级码表项 ID |
| `data[].label` | string | 否 | 标签 |
| `data[].value` | string | 否 | 值 |
| `data[].sort` | integer/int32 | 否 | 排序 |
| `data[].status` | string | 否 | 状态（0-停用，1-启用） |
| `data[].remark` | string | 否 | 备注 |
| `data[].createBy` | string | 否 | 创建人 |
| `data[].createTime` | string | 否 | 创建时间 |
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
      "tableId": "",
      "parentId": "",
      "label": "",
      "value": "",
      "sort": 0,
      "status": "",
      "remark": "",
      "createBy": "",
      "createTime": "2025-01-01 12:00:00",
      "updateTime": "2025-01-01 12:00:00"
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 删除码表项

**POST** `/code-item/delete`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | string | 是 | 码表项 ID |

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

## 新增码表项

**POST** `/code-item/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CodeItemCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `tableId` | string | 是 | 码表 ID |
| `parentId` | string | 否 | 父级码表项 ID（仅树形码表有效） |
| `label` | string | 是 | 展示标签 |
| `value` | string | 是 | 选项值 |
| `sort` | integer/int32 | 否 | 排序值（默认 0） |
| `status` | string | 是 | 状态（0-停用，1-启用） |
| `remark` | string | 否 | 备注 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "label": "",
  "status": "0",
  "tableId": "a",
  "value": "",
  "parentId": "",
  "sort": 0,
  "remark": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCodeItemVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCodeItemVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CodeItemVO | 否 | 响应数据 码表项视图对象 |
| `data.id` | string | 否 | 码表项 ID |
| `data.tableId` | string | 否 | 码表 ID |
| `data.parentId` | string | 否 | 父级码表项 ID |
| `data.label` | string | 否 | 标签 |
| `data.value` | string | 否 | 值 |
| `data.sort` | integer/int32 | 否 | 排序 |
| `data.status` | string | 否 | 状态（0-停用，1-启用） |
| `data.remark` | string | 否 | 备注 |
| `data.createBy` | string | 否 | 创建人 |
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
    "tableId": "",
    "parentId": "",
    "label": "",
    "value": "",
    "sort": 0,
    "status": "",
    "remark": "",
    "createBy": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

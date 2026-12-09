# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 文件管理

## 上传云盘文件

**POST** `/file/upload`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `parentId` | query | string | 否 | 父级文件夹 ID（根目录为 0） |

#### 请求参数 `parentId`

**类型:** `string`

##### 请求示例

```
0
```

### 请求体

**Content-Type:** `multipart/form-data` · **类型:** `object` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `uploadFile` | string/binary | 是 | 待上传文件 |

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

## 上传动态表单附件

**POST** `/file/uploadDynamicForm`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `multipart/form-data` · **类型:** `object` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `uploadFile` | string/binary | 是 | 待上传附件 |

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

## 重命名文件或文件夹

**POST** `/file/rename`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `fileId` | query | string | 是 | 文件或文件夹 ID |
| `filename` | query | string | 是 | 新名称 |

#### 请求参数 `fileId`

**类型:** `string`

##### 请求示例

```
a
```

#### 请求参数 `filename`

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

## 删除文件或空文件夹

**POST** `/file/delete`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `fileId` | query | string | 是 | 文件或文件夹 ID |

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

## 创建云盘文件夹

**POST** `/file/createFolder`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `fileName` | query | string | 是 | 文件夹名称 |
| `parentId` | query | string | 否 | 父级文件夹 ID（根目录为 0） |

#### 请求参数 `fileName`

**类型:** `string`

##### 请求示例

```
a
```

#### 请求参数 `parentId`

**类型:** `string`

##### 请求示例

```
0
```

### 请求体

_无请求体_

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

## 查询云盘目录列表

**GET** `/file/list`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `parentId` | query | string | 否 | 父级文件夹 ID（根目录为 0） |

#### 请求参数 `parentId`

**类型:** `string`

##### 请求示例

```
0
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListFileInfoVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListFileInfoVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | FileInfoVO[] | 否 | 响应数据 |
| `data[]` | FileInfoVO | 否 | 文件信息视图对象 |
| `data[].id` | string | 否 | 文件唯一 ID |
| `data[].filename` | string | 否 | 文件名或文件夹名 |
| `data[].contentType` | string | 否 | MIME 类型 |
| `data[].type` | string | 否 | 类型（file-文件，folder-文件夹） |
| `data[].parentId` | string | 否 | 父级文件夹 ID（根目录为 0） |
| `data[].size` | integer/int64 | 否 | 文件大小（字节） |
| `data[].userId` | integer/int32 | 否 | 创建人 ID |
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
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 下载云盘文件（支持 Range 断点续传）

**GET** `/file/download`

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

## 下载动态表单附件

**GET** `/file/downloadDynamicForm`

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

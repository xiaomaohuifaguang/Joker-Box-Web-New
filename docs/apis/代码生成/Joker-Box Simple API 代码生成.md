# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 代码生成

## 生成并预览标准代码清单

**POST** `/rapidDevelopment/generate`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CodeGenRequestDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `tableName` | string | 是 | 数据库表名（如 cat_website） |
| `serviceModule` | string | 否 | 目标服务模块目录名（默认 cat-service-simple） |
| `basePackage` | string | 否 | 目标服务根包名（默认 com.cat.simple） |
| `domainName` | string | 否 | 业务域子包名（留空时自动取表名去 cat_ 前缀转小写） |
| `includeTests` | boolean | 否 | 是否一并生成后端 Service 与 WebMvc 单元测试骨架（默认 true） |
| `includeFrontend` | boolean | 否 | 是否包含前端模板（预留开关，当前阶段默认 false，待前端标准模板定稿后接入） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "tableName": "a",
  "serviceModule": "cat-service-simple",
  "basePackage": "com.cat.simple",
  "domainName": "a",
  "includeTests": true,
  "includeFrontend": true
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCodeGenPreviewVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCodeGenPreviewVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CodeGenPreviewVO | 否 | 响应数据 代码生成预览总览视图对象 |
| `data.tableName` | string | 否 | 源数据库表名 |
| `data.tableComment` | string | 否 | 表注释 |
| `data.domainPackage` | string | 否 | 目标业务域包名 |
| `data.entityName` | string | 否 | 生成的实体大驼峰前缀（如 Website） |
| `data.readme` | string | 否 | 生成清单与接入说明（Markdown 格式） |
| `data.fileCount` | integer/int32 | 否 | 生成文件总数 |
| `data.backendTree` | GeneratedTreeNodeVO[] | 否 | 后端代码目录树（含业务分层、域 README 与可选单测，已自动折叠纯中间空目录） |
| `data.backendTree[]` | GeneratedTreeNodeVO | 否 | 代码生成目录树节点视图对象 |
| `data.backendTree[].name` | string | 否 | 节点展示名称（纯中间单子目录已自动折叠，如 java/com/cat/simple/website） |
| `data.backendTree[].path` | string | 否 | 相对于仓库根的完整真实路径（可作为前端树节点唯一 key） |
| `data.backendTree[].type` | string | 否 | 节点类型（dir / file） |
| `data.backendTree[].language` | string | 否 | 代码语言标识（仅 file 节点有值：java / xml / markdown / ts / tsx） |
| `data.backendTree[].content` | string | 否 | 渲染后的完整文件内容（仅 file 节点有值） |
| `data.backendTree[].children` | GeneratedTreeNodeVO[] | 否 | 子节点列表（仅 dir 节点有值；同级目录在前、文件在后按名称排序） |
| `data.backendTree[].children[]` | GeneratedTreeNodeVO (循环引用) | 否 |  |
| `data.frontendTree` | GeneratedTreeNodeVO[] | 否 | 前端代码目录树（预留扩展，当前未接入前端模板时返回空数组） |
| `data.frontendTree[]` | GeneratedTreeNodeVO | 否 | 代码生成目录树节点视图对象 |
| `data.frontendTree[].name` | string | 否 | 节点展示名称（纯中间单子目录已自动折叠，如 java/com/cat/simple/website） |
| `data.frontendTree[].path` | string | 否 | 相对于仓库根的完整真实路径（可作为前端树节点唯一 key） |
| `data.frontendTree[].type` | string | 否 | 节点类型（dir / file） |
| `data.frontendTree[].language` | string | 否 | 代码语言标识（仅 file 节点有值：java / xml / markdown / ts / tsx） |
| `data.frontendTree[].content` | string | 否 | 渲染后的完整文件内容（仅 file 节点有值） |
| `data.frontendTree[].children` | GeneratedTreeNodeVO[] | 否 | 子节点列表（仅 dir 节点有值；同级目录在前、文件在后按名称排序） |
| `data.frontendTree[].children[]` | GeneratedTreeNodeVO (循环引用) | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "tableName": "",
    "tableComment": "",
    "domainPackage": "",
    "entityName": "",
    "readme": "",
    "fileCount": 0,
    "backendTree": [
      {
        "name": "",
        "path": "",
        "type": "",
        "language": "",
        "content": "",
        "children": []
      }
    ],
    "frontendTree": [
      {
        "name": "",
        "path": "",
        "type": "",
        "language": "",
        "content": "",
        "children": []
      }
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 打包下载生成的代码 ZIP 压缩包

**POST** `/rapidDevelopment/downloadZip`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CodeGenRequestDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `tableName` | string | 是 | 数据库表名（如 cat_website） |
| `serviceModule` | string | 否 | 目标服务模块目录名（默认 cat-service-simple） |
| `basePackage` | string | 否 | 目标服务根包名（默认 com.cat.simple） |
| `domainName` | string | 否 | 业务域子包名（留空时自动取表名去 cat_ 前缀转小写） |
| `includeTests` | boolean | 否 | 是否一并生成后端 Service 与 WebMvc 单元测试骨架（默认 true） |
| `includeFrontend` | boolean | 否 | 是否包含前端模板（预留开关，当前阶段默认 false，待前端标准模板定稿后接入） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "tableName": "a",
  "serviceModule": "cat-service-simple",
  "basePackage": "com.cat.simple",
  "domainName": "a",
  "includeTests": true,
  "includeFrontend": true
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK |  |

---

## 查询当前数据库全部业务表

**GET** `/rapidDevelopment/tables`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `search` | query | string | 否 | 表名或注释模糊搜索关键字 |

#### 请求参数 `search`

**类型:** `string`

##### 请求示例

```

```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListTableSummaryVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListTableSummaryVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | TableSummaryVO[] | 否 | 响应数据 |
| `data[]` | TableSummaryVO | 否 | 数据库表摘要视图对象 |
| `data[].tableName` | string | 否 | 数据库表名 |
| `data[].tableComment` | string | 否 | 表注释 |
| `data[].createTime` | string | 否 | 建表时间 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "tableName": "",
      "tableComment": "",
      "createTime": "2025-01-01 12:00:00"
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

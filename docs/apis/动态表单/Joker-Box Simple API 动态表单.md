# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 字段模板管理

## 修改字段模板

**POST** `/dynamicFormFieldTemplate/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormFieldTemplateUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 字段模板 ID |
| `title` | string | 是 | 模板标题 |
| `description` | string | 否 | 模板描述 |
| `fieldTemplate` | string | 是 | 字段模板 JSON 配置 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "fieldTemplate": "a",
  "id": 0,
  "title": "",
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

## 删除字段模板

**POST** `/dynamicFormFieldTemplate/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 字段模板 ID |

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

## 分页查询字段模板

**POST** `/dynamicFormFieldTemplate/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormFieldTemplateQueryDTO` · **必填:** 否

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
| 200 | OK | HttpResultPageResultDynamicFormFieldTemplateVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultDynamicFormFieldTemplateVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultDynamicFormFieldTemplateVO | 否 | 响应数据 分页响应结果 |
| `data.records` | DynamicFormFieldTemplateVO[] | 否 | 当前页数据列表 |
| `data.records[]` | DynamicFormFieldTemplateVO | 否 | 字段模板视图对象 |
| `data.records[].id` | integer/int32 | 否 | 字段模板 ID |
| `data.records[].title` | string | 否 | 模板标题 |
| `data.records[].description` | string | 否 | 模板描述 |
| `data.records[].fieldTemplate` | string | 否 | 字段模板 JSON 配置 |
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
        "description": "",
        "fieldTemplate": ""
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

## 新增字段模板

**POST** `/dynamicFormFieldTemplate/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormFieldTemplateCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `title` | string | 是 | 模板标题 |
| `description` | string | 否 | 模板描述 |
| `fieldTemplate` | string | 是 | 字段模板 JSON 配置 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "fieldTemplate": "a",
  "title": "",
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

## 字段模板详情

**GET** `/dynamicFormFieldTemplate/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 字段模板 ID |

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
| 200 | OK | HttpResultDynamicFormFieldTemplateVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultDynamicFormFieldTemplateVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | DynamicFormFieldTemplateVO | 否 | 响应数据 字段模板视图对象 |
| `data.id` | integer/int32 | 否 | 字段模板 ID |
| `data.title` | string | 否 | 模板标题 |
| `data.description` | string | 否 | 模板描述 |
| `data.fieldTemplate` | string | 否 | 字段模板 JSON 配置 |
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
    "description": "",
    "fieldTemplate": ""
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# 字段分组模板管理

## 修改字段分组模板

**POST** `/dynamicFormFieldGroupTemplate/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormFieldGroupTemplateUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 字段分组模板 ID |
| `title` | string | 是 | 分组模板标题 |
| `description` | string | 否 | 分组模板描述 |
| `fieldsTemplate` | string | 是 | 字段模板集 JSON 配置 |
| `linkageRules` | string | 否 | 联动规则 JSON 配置 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "fieldsTemplate": "a",
  "id": 0,
  "title": "",
  "description": "",
  "linkageRules": ""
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

## 删除字段分组模板

**POST** `/dynamicFormFieldGroupTemplate/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 字段分组模板 ID |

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

## 分页查询字段分组模板

**POST** `/dynamicFormFieldGroupTemplate/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormFieldGroupTemplateQueryDTO` · **必填:** 否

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
| 200 | OK | HttpResultPageResultDynamicFormFieldGroupTemplateVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultDynamicFormFieldGroupTemplateVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultDynamicFormFieldGroupTemplateVO | 否 | 响应数据 分页响应结果 |
| `data.records` | DynamicFormFieldGroupTemplateVO[] | 否 | 当前页数据列表 |
| `data.records[]` | DynamicFormFieldGroupTemplateVO | 否 | 字段分组模板视图对象 |
| `data.records[].id` | integer/int32 | 否 | 字段分组模板 ID |
| `data.records[].title` | string | 否 | 分组模板标题 |
| `data.records[].description` | string | 否 | 分组模板描述 |
| `data.records[].fieldsTemplate` | string | 否 | 字段模板集 JSON 配置 |
| `data.records[].linkageRules` | string | 否 | 联动规则 JSON 配置 |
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
        "description": "",
        "fieldsTemplate": "",
        "linkageRules": ""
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

## 新增字段分组模板

**POST** `/dynamicFormFieldGroupTemplate/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormFieldGroupTemplateCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `title` | string | 是 | 分组模板标题 |
| `description` | string | 否 | 分组模板描述 |
| `fieldsTemplate` | string | 是 | 字段模板集 JSON 配置 |
| `linkageRules` | string | 否 | 联动规则 JSON 配置 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "fieldsTemplate": "a",
  "title": "",
  "description": "",
  "linkageRules": ""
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

## 字段分组模板详情

**GET** `/dynamicFormFieldGroupTemplate/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 字段分组模板 ID |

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
| 200 | OK | HttpResultDynamicFormFieldGroupTemplateVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultDynamicFormFieldGroupTemplateVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | DynamicFormFieldGroupTemplateVO | 否 | 响应数据 字段分组模板视图对象 |
| `data.id` | integer/int32 | 否 | 字段分组模板 ID |
| `data.title` | string | 否 | 分组模板标题 |
| `data.description` | string | 否 | 分组模板描述 |
| `data.fieldsTemplate` | string | 否 | 字段模板集 JSON 配置 |
| `data.linkageRules` | string | 否 | 联动规则 JSON 配置 |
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
    "description": "",
    "fieldsTemplate": "",
    "linkageRules": ""
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# 动态表单

## 修改草稿态或已停用动态表单

**POST** `/dynamicForm/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 表单 ID |
| `name` | string | 是 | 表单名称 |
| `description` | string | 否 | 表单描述 |
| `fields` | DynamicFormFieldDTO[] | 否 | 未分组字段列表 |
| `fields[]` | DynamicFormFieldDTO | 否 | 动态表单字段定义入参 |
| `fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `fields[].title` | string | 否 | 字段标题 |
| `fields[].type` | string | 否 | 字段类型 |
| `fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时必填） |
| `fields[].required` | string | 否 | 必填标识（1 必填 / 0 选填） |
| `fields[].defaultValue` | unknown | 否 | 默认值 |
| `fields[].placeholder` | string | 否 | 占位提示 |
| `fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `fields[].options[].label` | string | 否 | 选项显示文本 |
| `fields[].options[].value` | string | 否 | 选项值 |
| `fields[].options[].visible` | boolean | 否 | 是否可见（默认 true） |
| `fields[].options[].children` | DynamicFormOption[] | 否 | 子级选项（级联场景使用） |
| `fields[].options[].children[]` | DynamicFormOption (循环引用) | 否 |  |
| `fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `fields[].optionSource.params.*` | unknown | 否 |  |
| `fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `fields[].optionSource.mapping.listPath` | string | 否 | 候选项数组路径，响应根数组使用 $ |
| `fields[].optionSource.mapping.labelPath` | string | 否 | 选项显示文本字段路径 |
| `fields[].optionSource.mapping.valuePath` | string | 否 | 选项值字段路径 |
| `fields[].optionSource.mapping.childrenPath` | string | 否 | 子选项字段路径（级联使用） |
| `fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `fields[].pattern` | string | 否 | 正则表达式 |
| `fields[].patternTips` | string | 否 | 正则校验提示 |
| `fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `fields[].sort` | integer/int32 | 否 | 排序 |
| `fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `fields[].columns[].key` | string | 否 | 列标识 |
| `fields[].columns[].title` | string | 否 | 列标题 |
| `fields[].props` | unknown | 否 | 组件扩展配置 |
| `fields[].visible` | boolean | 否 | 是否可见 |
| `groups` | DynamicFormFieldGroupDTO[] | 否 | 字段分组列表 |
| `groups[]` | DynamicFormFieldGroupDTO | 否 | 动态表单字段分组入参 |
| `groups[].name` | string | 否 | 分组名称 |
| `groups[].description` | string | 否 | 分组描述 |
| `groups[].sort` | integer/int32 | 否 | 分组排序（越小越靠前） |
| `groups[].collapsed` | string | 否 | 默认折叠（0 展开 / 1 折叠） |
| `groups[].fields` | DynamicFormFieldDTO[] | 否 | 分组内字段列表 |
| `groups[].fields[]` | DynamicFormFieldDTO | 否 | 动态表单字段定义入参 |
| `groups[].fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `groups[].fields[].title` | string | 否 | 字段标题 |
| `groups[].fields[].type` | string | 否 | 字段类型 |
| `groups[].fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时必填） |
| `groups[].fields[].required` | string | 否 | 必填标识（1 必填 / 0 选填） |
| `groups[].fields[].defaultValue` | unknown | 否 | 默认值 |
| `groups[].fields[].placeholder` | string | 否 | 占位提示 |
| `groups[].fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `groups[].fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `groups[].fields[].options[].label` | string | 否 | 选项显示文本 |
| `groups[].fields[].options[].value` | string | 否 | 选项值 |
| `groups[].fields[].options[].visible` | boolean | 否 | 是否可见（默认 true） |
| `groups[].fields[].options[].children` | DynamicFormOption[] | 否 | 子级选项（级联场景使用） |
| `groups[].fields[].options[].children[]` | DynamicFormOption (截断) | 否 |  |
| `groups[].fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `groups[].fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `groups[].fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `groups[].fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `groups[].fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `groups[].fields[].optionSource.params.*` | unknown | 否 |  |
| `groups[].fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `groups[].fields[].optionSource.mapping.listPath` | string | 否 | 候选项数组路径，响应根数组使用 $ |
| `groups[].fields[].optionSource.mapping.labelPath` | string | 否 | 选项显示文本字段路径 |
| `groups[].fields[].optionSource.mapping.valuePath` | string | 否 | 选项值字段路径 |
| `groups[].fields[].optionSource.mapping.childrenPath` | string | 否 | 子选项字段路径（级联使用） |
| `groups[].fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `groups[].fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `groups[].fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `groups[].fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `groups[].fields[].pattern` | string | 否 | 正则表达式 |
| `groups[].fields[].patternTips` | string | 否 | 正则校验提示 |
| `groups[].fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `groups[].fields[].sort` | integer/int32 | 否 | 排序 |
| `groups[].fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `groups[].fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `groups[].fields[].columns[].key` | string | 否 | 列标识 |
| `groups[].fields[].columns[].title` | string | 否 | 列标题 |
| `groups[].fields[].props` | unknown | 否 | 组件扩展配置 |
| `groups[].fields[].visible` | boolean | 否 | 是否可见 |
| `linkageRules` | DynamicFormLinkageRuleDTO[] | 否 | 字段联动规则列表 |
| `linkageRules[]` | DynamicFormLinkageRuleDTO | 否 | 动态表单字段联动规则入参 |
| `linkageRules[].name` | string | 否 | 规则名称 |
| `linkageRules[].targetFieldId` | string | 否 | 目标字段 fieldId |
| `linkageRules[].actionType` | string | 否 | 动作类型 |
| `linkageRules[].actionValue` | unknown | 否 | 动作参数 |
| `linkageRules[].enable` | boolean | 否 | 是否启用（默认 true） |
| `linkageRules[].sortOrder` | integer/int32 | 否 | 排序 |
| `linkageRules[].conditionTree` | DynamicFormLinkageNodeDTO[] | 否 | 条件树根节点列表 |
| `linkageRules[].conditionTree[]` | DynamicFormLinkageNodeDTO | 否 | 动态表单联动条件节点入参 |
| `linkageRules[].conditionTree[].nodeType` | string | 否 | 节点类型：AND / OR / CONDITION |
| `linkageRules[].conditionTree[].triggerFieldId` | string | 否 | 触发字段 fieldId（仅 CONDITION 有效） |
| `linkageRules[].conditionTree[].triggerCondition` | string | 否 | 条件运算符（EQ/NE/GT/LT/GE/LE/IN/NOT_IN/EMPTY/NOT_EMPTY/REGEX） |
| `linkageRules[].conditionTree[].triggerValue` | unknown | 否 | 触发值（仅 CONDITION 有效） |
| `linkageRules[].conditionTree[].sortOrder` | integer/int32 | 否 | 排序 |
| `linkageRules[].conditionTree[].children` | DynamicFormLinkageNodeDTO[] | 否 | 子节点列表 |
| `linkageRules[].conditionTree[].children[]` | DynamicFormLinkageNodeDTO (循环引用) | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": "a",
  "name": "",
  "description": "",
  "fields": [
    {
      "fieldId": "",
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
      "visible": true
    }
  ],
  "groups": [
    {
      "name": "",
      "description": "",
      "sort": 0,
      "collapsed": "",
      "fields": [
        {
          "fieldId": "",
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
          "visible": true
        }
      ]
    }
  ],
  "linkageRules": [
    {
      "name": "",
      "targetFieldId": "",
      "actionType": "SHOW",
      "actionValue": {},
      "enable": true,
      "sortOrder": 0,
      "conditionTree": [
        {
          "nodeType": "",
          "triggerFieldId": "",
          "triggerCondition": "",
          "triggerValue": {},
          "sortOrder": 0,
          "children": []
        }
      ]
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

## 提交表单填报数据（返回表单实例 ID）

**POST** `/dynamicForm/submit`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `FormDataSubmitDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `formId` | string | 是 | 表单 ID（对外提交接口必填；编辑已有实例时需与 formInstanceId 一并传入） |
| `version` | string | 否 | 表单版本号（留空时取表单最新已发布版本） |
| `formInstanceId` | string | 否 | 表单实例 ID（编辑已有实例时传入） |
| `data` | object | 否 | 表单填报数据（fieldId -> 值） |
| `data.*` | unknown | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "formId": "",
  "version": "",
  "formInstanceId": "",
  "data": {}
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

## 停用已发布动态表单

**POST** `/dynamicForm/stop`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `formId` | query | string | 是 | 表单 ID |

#### 请求参数 `formId`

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

## 删除草稿态动态表单

**POST** `/dynamicForm/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | string | 是 | 表单 ID |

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

## 分页查询动态表单列表

**POST** `/dynamicForm/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormQueryDTO` · **必填:** 否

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
| 200 | OK | HttpResultPageResultDynamicFormVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultDynamicFormVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultDynamicFormVO | 否 | 响应数据 分页响应结果 |
| `data.records` | DynamicFormVO[] | 否 | 当前页数据列表 |
| `data.records[]` | DynamicFormVO | 否 | 动态表单视图对象 |
| `data.records[].id` | string | 否 | 表单 ID |
| `data.records[].name` | string | 否 | 表单名称 |
| `data.records[].description` | string | 否 | 表单描述 |
| `data.records[].version` | string | 否 | 版本号（DRAFT 或发布数字版本） |
| `data.records[].status` | string | 否 | 状态（0 草稿 / 1 已发布 / -1 已停用） |
| `data.records[].createBy` | string | 否 | 创建人 ID |
| `data.records[].createByName` | string | 否 | 创建人昵称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 更新时间 |
| `data.records[].fields` | DynamicFormFieldVO[] | 否 | 未分组字段列表 |
| `data.records[].fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.records[].fields[].id` | string | 否 | 字段记录 ID |
| `data.records[].fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `data.records[].fields[].groupId` | string | 否 | 所属分组 ID |
| `data.records[].fields[].title` | string | 否 | 字段标题 |
| `data.records[].fields[].type` | string | 否 | 字段类型 |
| `data.records[].fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
| `data.records[].fields[].required` | string | 否 | 是否必填（1 必填 / 0 选填） |
| `data.records[].fields[].defaultValue` | unknown | 否 | 默认值 |
| `data.records[].fields[].placeholder` | string | 否 | 占位提示 |
| `data.records[].fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `data.records[].fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `data.records[].fields[].options[].label` | string (截断) | 否 | 选项显示文本 |
| `data.records[].fields[].options[].value` | string (截断) | 否 | 选项值 |
| `data.records[].fields[].options[].visible` | boolean (截断) | 否 | 是否可见（默认 true） |
| `data.records[].fields[].options[].children` | array (截断) | 否 | 子级选项（级联场景使用） |
| `data.records[].fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `data.records[].fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `data.records[].fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `data.records[].fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `data.records[].fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `data.records[].fields[].optionSource.params.*` | unknown (截断) | 否 |  |
| `data.records[].fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `data.records[].fields[].optionSource.mapping.listPath` | string (截断) | 否 | 候选项数组路径，响应根数组使用 $ |
| `data.records[].fields[].optionSource.mapping.labelPath` | string (截断) | 否 | 选项显示文本字段路径 |
| `data.records[].fields[].optionSource.mapping.valuePath` | string (截断) | 否 | 选项值字段路径 |
| `data.records[].fields[].optionSource.mapping.childrenPath` | string (截断) | 否 | 子选项字段路径（级联使用） |
| `data.records[].fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `data.records[].fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `data.records[].fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `data.records[].fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `data.records[].fields[].pattern` | string | 否 | 正则表达式 |
| `data.records[].fields[].patternTips` | string | 否 | 正则校验提示 |
| `data.records[].fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `data.records[].fields[].sort` | integer/int32 | 否 | 排序 |
| `data.records[].fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.records[].fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `data.records[].fields[].columns[].key` | string (截断) | 否 | 列标识 |
| `data.records[].fields[].columns[].title` | string (截断) | 否 | 列标题 |
| `data.records[].fields[].props` | unknown | 否 | 组件扩展配置 |
| `data.records[].fields[].visible` | boolean | 否 | 是否可见 |
| `data.records[].fields[].permission` | string | 否 | 运行时字段权限（供流程节点注入） |
| `data.records[].fields[].value` | unknown | 否 | 运行时实例回填值 |
| `data.records[].fields[].displayValue` | unknown | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.records[].fields[].displaySummary` | string | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
| `data.records[].groups` | DynamicFormFieldGroupVO[] | 否 | 字段分组列表 |
| `data.records[].groups[]` | DynamicFormFieldGroupVO | 否 | 动态表单字段分组视图对象 |
| `data.records[].groups[].id` | string | 否 | 分组 ID |
| `data.records[].groups[].name` | string | 否 | 分组名称 |
| `data.records[].groups[].description` | string | 否 | 分组描述 |
| `data.records[].groups[].sort` | integer/int32 | 否 | 分组排序（越小越靠前） |
| `data.records[].groups[].collapsed` | string | 否 | 默认折叠（0 展开 / 1 折叠） |
| `data.records[].groups[].fields` | DynamicFormFieldVO[] | 否 | 分组内字段列表 |
| `data.records[].groups[].fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.records[].groups[].fields[].id` | string (截断) | 否 | 字段记录 ID |
| `data.records[].groups[].fields[].fieldId` | string (截断) | 否 | 前端设计字段标识 |
| `data.records[].groups[].fields[].groupId` | string (截断) | 否 | 所属分组 ID |
| `data.records[].groups[].fields[].title` | string (截断) | 否 | 字段标题 |
| `data.records[].groups[].fields[].type` | string (截断) | 否 | 字段类型 |
| `data.records[].groups[].fields[].customType` | string (截断) | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
| `data.records[].groups[].fields[].required` | string (截断) | 否 | 是否必填（1 必填 / 0 选填） |
| `data.records[].groups[].fields[].defaultValue` | unknown (截断) | 否 | 默认值 |
| `data.records[].groups[].fields[].placeholder` | string (截断) | 否 | 占位提示 |
| `data.records[].groups[].fields[].options` | array (截断) | 否 | 静态候选项 |
| `data.records[].groups[].fields[].optionSource` | DynamicFormOptionSource (截断) | 否 | 远程选项数据源配置 |
| `data.records[].groups[].fields[].minLength` | integer/int32 (截断) | 否 | 最小长度 / 最少上传数 |
| `data.records[].groups[].fields[].maxLength` | integer/int32 (截断) | 否 | 最大长度 / 最多上传数 |
| `data.records[].groups[].fields[].min` | integer/int32 (截断) | 否 | 最小值 / 最少选项或行数 |
| `data.records[].groups[].fields[].max` | integer/int32 (截断) | 否 | 最大值 / 最多选项或行数 |
| `data.records[].groups[].fields[].pattern` | string (截断) | 否 | 正则表达式 |
| `data.records[].groups[].fields[].patternTips` | string (截断) | 否 | 正则校验提示 |
| `data.records[].groups[].fields[].span` | integer/int32 (截断) | 否 | 栅格宽度（1-24） |
| `data.records[].groups[].fields[].sort` | integer/int32 (截断) | 否 | 排序 |
| `data.records[].groups[].fields[].columns` | array (截断) | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.records[].groups[].fields[].props` | unknown (截断) | 否 | 组件扩展配置 |
| `data.records[].groups[].fields[].visible` | boolean (截断) | 否 | 是否可见 |
| `data.records[].groups[].fields[].permission` | string (截断) | 否 | 运行时字段权限（供流程节点注入） |
| `data.records[].groups[].fields[].value` | unknown (截断) | 否 | 运行时实例回填值 |
| `data.records[].groups[].fields[].displayValue` | unknown (截断) | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.records[].groups[].fields[].displaySummary` | string (截断) | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
| `data.records[].linkageRules` | DynamicFormLinkageRuleVO[] | 否 | 字段联动规则列表 |
| `data.records[].linkageRules[]` | DynamicFormLinkageRuleVO | 否 | 动态表单字段联动规则视图对象 |
| `data.records[].linkageRules[].id` | string | 否 | 规则 ID |
| `data.records[].linkageRules[].name` | string | 否 | 规则名称 |
| `data.records[].linkageRules[].targetFieldId` | string | 否 | 目标字段 fieldId |
| `data.records[].linkageRules[].actionType` | string | 否 | 动作类型 |
| `data.records[].linkageRules[].actionValue` | unknown | 否 | 动作参数 |
| `data.records[].linkageRules[].enable` | boolean | 否 | 是否启用 |
| `data.records[].linkageRules[].sortOrder` | integer/int32 | 否 | 排序 |
| `data.records[].linkageRules[].conditionTree` | DynamicFormLinkageNodeVO[] | 否 | 条件树根节点列表 |
| `data.records[].linkageRules[].conditionTree[]` | DynamicFormLinkageNodeVO | 否 | 动态表单联动条件节点视图对象 |
| `data.records[].linkageRules[].conditionTree[].id` | string (截断) | 否 | 节点 ID |
| `data.records[].linkageRules[].conditionTree[].ruleId` | string (截断) | 否 | 所属规则 ID |
| `data.records[].linkageRules[].conditionTree[].parentId` | string (截断) | 否 | 父节点 ID |
| `data.records[].linkageRules[].conditionTree[].nodeType` | string (截断) | 否 | 节点类型：AND / OR / CONDITION |
| `data.records[].linkageRules[].conditionTree[].triggerFieldId` | string (截断) | 否 | 触发字段 fieldId（仅 CONDITION 有效） |
| `data.records[].linkageRules[].conditionTree[].triggerCondition` | string (截断) | 否 | 条件运算符（EQ/NE/GT/LT/GE/LE/IN/NOT_IN/EMPTY/NOT_EMPTY/REGEX） |
| `data.records[].linkageRules[].conditionTree[].triggerValue` | unknown (截断) | 否 | 触发值（仅 CONDITION 有效） |
| `data.records[].linkageRules[].conditionTree[].sortOrder` | integer/int32 (截断) | 否 | 排序 |
| `data.records[].linkageRules[].conditionTree[].children` | array (截断) | 否 | 子节点列表（AND / OR 逻辑节点） |
| `data.records[].formInstanceId` | string | 否 | 关联表单实例 ID（实例详情回填时有值） |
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

## 分页查询表单实例列表

**POST** `/dynamicForm/instance/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormQueryDTO` · **必填:** 否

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
| 200 | OK | HttpResultPageResultDynamicFormInstanceVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultDynamicFormInstanceVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultDynamicFormInstanceVO | 否 | 响应数据 分页响应结果 |
| `data.records` | DynamicFormInstanceVO[] | 否 | 当前页数据列表 |
| `data.records[]` | DynamicFormInstanceVO | 否 | 动态表单实例视图对象 |
| `data.records[].id` | string | 否 | 表单实例 ID |
| `data.records[].formId` | string | 否 | 关联表单 ID |
| `data.records[].formName` | string | 否 | 关联表单名称 |
| `data.records[].version` | string | 否 | 填报时的表单版本号 |
| `data.records[].createBy` | string | 否 | 提交人 ID |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 更新时间 |
| `data.records[].formData` | object | 否 | 填报数据快照 |
| `data.records[].formData.*` | unknown | 否 |  |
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
        "formId": "",
        "formName": "",
        "version": "",
        "createBy": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "formData": {}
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

## 发布动态表单（返回新版本号）

**POST** `/dynamicForm/deploy`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `formId` | query | string | 是 | 表单 ID |

#### 请求参数 `formId`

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

## 执行自定义组件字段通用后端动作

**POST** `/dynamicForm/custom/action`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `CustomFieldActionDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `customType` | string | 是 | 自定义字段二级类型编码 |
| `action` | string | 是 | 动作标识 |
| `params` | object | 否 | 动作业务参数 |
| `params.*` | unknown | 否 |  |
| `formId` | string | 否 | 所属动态表单 ID（可选） |
| `fieldId` | string | 否 | 所属字段 fieldId（可选） |
| `formData` | object | 否 | 当前表单值上下文快照（可选） |
| `formData.*` | unknown | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "action": "a",
  "customType": "a",
  "params": {},
  "formId": "",
  "fieldId": "",
  "formData": {}
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultObject |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultObject`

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

## 新增动态表单草稿

**POST** `/dynamicForm/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `DynamicFormCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | string | 是 | 表单名称 |
| `description` | string | 否 | 表单描述 |
| `fields` | DynamicFormFieldDTO[] | 否 | 未分组字段列表 |
| `fields[]` | DynamicFormFieldDTO | 否 | 动态表单字段定义入参 |
| `fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `fields[].title` | string | 否 | 字段标题 |
| `fields[].type` | string | 否 | 字段类型 |
| `fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时必填） |
| `fields[].required` | string | 否 | 必填标识（1 必填 / 0 选填） |
| `fields[].defaultValue` | unknown | 否 | 默认值 |
| `fields[].placeholder` | string | 否 | 占位提示 |
| `fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `fields[].options[].label` | string | 否 | 选项显示文本 |
| `fields[].options[].value` | string | 否 | 选项值 |
| `fields[].options[].visible` | boolean | 否 | 是否可见（默认 true） |
| `fields[].options[].children` | DynamicFormOption[] | 否 | 子级选项（级联场景使用） |
| `fields[].options[].children[]` | DynamicFormOption (循环引用) | 否 |  |
| `fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `fields[].optionSource.params.*` | unknown | 否 |  |
| `fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `fields[].optionSource.mapping.listPath` | string | 否 | 候选项数组路径，响应根数组使用 $ |
| `fields[].optionSource.mapping.labelPath` | string | 否 | 选项显示文本字段路径 |
| `fields[].optionSource.mapping.valuePath` | string | 否 | 选项值字段路径 |
| `fields[].optionSource.mapping.childrenPath` | string | 否 | 子选项字段路径（级联使用） |
| `fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `fields[].pattern` | string | 否 | 正则表达式 |
| `fields[].patternTips` | string | 否 | 正则校验提示 |
| `fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `fields[].sort` | integer/int32 | 否 | 排序 |
| `fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `fields[].columns[].key` | string | 否 | 列标识 |
| `fields[].columns[].title` | string | 否 | 列标题 |
| `fields[].props` | unknown | 否 | 组件扩展配置 |
| `fields[].visible` | boolean | 否 | 是否可见 |
| `groups` | DynamicFormFieldGroupDTO[] | 否 | 字段分组列表 |
| `groups[]` | DynamicFormFieldGroupDTO | 否 | 动态表单字段分组入参 |
| `groups[].name` | string | 否 | 分组名称 |
| `groups[].description` | string | 否 | 分组描述 |
| `groups[].sort` | integer/int32 | 否 | 分组排序（越小越靠前） |
| `groups[].collapsed` | string | 否 | 默认折叠（0 展开 / 1 折叠） |
| `groups[].fields` | DynamicFormFieldDTO[] | 否 | 分组内字段列表 |
| `groups[].fields[]` | DynamicFormFieldDTO | 否 | 动态表单字段定义入参 |
| `groups[].fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `groups[].fields[].title` | string | 否 | 字段标题 |
| `groups[].fields[].type` | string | 否 | 字段类型 |
| `groups[].fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时必填） |
| `groups[].fields[].required` | string | 否 | 必填标识（1 必填 / 0 选填） |
| `groups[].fields[].defaultValue` | unknown | 否 | 默认值 |
| `groups[].fields[].placeholder` | string | 否 | 占位提示 |
| `groups[].fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `groups[].fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `groups[].fields[].options[].label` | string | 否 | 选项显示文本 |
| `groups[].fields[].options[].value` | string | 否 | 选项值 |
| `groups[].fields[].options[].visible` | boolean | 否 | 是否可见（默认 true） |
| `groups[].fields[].options[].children` | DynamicFormOption[] | 否 | 子级选项（级联场景使用） |
| `groups[].fields[].options[].children[]` | DynamicFormOption (截断) | 否 |  |
| `groups[].fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `groups[].fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `groups[].fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `groups[].fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `groups[].fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `groups[].fields[].optionSource.params.*` | unknown | 否 |  |
| `groups[].fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `groups[].fields[].optionSource.mapping.listPath` | string | 否 | 候选项数组路径，响应根数组使用 $ |
| `groups[].fields[].optionSource.mapping.labelPath` | string | 否 | 选项显示文本字段路径 |
| `groups[].fields[].optionSource.mapping.valuePath` | string | 否 | 选项值字段路径 |
| `groups[].fields[].optionSource.mapping.childrenPath` | string | 否 | 子选项字段路径（级联使用） |
| `groups[].fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `groups[].fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `groups[].fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `groups[].fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `groups[].fields[].pattern` | string | 否 | 正则表达式 |
| `groups[].fields[].patternTips` | string | 否 | 正则校验提示 |
| `groups[].fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `groups[].fields[].sort` | integer/int32 | 否 | 排序 |
| `groups[].fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `groups[].fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `groups[].fields[].columns[].key` | string | 否 | 列标识 |
| `groups[].fields[].columns[].title` | string | 否 | 列标题 |
| `groups[].fields[].props` | unknown | 否 | 组件扩展配置 |
| `groups[].fields[].visible` | boolean | 否 | 是否可见 |
| `linkageRules` | DynamicFormLinkageRuleDTO[] | 否 | 字段联动规则列表 |
| `linkageRules[]` | DynamicFormLinkageRuleDTO | 否 | 动态表单字段联动规则入参 |
| `linkageRules[].name` | string | 否 | 规则名称 |
| `linkageRules[].targetFieldId` | string | 否 | 目标字段 fieldId |
| `linkageRules[].actionType` | string | 否 | 动作类型 |
| `linkageRules[].actionValue` | unknown | 否 | 动作参数 |
| `linkageRules[].enable` | boolean | 否 | 是否启用（默认 true） |
| `linkageRules[].sortOrder` | integer/int32 | 否 | 排序 |
| `linkageRules[].conditionTree` | DynamicFormLinkageNodeDTO[] | 否 | 条件树根节点列表 |
| `linkageRules[].conditionTree[]` | DynamicFormLinkageNodeDTO | 否 | 动态表单联动条件节点入参 |
| `linkageRules[].conditionTree[].nodeType` | string | 否 | 节点类型：AND / OR / CONDITION |
| `linkageRules[].conditionTree[].triggerFieldId` | string | 否 | 触发字段 fieldId（仅 CONDITION 有效） |
| `linkageRules[].conditionTree[].triggerCondition` | string | 否 | 条件运算符（EQ/NE/GT/LT/GE/LE/IN/NOT_IN/EMPTY/NOT_EMPTY/REGEX） |
| `linkageRules[].conditionTree[].triggerValue` | unknown | 否 | 触发值（仅 CONDITION 有效） |
| `linkageRules[].conditionTree[].sortOrder` | integer/int32 | 否 | 排序 |
| `linkageRules[].conditionTree[].children` | DynamicFormLinkageNodeDTO[] | 否 | 子节点列表 |
| `linkageRules[].conditionTree[].children[]` | DynamicFormLinkageNodeDTO (循环引用) | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "name": "",
  "description": "",
  "fields": [
    {
      "fieldId": "",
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
      "visible": true
    }
  ],
  "groups": [
    {
      "name": "",
      "description": "",
      "sort": 0,
      "collapsed": "",
      "fields": [
        {
          "fieldId": "",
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
          "visible": true
        }
      ]
    }
  ],
  "linkageRules": [
    {
      "name": "",
      "targetFieldId": "",
      "actionType": "SHOW",
      "actionValue": {},
      "enable": true,
      "sortOrder": 0,
      "conditionTree": [
        {
          "nodeType": "",
          "triggerFieldId": "",
          "triggerCondition": "",
          "triggerValue": {},
          "sortOrder": 0,
          "children": []
        }
      ]
    }
  ]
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

## 查询已发布表单列表及其历史版本

**GET** `/dynamicForm/publishedForms`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `formId` | query | string | 否 | 表单 ID（留空时查询全部已发布表单） |

#### 请求参数 `formId`

**类型:** `string`

##### 请求示例

```

```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListDynamicFormPublishedVersionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListDynamicFormPublishedVersionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | DynamicFormPublishedVersionVO[] | 否 | 响应数据 |
| `data[]` | DynamicFormPublishedVersionVO | 否 | 已发布表单及其历史版本 |
| `data[].formId` | string | 否 | 表单 ID |
| `data[].formName` | string | 否 | 表单名称 |
| `data[].latestVersion` | string | 否 | 最新已发布版本号 |
| `data[].versions` | VersionItem[] | 否 | 历史发布版本列表（按版本号降序） |
| `data[].versions[]` | VersionItem | 否 | 表单发布版本摘要 |
| `data[].versions[].version` | string | 否 | 版本号 |
| `data[].versions[].publishTime` | string | 否 | 发布时间 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "formId": "",
      "formName": "",
      "latestVersion": "",
      "versions": [
        {
          "version": "",
          "publishTime": "2025-01-01 12:00:00"
        }
      ]
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询表单实例详情（含表单结构与各字段回填值）

**GET** `/dynamicForm/instance/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `formInstanceId` | query | string | 是 | 表单实例 ID |

#### 请求参数 `formInstanceId`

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
| 200 | OK | HttpResultDynamicFormVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultDynamicFormVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | DynamicFormVO | 否 | 响应数据 动态表单视图对象 |
| `data.id` | string | 否 | 表单 ID |
| `data.name` | string | 否 | 表单名称 |
| `data.description` | string | 否 | 表单描述 |
| `data.version` | string | 否 | 版本号（DRAFT 或发布数字版本） |
| `data.status` | string | 否 | 状态（0 草稿 / 1 已发布 / -1 已停用） |
| `data.createBy` | string | 否 | 创建人 ID |
| `data.createByName` | string | 否 | 创建人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.fields` | DynamicFormFieldVO[] | 否 | 未分组字段列表 |
| `data.fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.fields[].id` | string | 否 | 字段记录 ID |
| `data.fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `data.fields[].groupId` | string | 否 | 所属分组 ID |
| `data.fields[].title` | string | 否 | 字段标题 |
| `data.fields[].type` | string | 否 | 字段类型 |
| `data.fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
| `data.fields[].required` | string | 否 | 是否必填（1 必填 / 0 选填） |
| `data.fields[].defaultValue` | unknown | 否 | 默认值 |
| `data.fields[].placeholder` | string | 否 | 占位提示 |
| `data.fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `data.fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `data.fields[].options[].label` | string | 否 | 选项显示文本 |
| `data.fields[].options[].value` | string | 否 | 选项值 |
| `data.fields[].options[].visible` | boolean | 否 | 是否可见（默认 true） |
| `data.fields[].options[].children` | DynamicFormOption[] | 否 | 子级选项（级联场景使用） |
| `data.fields[].options[].children[]` | DynamicFormOption (循环引用) | 否 |  |
| `data.fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `data.fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `data.fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `data.fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `data.fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `data.fields[].optionSource.params.*` | unknown | 否 |  |
| `data.fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `data.fields[].optionSource.mapping.listPath` | string | 否 | 候选项数组路径，响应根数组使用 $ |
| `data.fields[].optionSource.mapping.labelPath` | string | 否 | 选项显示文本字段路径 |
| `data.fields[].optionSource.mapping.valuePath` | string | 否 | 选项值字段路径 |
| `data.fields[].optionSource.mapping.childrenPath` | string | 否 | 子选项字段路径（级联使用） |
| `data.fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `data.fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `data.fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `data.fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `data.fields[].pattern` | string | 否 | 正则表达式 |
| `data.fields[].patternTips` | string | 否 | 正则校验提示 |
| `data.fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `data.fields[].sort` | integer/int32 | 否 | 排序 |
| `data.fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `data.fields[].columns[].key` | string | 否 | 列标识 |
| `data.fields[].columns[].title` | string | 否 | 列标题 |
| `data.fields[].props` | unknown | 否 | 组件扩展配置 |
| `data.fields[].visible` | boolean | 否 | 是否可见 |
| `data.fields[].permission` | string | 否 | 运行时字段权限（供流程节点注入） |
| `data.fields[].value` | unknown | 否 | 运行时实例回填值 |
| `data.fields[].displayValue` | unknown | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.fields[].displaySummary` | string | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
| `data.groups` | DynamicFormFieldGroupVO[] | 否 | 字段分组列表 |
| `data.groups[]` | DynamicFormFieldGroupVO | 否 | 动态表单字段分组视图对象 |
| `data.groups[].id` | string | 否 | 分组 ID |
| `data.groups[].name` | string | 否 | 分组名称 |
| `data.groups[].description` | string | 否 | 分组描述 |
| `data.groups[].sort` | integer/int32 | 否 | 分组排序（越小越靠前） |
| `data.groups[].collapsed` | string | 否 | 默认折叠（0 展开 / 1 折叠） |
| `data.groups[].fields` | DynamicFormFieldVO[] | 否 | 分组内字段列表 |
| `data.groups[].fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.groups[].fields[].id` | string | 否 | 字段记录 ID |
| `data.groups[].fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `data.groups[].fields[].groupId` | string | 否 | 所属分组 ID |
| `data.groups[].fields[].title` | string | 否 | 字段标题 |
| `data.groups[].fields[].type` | string | 否 | 字段类型 |
| `data.groups[].fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
| `data.groups[].fields[].required` | string | 否 | 是否必填（1 必填 / 0 选填） |
| `data.groups[].fields[].defaultValue` | unknown | 否 | 默认值 |
| `data.groups[].fields[].placeholder` | string | 否 | 占位提示 |
| `data.groups[].fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `data.groups[].fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `data.groups[].fields[].options[].label` | string (截断) | 否 | 选项显示文本 |
| `data.groups[].fields[].options[].value` | string (截断) | 否 | 选项值 |
| `data.groups[].fields[].options[].visible` | boolean (截断) | 否 | 是否可见（默认 true） |
| `data.groups[].fields[].options[].children` | array (截断) | 否 | 子级选项（级联场景使用） |
| `data.groups[].fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `data.groups[].fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `data.groups[].fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `data.groups[].fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `data.groups[].fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `data.groups[].fields[].optionSource.params.*` | unknown (截断) | 否 |  |
| `data.groups[].fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `data.groups[].fields[].optionSource.mapping.listPath` | string (截断) | 否 | 候选项数组路径，响应根数组使用 $ |
| `data.groups[].fields[].optionSource.mapping.labelPath` | string (截断) | 否 | 选项显示文本字段路径 |
| `data.groups[].fields[].optionSource.mapping.valuePath` | string (截断) | 否 | 选项值字段路径 |
| `data.groups[].fields[].optionSource.mapping.childrenPath` | string (截断) | 否 | 子选项字段路径（级联使用） |
| `data.groups[].fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `data.groups[].fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `data.groups[].fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `data.groups[].fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `data.groups[].fields[].pattern` | string | 否 | 正则表达式 |
| `data.groups[].fields[].patternTips` | string | 否 | 正则校验提示 |
| `data.groups[].fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `data.groups[].fields[].sort` | integer/int32 | 否 | 排序 |
| `data.groups[].fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.groups[].fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `data.groups[].fields[].columns[].key` | string (截断) | 否 | 列标识 |
| `data.groups[].fields[].columns[].title` | string (截断) | 否 | 列标题 |
| `data.groups[].fields[].props` | unknown | 否 | 组件扩展配置 |
| `data.groups[].fields[].visible` | boolean | 否 | 是否可见 |
| `data.groups[].fields[].permission` | string | 否 | 运行时字段权限（供流程节点注入） |
| `data.groups[].fields[].value` | unknown | 否 | 运行时实例回填值 |
| `data.groups[].fields[].displayValue` | unknown | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.groups[].fields[].displaySummary` | string | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
| `data.linkageRules` | DynamicFormLinkageRuleVO[] | 否 | 字段联动规则列表 |
| `data.linkageRules[]` | DynamicFormLinkageRuleVO | 否 | 动态表单字段联动规则视图对象 |
| `data.linkageRules[].id` | string | 否 | 规则 ID |
| `data.linkageRules[].name` | string | 否 | 规则名称 |
| `data.linkageRules[].targetFieldId` | string | 否 | 目标字段 fieldId |
| `data.linkageRules[].actionType` | string | 否 | 动作类型 |
| `data.linkageRules[].actionValue` | unknown | 否 | 动作参数 |
| `data.linkageRules[].enable` | boolean | 否 | 是否启用 |
| `data.linkageRules[].sortOrder` | integer/int32 | 否 | 排序 |
| `data.linkageRules[].conditionTree` | DynamicFormLinkageNodeVO[] | 否 | 条件树根节点列表 |
| `data.linkageRules[].conditionTree[]` | DynamicFormLinkageNodeVO | 否 | 动态表单联动条件节点视图对象 |
| `data.linkageRules[].conditionTree[].id` | string | 否 | 节点 ID |
| `data.linkageRules[].conditionTree[].ruleId` | string | 否 | 所属规则 ID |
| `data.linkageRules[].conditionTree[].parentId` | string | 否 | 父节点 ID |
| `data.linkageRules[].conditionTree[].nodeType` | string | 否 | 节点类型：AND / OR / CONDITION |
| `data.linkageRules[].conditionTree[].triggerFieldId` | string | 否 | 触发字段 fieldId（仅 CONDITION 有效） |
| `data.linkageRules[].conditionTree[].triggerCondition` | string | 否 | 条件运算符（EQ/NE/GT/LT/GE/LE/IN/NOT_IN/EMPTY/NOT_EMPTY/REGEX） |
| `data.linkageRules[].conditionTree[].triggerValue` | unknown | 否 | 触发值（仅 CONDITION 有效） |
| `data.linkageRules[].conditionTree[].sortOrder` | integer/int32 | 否 | 排序 |
| `data.linkageRules[].conditionTree[].children` | DynamicFormLinkageNodeVO[] | 否 | 子节点列表（AND / OR 逻辑节点） |
| `data.linkageRules[].conditionTree[].children[]` | DynamicFormLinkageNodeVO (循环引用) | 否 |  |
| `data.formInstanceId` | string | 否 | 关联表单实例 ID（实例详情回填时有值） |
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
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询动态表单详情（支持按版本号查看历史快照及可选解析动态默认值）

**GET** `/dynamicForm/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | string | 是 | 表单 ID |
| `version` | query | string | 否 | 版本号（已发布表单留空时默认取当前线上版本；草稿/已停用留空默认取 DRAFT） |
| `resolveDefault` | query | boolean | 否 | 是否解析动态默认值并水合默认展示信息（设计态默认 false，填报态传 true） |

#### 请求参数 `id`

**类型:** `string`

##### 请求示例

```
a
```

#### 请求参数 `version`

**类型:** `string`

##### 请求示例

```

```

#### 请求参数 `resolveDefault`

**类型:** `boolean`

##### 请求示例

```
false
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultDynamicFormVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultDynamicFormVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | DynamicFormVO | 否 | 响应数据 动态表单视图对象 |
| `data.id` | string | 否 | 表单 ID |
| `data.name` | string | 否 | 表单名称 |
| `data.description` | string | 否 | 表单描述 |
| `data.version` | string | 否 | 版本号（DRAFT 或发布数字版本） |
| `data.status` | string | 否 | 状态（0 草稿 / 1 已发布 / -1 已停用） |
| `data.createBy` | string | 否 | 创建人 ID |
| `data.createByName` | string | 否 | 创建人昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.fields` | DynamicFormFieldVO[] | 否 | 未分组字段列表 |
| `data.fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.fields[].id` | string | 否 | 字段记录 ID |
| `data.fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `data.fields[].groupId` | string | 否 | 所属分组 ID |
| `data.fields[].title` | string | 否 | 字段标题 |
| `data.fields[].type` | string | 否 | 字段类型 |
| `data.fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
| `data.fields[].required` | string | 否 | 是否必填（1 必填 / 0 选填） |
| `data.fields[].defaultValue` | unknown | 否 | 默认值 |
| `data.fields[].placeholder` | string | 否 | 占位提示 |
| `data.fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `data.fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `data.fields[].options[].label` | string | 否 | 选项显示文本 |
| `data.fields[].options[].value` | string | 否 | 选项值 |
| `data.fields[].options[].visible` | boolean | 否 | 是否可见（默认 true） |
| `data.fields[].options[].children` | DynamicFormOption[] | 否 | 子级选项（级联场景使用） |
| `data.fields[].options[].children[]` | DynamicFormOption (循环引用) | 否 |  |
| `data.fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `data.fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `data.fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `data.fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `data.fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `data.fields[].optionSource.params.*` | unknown | 否 |  |
| `data.fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `data.fields[].optionSource.mapping.listPath` | string | 否 | 候选项数组路径，响应根数组使用 $ |
| `data.fields[].optionSource.mapping.labelPath` | string | 否 | 选项显示文本字段路径 |
| `data.fields[].optionSource.mapping.valuePath` | string | 否 | 选项值字段路径 |
| `data.fields[].optionSource.mapping.childrenPath` | string | 否 | 子选项字段路径（级联使用） |
| `data.fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `data.fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `data.fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `data.fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `data.fields[].pattern` | string | 否 | 正则表达式 |
| `data.fields[].patternTips` | string | 否 | 正则校验提示 |
| `data.fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `data.fields[].sort` | integer/int32 | 否 | 排序 |
| `data.fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `data.fields[].columns[].key` | string | 否 | 列标识 |
| `data.fields[].columns[].title` | string | 否 | 列标题 |
| `data.fields[].props` | unknown | 否 | 组件扩展配置 |
| `data.fields[].visible` | boolean | 否 | 是否可见 |
| `data.fields[].permission` | string | 否 | 运行时字段权限（供流程节点注入） |
| `data.fields[].value` | unknown | 否 | 运行时实例回填值 |
| `data.fields[].displayValue` | unknown | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.fields[].displaySummary` | string | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
| `data.groups` | DynamicFormFieldGroupVO[] | 否 | 字段分组列表 |
| `data.groups[]` | DynamicFormFieldGroupVO | 否 | 动态表单字段分组视图对象 |
| `data.groups[].id` | string | 否 | 分组 ID |
| `data.groups[].name` | string | 否 | 分组名称 |
| `data.groups[].description` | string | 否 | 分组描述 |
| `data.groups[].sort` | integer/int32 | 否 | 分组排序（越小越靠前） |
| `data.groups[].collapsed` | string | 否 | 默认折叠（0 展开 / 1 折叠） |
| `data.groups[].fields` | DynamicFormFieldVO[] | 否 | 分组内字段列表 |
| `data.groups[].fields[]` | DynamicFormFieldVO | 否 | 动态表单字段视图对象 |
| `data.groups[].fields[].id` | string | 否 | 字段记录 ID |
| `data.groups[].fields[].fieldId` | string | 否 | 前端设计字段标识 |
| `data.groups[].fields[].groupId` | string | 否 | 所属分组 ID |
| `data.groups[].fields[].title` | string | 否 | 字段标题 |
| `data.groups[].fields[].type` | string | 否 | 字段类型 |
| `data.groups[].fields[].customType` | string | 否 | 自定义字段二级类型编码（仅 type=CUSTOM 时有效） |
| `data.groups[].fields[].required` | string | 否 | 是否必填（1 必填 / 0 选填） |
| `data.groups[].fields[].defaultValue` | unknown | 否 | 默认值 |
| `data.groups[].fields[].placeholder` | string | 否 | 占位提示 |
| `data.groups[].fields[].options` | DynamicFormOption[] | 否 | 静态候选项 |
| `data.groups[].fields[].options[]` | DynamicFormOption | 否 | 动态表单候选项配置 |
| `data.groups[].fields[].options[].label` | string (截断) | 否 | 选项显示文本 |
| `data.groups[].fields[].options[].value` | string (截断) | 否 | 选项值 |
| `data.groups[].fields[].options[].visible` | boolean (截断) | 否 | 是否可见（默认 true） |
| `data.groups[].fields[].options[].children` | array (截断) | 否 | 子级选项（级联场景使用） |
| `data.groups[].fields[].optionSource` | DynamicFormOptionSource | 否 | 远程选项数据源配置 动态表单选项数据源配置 |
| `data.groups[].fields[].optionSource.type` | string | 否 | 选项来源类型：STATIC / API |
| `data.groups[].fields[].optionSource.url` | string | 否 | 同源相对路径 API 地址，仅 API 模式使用 |
| `data.groups[].fields[].optionSource.method` | string | 否 | 请求方式：GET / POST，仅 API 模式使用 |
| `data.groups[].fields[].optionSource.params` | object | 否 | 静态请求参数 |
| `data.groups[].fields[].optionSource.params.*` | unknown (截断) | 否 |  |
| `data.groups[].fields[].optionSource.mapping` | DynamicFormOptionMapping | 否 | API 响应字段映射配置 动态表单远程选项映射配置 |
| `data.groups[].fields[].optionSource.mapping.listPath` | string (截断) | 否 | 候选项数组路径，响应根数组使用 $ |
| `data.groups[].fields[].optionSource.mapping.labelPath` | string (截断) | 否 | 选项显示文本字段路径 |
| `data.groups[].fields[].optionSource.mapping.valuePath` | string (截断) | 否 | 选项值字段路径 |
| `data.groups[].fields[].optionSource.mapping.childrenPath` | string (截断) | 否 | 子选项字段路径（级联使用） |
| `data.groups[].fields[].minLength` | integer/int32 | 否 | 最小长度 / 最少上传数 |
| `data.groups[].fields[].maxLength` | integer/int32 | 否 | 最大长度 / 最多上传数 |
| `data.groups[].fields[].min` | integer/int32 | 否 | 最小值 / 最少选项或行数 |
| `data.groups[].fields[].max` | integer/int32 | 否 | 最大值 / 最多选项或行数 |
| `data.groups[].fields[].pattern` | string | 否 | 正则表达式 |
| `data.groups[].fields[].patternTips` | string | 否 | 正则校验提示 |
| `data.groups[].fields[].span` | integer/int32 | 否 | 栅格宽度（1-24） |
| `data.groups[].fields[].sort` | integer/int32 | 否 | 排序 |
| `data.groups[].fields[].columns` | DynamicFormTableColumn[] | 否 | 动态表格列定义（仅 TABLE 类型） |
| `data.groups[].fields[].columns[]` | DynamicFormTableColumn | 否 | 动态表格列定义 |
| `data.groups[].fields[].columns[].key` | string (截断) | 否 | 列标识 |
| `data.groups[].fields[].columns[].title` | string (截断) | 否 | 列标题 |
| `data.groups[].fields[].props` | unknown | 否 | 组件扩展配置 |
| `data.groups[].fields[].visible` | boolean | 否 | 是否可见 |
| `data.groups[].fields[].permission` | string | 否 | 运行时字段权限（供流程节点注入） |
| `data.groups[].fields[].value` | unknown | 否 | 运行时实例回填值 |
| `data.groups[].fields[].displayValue` | unknown | 否 | 运行时批量水合的只读展示值（不影响纯净存储值 value） |
| `data.groups[].fields[].displaySummary` | string | 否 | 运行时纯文本摘要（供未知组件降级展示与审批摘要使用） |
| `data.linkageRules` | DynamicFormLinkageRuleVO[] | 否 | 字段联动规则列表 |
| `data.linkageRules[]` | DynamicFormLinkageRuleVO | 否 | 动态表单字段联动规则视图对象 |
| `data.linkageRules[].id` | string | 否 | 规则 ID |
| `data.linkageRules[].name` | string | 否 | 规则名称 |
| `data.linkageRules[].targetFieldId` | string | 否 | 目标字段 fieldId |
| `data.linkageRules[].actionType` | string | 否 | 动作类型 |
| `data.linkageRules[].actionValue` | unknown | 否 | 动作参数 |
| `data.linkageRules[].enable` | boolean | 否 | 是否启用 |
| `data.linkageRules[].sortOrder` | integer/int32 | 否 | 排序 |
| `data.linkageRules[].conditionTree` | DynamicFormLinkageNodeVO[] | 否 | 条件树根节点列表 |
| `data.linkageRules[].conditionTree[]` | DynamicFormLinkageNodeVO | 否 | 动态表单联动条件节点视图对象 |
| `data.linkageRules[].conditionTree[].id` | string | 否 | 节点 ID |
| `data.linkageRules[].conditionTree[].ruleId` | string | 否 | 所属规则 ID |
| `data.linkageRules[].conditionTree[].parentId` | string | 否 | 父节点 ID |
| `data.linkageRules[].conditionTree[].nodeType` | string | 否 | 节点类型：AND / OR / CONDITION |
| `data.linkageRules[].conditionTree[].triggerFieldId` | string | 否 | 触发字段 fieldId（仅 CONDITION 有效） |
| `data.linkageRules[].conditionTree[].triggerCondition` | string | 否 | 条件运算符（EQ/NE/GT/LT/GE/LE/IN/NOT_IN/EMPTY/NOT_EMPTY/REGEX） |
| `data.linkageRules[].conditionTree[].triggerValue` | unknown | 否 | 触发值（仅 CONDITION 有效） |
| `data.linkageRules[].conditionTree[].sortOrder` | integer/int32 | 否 | 排序 |
| `data.linkageRules[].conditionTree[].children` | DynamicFormLinkageNodeVO[] | 否 | 子节点列表（AND / OR 逻辑节点） |
| `data.linkageRules[].conditionTree[].children[]` | DynamicFormLinkageNodeVO (循环引用) | 否 |  |
| `data.formInstanceId` | string | 否 | 关联表单实例 ID（实例详情回填时有值） |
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
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询动态表单全部字段类型元数据（含基础字段与已注册自定义组件）

**GET** `/dynamicForm/fieldTypes`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListFieldTypeDescriptor |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListFieldTypeDescriptor`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | FieldTypeDescriptor[] | 否 | 响应数据 |
| `data[]` | FieldTypeDescriptor | 否 | 动态表单字段类型元数据 |
| `data[].type` | string | 否 | 一级字段类型枚举 |
| `data[].customType` | string | 否 | 自定义字段二级类型编码（基础字段为 null） |
| `data[].category` | string | 否 | 分类：BASIC / CUSTOM |
| `data[].label` | string | 否 | 字段中文名称 |
| `data[].defaultProps` | object | 否 | 默认扩展配置 props |
| `data[].defaultProps.*` | unknown | 否 |  |
| `data[].supportedLinkageActions` | string[] | 否 | 作为联动目标字段时支持的动作类型 |
| `data[].supportedLinkageActions[]` | string | 否 |  |
| `data[].comparableDimensions` | ComparableDimension[] | 否 | 可参与联动与网关条件比较的维度列表 |
| `data[].comparableDimensions[]` | ComparableDimension | 否 | 字段可比较维度描述 |
| `data[].comparableDimensions[].subKey` | string | 否 | 子维度键（空串表示整体） |
| `data[].comparableDimensions[].label` | string | 否 | 维度标签 |
| `data[].comparableDimensions[].valueType` | string | 否 | 维度值类型 |
| `data[].comparableDimensions[].operators` | string[] | 否 | 支持的运算符列表 |
| `data[].comparableDimensions[].operators[]` | string | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "type": "INPUT",
      "customType": "",
      "category": "",
      "label": "",
      "defaultProps": {},
      "supportedLinkageActions": [
        "SHOW"
      ],
      "comparableDimensions": [
        {
          "subKey": "",
          "label": "",
          "valueType": "STRING",
          "operators": [
            ""
          ]
        }
      ]
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

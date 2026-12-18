# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 用户管理

## 动态人员选择器按 ID 回显

**POST** `/user/selectorInitByIds`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `integer/int32[]` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `[]` | integer/int32 | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
[
  0
]
```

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

## 按部门/角色/关键字范围筛选人员选择器

**POST** `/user/selectorByScope`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `UserScopeSelectorDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `orgIds` | integer/int32[] | 否 | 限定部门 ID 列表 |
| `orgIds[]` | integer/int32 | 否 |  |
| `includeSubOrg` | boolean | 否 | 按部门筛选时是否包含下级子部门（默认 true） |
| `roleIds` | integer/int32[] | 否 | 限定角色 ID 列表 |
| `roleIds[]` | integer/int32 | 否 |  |
| `currentUserOrgOnly` | boolean | 否 | 是否仅限当前登录用户所属部门（默认 false） |
| `search` | string | 否 | 关键字模糊搜索（用户名或昵称） |
| `limit` | integer/int32 | 否 | 最大返回条数（默认 50，上限 200） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "orgIds": [
    0
  ],
  "includeSubOrg": true,
  "roleIds": [
    0
  ],
  "currentUserOrgOnly": true,
  "search": "",
  "limit": 0
}
```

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

## 重置用户密码

**POST** `/user/resetPassword`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `userId` | query | integer/int32 | 是 | 用户 ID |

#### 请求参数 `userId`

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

## 分页查询用户

**POST** `/user/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `UserQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `roleId` | integer/int32 | 否 | 角色 ID |
| `orgId` | integer/int32 | 否 | 机构 ID |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "roleId": 0,
  "orgId": 0
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultUserVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultUserVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultUserVO | 否 | 响应数据 分页响应结果 |
| `data.records` | UserVO[] | 否 | 当前页数据列表 |
| `data.records[]` | UserVO | 否 | 用户视图对象 |
| `data.records[].id` | integer/int32 | 否 | 用户 ID |
| `data.records[].username` | string | 否 | 用户名 |
| `data.records[].nickname` | string | 否 | 用户昵称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 更新时间 |
| `data.records[].userExtend` | UserExtendVO | 否 | 用户扩展信息 |
| `data.records[].userExtend.userId` | integer/int32 | 否 | 用户 ID |
| `data.records[].userExtend.sex` | string | 否 | 性别 |
| `data.records[].userExtend.mail` | string | 否 | 邮箱 |
| `data.records[].userExtend.phone` | string | 否 | 手机号 |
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
        "username": "",
        "nickname": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "userExtend": {
          "userId": 0,
          "sex": "",
          "mail": "",
          "phone": ""
        }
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

## 删除用户

**POST** `/user/delete`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `userId` | query | integer/int32 | 是 | 用户 ID |

#### 请求参数 `userId`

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

## 解绑用户角色

**POST** `/user/deleteRole`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `userId` | query | integer/int32 | 是 | 用户 ID |
| `roleId` | query | integer/int32 | 是 | 角色 ID |

#### 请求参数 `userId`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `roleId`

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

## 解绑用户机构

**POST** `/user/deleteOrg`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `userId` | query | integer/int32 | 是 | 用户 ID |
| `orgId` | query | integer/int32 | 是 | 机构 ID |

#### 请求参数 `userId`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `orgId`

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

## 绑定用户角色

**POST** `/user/addRole`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `userId` | query | integer/int32 | 是 | 用户 ID |
| `roleId` | query | integer/int32 | 是 | 角色 ID |

#### 请求参数 `userId`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `roleId`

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

## 绑定用户机构

**POST** `/user/addOrg`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `userId` | query | integer/int32 | 是 | 用户 ID |
| `orgId` | query | integer/int32 | 是 | 机构 ID |

#### 请求参数 `userId`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `orgId`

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

## 用户详情

**GET** `/user/userInfo`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `userId` | query | integer/int32 | 是 | 用户 ID |

#### 请求参数 `userId`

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
| 200 | OK | HttpResultUserVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultUserVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | UserVO | 否 | 响应数据 用户视图对象 |
| `data.id` | integer/int32 | 否 | 用户 ID |
| `data.username` | string | 否 | 用户名 |
| `data.nickname` | string | 否 | 用户昵称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.userExtend` | UserExtendVO | 否 | 用户扩展信息 |
| `data.userExtend.userId` | integer/int32 | 否 | 用户 ID |
| `data.userExtend.sex` | string | 否 | 性别 |
| `data.userExtend.mail` | string | 否 | 邮箱 |
| `data.userExtend.phone` | string | 否 | 手机号 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "id": 0,
    "username": "",
    "nickname": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "userExtend": {
      "userId": 0,
      "sex": "",
      "mail": "",
      "phone": ""
    }
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 动态人员选择器

**GET** `/user/selectorUserWithInfo`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `search` | query | string | 否 | 搜索关键字（用户名或昵称，不传或传空串返回默认前 10 条） |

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

## 用户已绑定角色

**GET** `/user/roles`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `userId` | query | integer/int32 | 是 | 用户 ID |

#### 请求参数 `userId`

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
| 200 | OK | HttpResultListRoleVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListRoleVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | RoleVO[] | 否 | 响应数据 |
| `data[]` | RoleVO | 否 | 角色视图对象 |
| `data[].id` | integer/int32 | 否 | 角色 ID |
| `data[].name` | string | 否 | 角色名称 |
| `data[].admin` | string | 否 | 后台管理权限（0-否，1-是） |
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
      "id": 0,
      "name": "",
      "admin": "",
      "createTime": "2025-01-01 12:00:00",
      "updateTime": "2025-01-01 12:00:00"
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 用户已绑定机构

**GET** `/user/orgs`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `userId` | query | integer/int32 | 是 | 用户 ID |

#### 请求参数 `userId`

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
| 200 | OK | HttpResultListOrgVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListOrgVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | OrgVO[] | 否 | 响应数据 |
| `data[]` | OrgVO | 否 | 组织机构视图对象 |
| `data[].id` | integer/int32 | 否 | 组织 ID |
| `data[].parentId` | integer/int32 | 否 | 父级机构 ID |
| `data[].parentName` | string | 否 | 父级机构名称 |
| `data[].name` | string | 否 | 机构名称 |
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
      "id": 0,
      "parentId": 0,
      "parentName": "",
      "name": "",
      "createTime": "2025-01-01 12:00:00",
      "updateTime": "2025-01-01 12:00:00"
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# 角色管理

## 保存角色及权限配置

**POST** `/role/save`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `RoleSaveDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `role` | RoleUpdateDTO | 是 | 角色信息 角色基础信息更新入参 |
| `role.id` | integer/int32 | 是 | 角色 ID |
| `role.name` | string | 否 | 角色名称 |
| `role.admin` | string | 否 | 后台管理权限（0-否，1-是） |
| `apiPathTree` | ApiPathServerTreeVO[] | 否 | API 路径关系树 |
| `apiPathTree[]` | ApiPathServerTreeVO | 否 | API路径服务树节点 |
| `apiPathTree[].server` | string | 否 | 服务名称 |
| `apiPathTree[].groups` | ApiPathGroupVO[] | 否 | 分组列表 |
| `apiPathTree[].groups[]` | ApiPathGroupVO | 否 | API路径分组节点 |
| `apiPathTree[].groups[].groupName` | string | 否 | 分组名称 |
| `apiPathTree[].groups[].apiPaths` | ApiPathBindVO[] | 否 | 分组下的接口列表 |
| `apiPathTree[].groups[].apiPaths[]` | ApiPathBindVO | 否 | 带绑定状态的 API 路径视图对象 |
| `apiPathTree[].groups[].apiPaths[].path` | string | 否 | API 路径 |
| `apiPathTree[].groups[].apiPaths[].server` | string | 否 | 服务名称 |
| `apiPathTree[].groups[].apiPaths[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `apiPathTree[].groups[].apiPaths[].name` | string | 否 | 接口名称 |
| `apiPathTree[].groups[].apiPaths[].groupName` | string | 否 | 分组名称 |
| `apiPathTree[].groups[].apiPaths[].createTime` | string | 否 | 创建时间 |
| `apiPathTree[].groups[].apiPaths[].updateTime` | string | 否 | 更新时间 |
| `apiPathTree[].groups[].apiPaths[].roleBind` | boolean | 否 | 是否已绑定 |
| `apiPathTree[].groups[].apiPaths[].whiteListStr` | string | 否 | 是否白名单文案 |
| `menuChoose` | integer/int32[] | 否 | 关联菜单 ID 集合 |
| `menuChoose[]` | integer/int32 | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "role": {
    "id": 0,
    "name": "",
    "admin": "0"
  },
  "apiPathTree": [
    {
      "server": "",
      "groups": [
        {
          "groupName": "",
          "apiPaths": [
            {
              "path": "",
              "server": "",
              "whiteList": "",
              "name": "",
              "groupName": "",
              "createTime": "2025-01-01 12:00:00",
              "updateTime": "2025-01-01 12:00:00",
              "roleBind": true,
              "whiteListStr": ""
            }
          ]
        }
      ]
    }
  ],
  "menuChoose": [
    0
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

## 分页查询角色

**POST** `/role/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `RoleQueryDTO` · **必填:** 否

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
| 200 | OK | HttpResultPageResultRoleVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultRoleVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultRoleVO | 否 | 响应数据 分页响应结果 |
| `data.records` | RoleVO[] | 否 | 当前页数据列表 |
| `data.records[]` | RoleVO | 否 | 角色视图对象 |
| `data.records[].id` | integer/int32 | 否 | 角色 ID |
| `data.records[].name` | string | 否 | 角色名称 |
| `data.records[].admin` | string | 否 | 后台管理权限（0-否，1-是） |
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
        "name": "",
        "admin": "",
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

## 强制删除角色（同时解除所有用户/API/菜单关联）

**POST** `/role/destroy`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `roleId` | query | integer/int32 | 是 | 角色 ID |

#### 请求参数 `roleId`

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

## 删除角色

**POST** `/role/delete`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `roleId` | query | integer/int32 | 是 | 角色 ID |

#### 请求参数 `roleId`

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

## 校验角色与接口路径是否匹配

**POST** `/role/allow`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `server` | query | string | 是 | 服务名（spring.application.name） |
| `path` | query | string | 是 | API 路径 |

#### 请求参数 `server`

**类型:** `string`

##### 请求示例

```
a
```

#### 请求参数 `path`

**类型:** `string`

##### 请求示例

```
a
```

### 请求体

**Content-Type:** `application/json` · **类型:** `integer/int32[]` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `[]` | integer/int32 | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
[
  0
]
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

## 新增角色

**POST** `/role/add`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `roleName` | query | string | 是 | 角色名称 |
| `withRole` | query | integer/int32 | 否 | 复制来源角色 ID（可选） |

#### 请求参数 `roleName`

**类型:** `string`

##### 请求示例

```
a
```

#### 请求参数 `withRole`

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
| 200 | OK | HttpResultRoleVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultRoleVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | RoleVO | 否 | 响应数据 角色视图对象 |
| `data.id` | integer/int32 | 否 | 角色 ID |
| `data.name` | string | 否 | 角色名称 |
| `data.admin` | string | 否 | 后台管理权限（0-否，1-是） |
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
    "name": "",
    "admin": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 角色下拉选择器

**GET** `/role/selector`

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

## 角色详情

**GET** `/role/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `roleId` | query | integer/int32 | 是 | 角色 ID |

#### 请求参数 `roleId`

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
| 200 | OK | HttpResultRoleVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultRoleVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | RoleVO | 否 | 响应数据 角色视图对象 |
| `data.id` | integer/int32 | 否 | 角色 ID |
| `data.name` | string | 否 | 角色名称 |
| `data.admin` | string | 否 | 后台管理权限（0-否，1-是） |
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
    "name": "",
    "admin": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## API路径关系树

**GET** `/role/apiPathTree`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListApiPathServerTreeVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListApiPathServerTreeVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ApiPathServerTreeVO[] | 否 | 响应数据 |
| `data[]` | ApiPathServerTreeVO | 否 | API路径服务树节点 |
| `data[].server` | string | 否 | 服务名称 |
| `data[].groups` | ApiPathGroupVO[] | 否 | 分组列表 |
| `data[].groups[]` | ApiPathGroupVO | 否 | API路径分组节点 |
| `data[].groups[].groupName` | string | 否 | 分组名称 |
| `data[].groups[].apiPaths` | ApiPathBindVO[] | 否 | 分组下的接口列表 |
| `data[].groups[].apiPaths[]` | ApiPathBindVO | 否 | 带绑定状态的 API 路径视图对象 |
| `data[].groups[].apiPaths[].path` | string | 否 | API 路径 |
| `data[].groups[].apiPaths[].server` | string | 否 | 服务名称 |
| `data[].groups[].apiPaths[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `data[].groups[].apiPaths[].name` | string | 否 | 接口名称 |
| `data[].groups[].apiPaths[].groupName` | string | 否 | 分组名称 |
| `data[].groups[].apiPaths[].createTime` | string | 否 | 创建时间 |
| `data[].groups[].apiPaths[].updateTime` | string | 否 | 更新时间 |
| `data[].groups[].apiPaths[].roleBind` | boolean | 否 | 是否已绑定 |
| `data[].groups[].apiPaths[].whiteListStr` | string | 否 | 是否白名单文案 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "server": "",
      "groups": [
        {
          "groupName": "",
          "apiPaths": [
            {
              "path": "",
              "server": "",
              "whiteList": "",
              "name": "",
              "groupName": "",
              "createTime": "2025-01-01 12:00:00",
              "updateTime": "2025-01-01 12:00:00",
              "roleBind": true,
              "whiteListStr": ""
            }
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

## 角色关联API路径关系树

**GET** `/role/apiPathTreeWithRole`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `roleId` | query | integer/int32 | 是 | 角色 ID |

#### 请求参数 `roleId`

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
| 200 | OK | HttpResultListApiPathServerTreeVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListApiPathServerTreeVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ApiPathServerTreeVO[] | 否 | 响应数据 |
| `data[]` | ApiPathServerTreeVO | 否 | API路径服务树节点 |
| `data[].server` | string | 否 | 服务名称 |
| `data[].groups` | ApiPathGroupVO[] | 否 | 分组列表 |
| `data[].groups[]` | ApiPathGroupVO | 否 | API路径分组节点 |
| `data[].groups[].groupName` | string | 否 | 分组名称 |
| `data[].groups[].apiPaths` | ApiPathBindVO[] | 否 | 分组下的接口列表 |
| `data[].groups[].apiPaths[]` | ApiPathBindVO | 否 | 带绑定状态的 API 路径视图对象 |
| `data[].groups[].apiPaths[].path` | string | 否 | API 路径 |
| `data[].groups[].apiPaths[].server` | string | 否 | 服务名称 |
| `data[].groups[].apiPaths[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `data[].groups[].apiPaths[].name` | string | 否 | 接口名称 |
| `data[].groups[].apiPaths[].groupName` | string | 否 | 分组名称 |
| `data[].groups[].apiPaths[].createTime` | string | 否 | 创建时间 |
| `data[].groups[].apiPaths[].updateTime` | string | 否 | 更新时间 |
| `data[].groups[].apiPaths[].roleBind` | boolean | 否 | 是否已绑定 |
| `data[].groups[].apiPaths[].whiteListStr` | string | 否 | 是否白名单文案 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "server": "",
      "groups": [
        {
          "groupName": "",
          "apiPaths": [
            {
              "path": "",
              "server": "",
              "whiteList": "",
              "name": "",
              "groupName": "",
              "createTime": "2025-01-01 12:00:00",
              "updateTime": "2025-01-01 12:00:00",
              "roleBind": true,
              "whiteListStr": ""
            }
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

# 机构管理

## 修改机构

**POST** `/org/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `OrgUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 组织 ID |
| `parentId` | integer/int32 | 否 | 父级机构 ID |
| `name` | string | 是 | 机构名称 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "name": "",
  "parentId": 0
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

## 组织机构选择器按 ID 批量回显

**POST** `/org/selectorInitByIds`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `integer/int32[]` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `[]` | integer/int32 | 否 |  |

#### 请求示例

**Content-Type:** `application/json`

```
[
  0
]
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListOrgDisplayVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListOrgDisplayVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | OrgDisplayVO[] | 否 | 响应数据 |
| `data[]` | OrgDisplayVO | 否 | 组织机构选择器回显视图对象 |
| `data[].id` | integer/int32 | 否 | 组织 ID |
| `data[].name` | string | 否 | 机构名称 |
| `data[].parentId` | integer/int32 | 否 | 父级机构 ID |
| `data[].fullPath` | string | 否 | 机构完整路径（以 / 分隔） |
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
      "name": "",
      "parentId": 0,
      "fullPath": "",
      "deleted": true
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 删除机构

**POST** `/org/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 组织 ID |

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

## 分页查询机构

**POST** `/org/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `OrgQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `parentId` | integer/int32 | 否 | 父级机构 ID（不传默认查根节点 -1 下机构） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "parentId": -1
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultOrgVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultOrgVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultOrgVO | 否 | 响应数据 分页响应结果 |
| `data.records` | OrgVO[] | 否 | 当前页数据列表 |
| `data.records[]` | OrgVO | 否 | 组织机构视图对象 |
| `data.records[].id` | integer/int32 | 否 | 组织 ID |
| `data.records[].parentId` | integer/int32 | 否 | 父级机构 ID |
| `data.records[].parentName` | string | 否 | 父级机构名称 |
| `data.records[].name` | string | 否 | 机构名称 |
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
        "parentId": 0,
        "parentName": "",
        "name": "",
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

## 新增机构

**POST** `/org/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `OrgCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `parentId` | integer/int32 | 否 | 父级机构 ID（不传默认为根节点 -1） |
| `name` | string | 是 | 机构名称 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "name": "研发部",
  "parentId": -1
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

## 机构详情

**GET** `/org/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 组织 ID |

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
| 200 | OK | HttpResultOrgVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultOrgVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | OrgVO | 否 | 响应数据 组织机构视图对象 |
| `data.id` | integer/int32 | 否 | 组织 ID |
| `data.parentId` | integer/int32 | 否 | 父级机构 ID |
| `data.parentName` | string | 否 | 父级机构名称 |
| `data.name` | string | 否 | 机构名称 |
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
    "parentId": 0,
    "parentName": "",
    "name": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 查询组织机构树

**GET** `/org/getOrgTree`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultOrgTreeVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultOrgTreeVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | OrgTreeVO | 否 | 响应数据 组织机构树节点 |
| `data.id` | integer/int32 | 否 | 组织 ID |
| `data.name` | string | 否 | 机构名称 |
| `data.parentId` | integer/int32 | 否 | 父级机构 ID |
| `data.parentName` | string | 否 | 父级机构名称 |
| `data.children` | OrgTreeVO[] | 否 | 子机构列表 |
| `data.children[]` | OrgTreeVO (循环引用) | 否 |  |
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
    "parentId": 0,
    "parentName": "",
    "children": []
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

# 菜单管理

## 修改菜单

**POST** `/menu/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `MenuUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 菜单 ID |
| `parentId` | integer/int32 | 否 | 父级菜单 ID |
| `path` | string | 是 | 路由路径 |
| `name` | string | 是 | 菜单名称 |
| `description` | string | 否 | 描述 |
| `icon` | string | 否 | 图标 |
| `sort` | integer/int32 | 否 | 排序 |
| `menuType` | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |
| `whiteList` | string | 否 | 是否白名单（1-是，0-否） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "name": "",
  "path": "",
  "parentId": 0,
  "description": "",
  "icon": "",
  "sort": 0,
  "menuType": 0,
  "whiteList": "0"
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

## 保存菜单及关联API

**POST** `/menu/save`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `MenuSaveDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `menu` | MenuUpdateDTO | 是 | 菜单信息 修改菜单入参 |
| `menu.id` | integer/int32 | 是 | 菜单 ID |
| `menu.parentId` | integer/int32 | 否 | 父级菜单 ID |
| `menu.path` | string | 是 | 路由路径 |
| `menu.name` | string | 是 | 菜单名称 |
| `menu.description` | string | 否 | 描述 |
| `menu.icon` | string | 否 | 图标 |
| `menu.sort` | integer/int32 | 否 | 排序 |
| `menu.menuType` | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |
| `menu.whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `apiPathTree` | ApiPathServerTreeVO[] | 否 | 关联的 API 路径关系树 |
| `apiPathTree[]` | ApiPathServerTreeVO | 否 | API路径服务树节点 |
| `apiPathTree[].server` | string | 否 | 服务名称 |
| `apiPathTree[].groups` | ApiPathGroupVO[] | 否 | 分组列表 |
| `apiPathTree[].groups[]` | ApiPathGroupVO | 否 | API路径分组节点 |
| `apiPathTree[].groups[].groupName` | string | 否 | 分组名称 |
| `apiPathTree[].groups[].apiPaths` | ApiPathBindVO[] | 否 | 分组下的接口列表 |
| `apiPathTree[].groups[].apiPaths[]` | ApiPathBindVO | 否 | 带绑定状态的 API 路径视图对象 |
| `apiPathTree[].groups[].apiPaths[].path` | string | 否 | API 路径 |
| `apiPathTree[].groups[].apiPaths[].server` | string | 否 | 服务名称 |
| `apiPathTree[].groups[].apiPaths[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `apiPathTree[].groups[].apiPaths[].name` | string | 否 | 接口名称 |
| `apiPathTree[].groups[].apiPaths[].groupName` | string | 否 | 分组名称 |
| `apiPathTree[].groups[].apiPaths[].createTime` | string | 否 | 创建时间 |
| `apiPathTree[].groups[].apiPaths[].updateTime` | string | 否 | 更新时间 |
| `apiPathTree[].groups[].apiPaths[].roleBind` | boolean | 否 | 是否已绑定 |
| `apiPathTree[].groups[].apiPaths[].whiteListStr` | string | 否 | 是否白名单文案 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "menu": {
    "id": 0,
    "name": "",
    "path": "",
    "parentId": 0,
    "description": "",
    "icon": "",
    "sort": 0,
    "menuType": 0,
    "whiteList": "0"
  },
  "apiPathTree": [
    {
      "server": "",
      "groups": [
        {
          "groupName": "",
          "apiPaths": [
            {
              "path": "",
              "server": "",
              "whiteList": "",
              "name": "",
              "groupName": "",
              "createTime": "2025-01-01 12:00:00",
              "updateTime": "2025-01-01 12:00:00",
              "roleBind": true,
              "whiteListStr": ""
            }
          ]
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

## 删除菜单

**POST** `/menu/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 菜单 ID |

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

## 分页查询菜单

**POST** `/menu/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `MenuQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `menuType` | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "menuType": -1
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultMenuVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultMenuVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultMenuVO | 否 | 响应数据 分页响应结果 |
| `data.records` | MenuVO[] | 否 | 当前页数据列表 |
| `data.records[]` | MenuVO | 否 | 菜单视图对象 |
| `data.records[].id` | integer/int32 | 否 | 菜单 ID |
| `data.records[].parentId` | integer/int32 | 否 | 父级菜单 ID |
| `data.records[].path` | string | 否 | 路由路径 |
| `data.records[].name` | string | 否 | 菜单名称 |
| `data.records[].description` | string | 否 | 描述 |
| `data.records[].userId` | string | 否 | 创建人 ID |
| `data.records[].icon` | string | 否 | 图标 |
| `data.records[].sort` | integer/int32 | 否 | 排序 |
| `data.records[].menuType` | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |
| `data.records[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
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
        "parentId": 0,
        "path": "",
        "name": "",
        "description": "",
        "userId": "",
        "icon": "",
        "sort": 0,
        "menuType": 0,
        "whiteList": "",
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

## 新增菜单

**POST** `/menu/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `MenuCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `parentId` | integer/int32 | 否 | 父级菜单 ID（默认 -1 后台根，-2 前台根） |
| `path` | string | 是 | 路由路径 |
| `name` | string | 是 | 菜单名称 |
| `description` | string | 否 | 描述 |
| `icon` | string | 否 | 图标 |
| `sort` | integer/int32 | 否 | 排序 |
| `menuType` | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |
| `whiteList` | string | 否 | 是否白名单（1-是，0-否） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "name": "",
  "path": "",
  "parentId": -1,
  "description": "",
  "icon": "",
  "sort": 0,
  "menuType": -1,
  "whiteList": "0"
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

## 当前用户有权限的菜单树

**GET** `/menu/menuTree`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `menuType` | query | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |

#### 请求参数 `menuType`

**类型:** `integer/int32`

##### 请求示例

```
-2
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListMenuTreeVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListMenuTreeVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | MenuTreeVO[] | 否 | 响应数据 |
| `data[]` | MenuTreeVO | 否 | 菜单树节点 |
| `data[].id` | integer/int32 | 否 | 菜单 ID |
| `data[].parentId` | integer/int32 | 否 | 父级菜单 ID |
| `data[].path` | string | 否 | 路由路径 |
| `data[].name` | string | 否 | 菜单名称 |
| `data[].description` | string | 否 | 描述 |
| `data[].userId` | string | 否 | 创建人 ID |
| `data[].icon` | string | 否 | 图标 |
| `data[].sort` | integer/int32 | 否 | 排序 |
| `data[].menuType` | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |
| `data[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `data[].createTime` | string | 否 | 创建时间 |
| `data[].updateTime` | string | 否 | 更新时间 |
| `data[].children` | MenuTreeVO[] | 否 | 子菜单列表 |
| `data[].children[]` | MenuTreeVO (循环引用) | 否 |  |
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
      "parentId": 0,
      "path": "",
      "name": "",
      "description": "",
      "userId": "",
      "icon": "",
      "sort": 0,
      "menuType": 0,
      "whiteList": "",
      "createTime": "2025-01-01 12:00:00",
      "updateTime": "2025-01-01 12:00:00",
      "children": []
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 全部菜单树

**GET** `/menu/menuTreeAll`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `menuType` | query | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |

#### 请求参数 `menuType`

**类型:** `integer/int32`

##### 请求示例

```
-1
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListMenuTreeVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListMenuTreeVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | MenuTreeVO[] | 否 | 响应数据 |
| `data[]` | MenuTreeVO | 否 | 菜单树节点 |
| `data[].id` | integer/int32 | 否 | 菜单 ID |
| `data[].parentId` | integer/int32 | 否 | 父级菜单 ID |
| `data[].path` | string | 否 | 路由路径 |
| `data[].name` | string | 否 | 菜单名称 |
| `data[].description` | string | 否 | 描述 |
| `data[].userId` | string | 否 | 创建人 ID |
| `data[].icon` | string | 否 | 图标 |
| `data[].sort` | integer/int32 | 否 | 排序 |
| `data[].menuType` | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |
| `data[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `data[].createTime` | string | 否 | 创建时间 |
| `data[].updateTime` | string | 否 | 更新时间 |
| `data[].children` | MenuTreeVO[] | 否 | 子菜单列表 |
| `data[].children[]` | MenuTreeVO (循环引用) | 否 |  |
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
      "parentId": 0,
      "path": "",
      "name": "",
      "description": "",
      "userId": "",
      "icon": "",
      "sort": 0,
      "menuType": 0,
      "whiteList": "",
      "createTime": "2025-01-01 12:00:00",
      "updateTime": "2025-01-01 12:00:00",
      "children": []
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 角色已选菜单 ID 集合

**GET** `/menu/menuChoose`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `roleId` | query | integer/int32 | 是 | 角色 ID |
| `menuType` | query | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |

#### 请求参数 `roleId`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `menuType`

**类型:** `integer/int32`

##### 请求示例

```
-1
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListInteger |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListInteger`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | integer/int32[] | 否 | 响应数据 |
| `data[]` | integer/int32 | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    0
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 菜单详情

**GET** `/menu/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 菜单 ID |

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
| 200 | OK | HttpResultMenuVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultMenuVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | MenuVO | 否 | 响应数据 菜单视图对象 |
| `data.id` | integer/int32 | 否 | 菜单 ID |
| `data.parentId` | integer/int32 | 否 | 父级菜单 ID |
| `data.path` | string | 否 | 路由路径 |
| `data.name` | string | 否 | 菜单名称 |
| `data.description` | string | 否 | 描述 |
| `data.userId` | string | 否 | 创建人 ID |
| `data.icon` | string | 否 | 图标 |
| `data.sort` | integer/int32 | 否 | 排序 |
| `data.menuType` | integer/int32 | 否 | 菜单类型（-1 后台，-2 前台） |
| `data.whiteList` | string | 否 | 是否白名单（1-是，0-否） |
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
    "parentId": 0,
    "path": "",
    "name": "",
    "description": "",
    "userId": "",
    "icon": "",
    "sort": 0,
    "menuType": 0,
    "whiteList": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 菜单关联API路径关系树

**GET** `/menu/apiPathTreeWithMenu`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `menuId` | query | integer/int32 | 是 | 菜单 ID |

#### 请求参数 `menuId`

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
| 200 | OK | HttpResultListApiPathServerTreeVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListApiPathServerTreeVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ApiPathServerTreeVO[] | 否 | 响应数据 |
| `data[]` | ApiPathServerTreeVO | 否 | API路径服务树节点 |
| `data[].server` | string | 否 | 服务名称 |
| `data[].groups` | ApiPathGroupVO[] | 否 | 分组列表 |
| `data[].groups[]` | ApiPathGroupVO | 否 | API路径分组节点 |
| `data[].groups[].groupName` | string | 否 | 分组名称 |
| `data[].groups[].apiPaths` | ApiPathBindVO[] | 否 | 分组下的接口列表 |
| `data[].groups[].apiPaths[]` | ApiPathBindVO | 否 | 带绑定状态的 API 路径视图对象 |
| `data[].groups[].apiPaths[].path` | string | 否 | API 路径 |
| `data[].groups[].apiPaths[].server` | string | 否 | 服务名称 |
| `data[].groups[].apiPaths[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `data[].groups[].apiPaths[].name` | string | 否 | 接口名称 |
| `data[].groups[].apiPaths[].groupName` | string | 否 | 分组名称 |
| `data[].groups[].apiPaths[].createTime` | string | 否 | 创建时间 |
| `data[].groups[].apiPaths[].updateTime` | string | 否 | 更新时间 |
| `data[].groups[].apiPaths[].roleBind` | boolean | 否 | 是否已绑定 |
| `data[].groups[].apiPaths[].whiteListStr` | string | 否 | 是否白名单文案 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "server": "",
      "groups": [
        {
          "groupName": "",
          "apiPaths": [
            {
              "path": "",
              "server": "",
              "whiteList": "",
              "name": "",
              "groupName": "",
              "createTime": "2025-01-01 12:00:00",
              "updateTime": "2025-01-01 12:00:00",
              "roleBind": true,
              "whiteListStr": ""
            }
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

# API路径管理

## 更新API路径白名单

**POST** `/apiPath/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ApiPathUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `server` | string | 是 | 服务名称 |
| `path` | string | 是 | API 路径 |
| `whiteList` | string | 是 | 是否白名单（1-是，0-否） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "path": "a",
  "server": "a",
  "whiteList": "0"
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

## 扫描并同步当前服务API路径

**POST** `/apiPath/sync`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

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

## 全量保存API路径

**POST** `/apiPath/saveBatch`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `server` | query | string | 是 | 服务名称（spring.application.name） |

#### 请求参数 `server`

**类型:** `string`

##### 请求示例

```
a
```

### 请求体

**Content-Type:** `application/json` · **类型:** `ApiPathSaveDTO[]` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `[]` | ApiPathSaveDTO | 否 | API 路径保存入参 |
| `[].path` | string | 是 | API 路径 |
| `[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `[].name` | string | 否 | 接口名称 |
| `[].groupName` | string | 否 | 分组名称 |

#### 请求示例

**Content-Type:** `application/json`

```
[
  {
    "path": "a",
    "whiteList": "0",
    "name": "",
    "groupName": ""
  }
]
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

## 分页查询API路径

**POST** `/apiPath/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ApiPathQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `roleId` | integer/int32 | 否 | 角色 ID（筛选指定角色可访问的接口） |
| `server` | string | 否 | 服务名称 |
| `groupName` | string | 否 | 分组名称 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "roleId": 0,
  "server": "",
  "groupName": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultApiPathVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultApiPathVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultApiPathVO | 否 | 响应数据 分页响应结果 |
| `data.records` | ApiPathVO[] | 否 | 当前页数据列表 |
| `data.records[]` | ApiPathVO | 否 | API 路径视图对象 |
| `data.records[].path` | string | 否 | API 路径 |
| `data.records[].server` | string | 否 | 服务名称 |
| `data.records[].whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `data.records[].name` | string | 否 | 接口名称 |
| `data.records[].groupName` | string | 否 | 分组名称 |
| `data.records[].createTime` | string | 否 | 创建时间 |
| `data.records[].updateTime` | string | 否 | 更新时间 |
| `data.records[].whiteListStr` | string | 否 | 是否白名单文案 |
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
        "path": "",
        "server": "",
        "whiteList": "",
        "name": "",
        "groupName": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00",
        "whiteListStr": ""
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

## 服务/分组选择器

**GET** `/apiPath/selector`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `server` | query | string | 否 | 服务名称（不传查服务列表，传则查该服务下的分组列表） |

#### 请求参数 `server`

**类型:** `string`

##### 请求示例

```

```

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

## API路径详情

**GET** `/apiPath/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `server` | query | string | 是 | 服务名称 |
| `path` | query | string | 是 | API 路径 |

#### 请求参数 `server`

**类型:** `string`

##### 请求示例

```
a
```

#### 请求参数 `path`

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
| 200 | OK | HttpResultApiPathVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultApiPathVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ApiPathVO | 否 | 响应数据 API 路径视图对象 |
| `data.path` | string | 否 | API 路径 |
| `data.server` | string | 否 | 服务名称 |
| `data.whiteList` | string | 否 | 是否白名单（1-是，0-否） |
| `data.name` | string | 否 | 接口名称 |
| `data.groupName` | string | 否 | 分组名称 |
| `data.createTime` | string | 否 | 创建时间 |
| `data.updateTime` | string | 否 | 更新时间 |
| `data.whiteListStr` | string | 否 | 是否白名单文案 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "path": "",
    "server": "",
    "whiteList": "",
    "name": "",
    "groupName": "",
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00",
    "whiteListStr": ""
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 服务-分组级联列表

**GET** `/apiPath/cascadeServerGroup`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListCascade |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListCascade`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | Cascade[] | 否 | 响应数据 |
| `data[]` | Cascade | 否 | 通用级联选择节点 |
| `data[].value` | string | 否 | 节点值 |
| `data[].label` | string | 否 | 节点显示文本 |
| `data[].children` | Cascade[] | 否 | 子节点列表 |
| `data[].children[]` | Cascade (循环引用) | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": [
    {
      "value": "",
      "label": "",
      "children": []
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

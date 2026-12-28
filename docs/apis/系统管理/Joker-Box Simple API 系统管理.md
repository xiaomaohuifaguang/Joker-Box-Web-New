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
| `data[].builtIn` | boolean | 否 | 是否系统内置角色（内置角色禁止删除） |
| `data[].permissionReadonly` | boolean | 否 | 权限配置是否只读（系统全权限角色置灰权限/API/admin 开关，仅允许改名） |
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
      "builtIn": true,
      "permissionReadonly": true,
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
| `permissionIds` | integer/int32[] | 否 | 关联权限节点 ID 集合（全端合并提交，后端自动补齐 ROLE 祖先链） |
| `permissionIds[]` | integer/int32 | 否 |  |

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
  "permissionIds": [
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
| `data.records[].builtIn` | boolean | 否 | 是否系统内置角色（内置角色禁止删除） |
| `data.records[].permissionReadonly` | boolean | 否 | 权限配置是否只读（系统全权限角色置灰权限/API/admin 开关，仅允许改名） |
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
        "builtIn": true,
        "permissionReadonly": true,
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
| `data.builtIn` | boolean | 否 | 是否系统内置角色（内置角色禁止删除） |
| `data.permissionReadonly` | boolean | 否 | 权限配置是否只读（系统全权限角色置灰权限/API/admin 开关，仅允许改名） |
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
    "builtIn": true,
    "permissionReadonly": true,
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
| `data.builtIn` | boolean | 否 | 是否系统内置角色（内置角色禁止删除） |
| `data.permissionReadonly` | boolean | 否 | 权限配置是否只读（系统全权限角色置灰权限/API/admin 开关，仅允许改名） |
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
    "builtIn": true,
    "permissionReadonly": true,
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

# 权限管理

## 修改权限节点

**POST** `/permission/update`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `PermissionUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer/int32 | 是 | 节点 ID |
| `parentId` | integer/int32 | 否 | 父节点 ID（禁止跨端移动或成环） |
| `scope` | string | 否 | 所属端（ADMIN/FRONT，不允许跨端变更） |
| `type` | string | 是 | 节点类型（DIR/MENU/ROUTE/BUTTON） |
| `name` | string | 是 | 节点展示名称 |
| `code` | string | 否 | 权限标识码（BUTTON 必填且全局唯一） |
| `path` | string | 否 | 前端路由路径（MENU/ROUTE 必填，DIR 可选，BUTTON 强制为空） |
| `activeMenu` | string | 否 | 仅 ROUTE 使用：侧边栏高亮菜单 path |
| `icon` | string | 否 | 图标 |
| `sort` | integer/int32 | 否 | 同级升序排序 |
| `accessMode` | string | 否 | 访问策略（ROLE/LOGIN/PUBLIC；ADMIN 端禁配 PUBLIC） |
| `status` | string | 否 | 状态（1-启用，0-停用） |
| `description` | string | 否 | 备注说明 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "id": 0,
  "name": "",
  "type": "a",
  "parentId": 0,
  "scope": "",
  "code": "",
  "path": "",
  "activeMenu": "",
  "icon": "",
  "sort": 0,
  "accessMode": "",
  "status": "0",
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

## 切换权限节点启用/停用状态

**POST** `/permission/toggleStatus`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 权限节点 ID |
| `status` | query | string | 是 | 目标状态（1-启用，0-停用） |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `status`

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

## 保存权限节点及关联API

**POST** `/permission/save`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `PermissionSaveDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `permission` | PermissionUpdateDTO | 是 | 权限节点信息 修改权限资源节点入参 |
| `permission.id` | integer/int32 | 是 | 节点 ID |
| `permission.parentId` | integer/int32 | 否 | 父节点 ID（禁止跨端移动或成环） |
| `permission.scope` | string | 否 | 所属端（ADMIN/FRONT，不允许跨端变更） |
| `permission.type` | string | 是 | 节点类型（DIR/MENU/ROUTE/BUTTON） |
| `permission.name` | string | 是 | 节点展示名称 |
| `permission.code` | string | 否 | 权限标识码（BUTTON 必填且全局唯一） |
| `permission.path` | string | 否 | 前端路由路径（MENU/ROUTE 必填，DIR 可选，BUTTON 强制为空） |
| `permission.activeMenu` | string | 否 | 仅 ROUTE 使用：侧边栏高亮菜单 path |
| `permission.icon` | string | 否 | 图标 |
| `permission.sort` | integer/int32 | 否 | 同级升序排序 |
| `permission.accessMode` | string | 否 | 访问策略（ROLE/LOGIN/PUBLIC；ADMIN 端禁配 PUBLIC） |
| `permission.status` | string | 否 | 状态（1-启用，0-停用） |
| `permission.description` | string | 否 | 备注说明 |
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
  "permission": {
    "id": 0,
    "name": "",
    "type": "a",
    "parentId": 0,
    "scope": "",
    "code": "",
    "path": "",
    "activeMenu": "",
    "icon": "",
    "sort": 0,
    "accessMode": "",
    "status": "0",
    "description": ""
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

## 删除权限节点

**POST** `/permission/remove`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 权限节点 ID |
| `cascadeButtons` | query | boolean | 否 | 仅含按钮子节点时是否级联删除按钮 |

#### 请求参数 `id`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `cascadeButtons`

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

## 分页查询权限节点

**POST** `/permission/queryPage`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `PermissionQueryDTO` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `size` | integer/int64 | 否 | 每页条数（1~100，默认 10） |
| `current` | integer/int64 | 否 | 当前页码（从 1 开始，默认 1） |
| `search` | string | 否 | 通用搜索关键字 |
| `scope` | string | 否 | 所属端（ADMIN/FRONT） |
| `type` | string | 否 | 节点类型（DIR/MENU/ROUTE/BUTTON） |
| `status` | string | 否 | 状态（1-启用，0-停用） |
| `accessMode` | string | 否 | 访问策略（ROLE/LOGIN/PUBLIC） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "size": 10,
  "current": 1,
  "search": "",
  "scope": "ADMIN",
  "type": "",
  "status": "",
  "accessMode": ""
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPageResultPermissionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPageResultPermissionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PageResultPermissionVO | 否 | 响应数据 分页响应结果 |
| `data.records` | PermissionVO[] | 否 | 当前页数据列表 |
| `data.records[]` | PermissionVO | 否 | 权限资源视图对象 |
| `data.records[].id` | integer/int32 | 否 | 节点 ID |
| `data.records[].parentId` | integer/int32 | 否 | 父节点 ID（0 表示根节点） |
| `data.records[].scope` | string | 否 | 所属端（ADMIN/FRONT） |
| `data.records[].type` | string | 否 | 节点类型（DIR/MENU/ROUTE/BUTTON） |
| `data.records[].name` | string | 否 | 节点展示名称 |
| `data.records[].code` | string | 否 | 权限标识码 |
| `data.records[].path` | string | 否 | 前端路由路径 |
| `data.records[].activeMenu` | string | 否 | 侧边栏高亮菜单路径（仅 ROUTE 使用） |
| `data.records[].icon` | string | 否 | 图标 |
| `data.records[].sort` | integer/int32 | 否 | 同级升序排序 |
| `data.records[].accessMode` | string | 否 | 访问策略（ROLE/LOGIN/PUBLIC） |
| `data.records[].status` | string | 否 | 状态（1-启用，0-停用） |
| `data.records[].description` | string | 否 | 备注说明 |
| `data.records[].createBy` | integer/int32 | 否 | 创建人用户 ID |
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
        "scope": "",
        "type": "",
        "name": "",
        "code": "",
        "path": "",
        "activeMenu": "",
        "icon": "",
        "sort": 0,
        "accessMode": "",
        "status": "",
        "description": "",
        "createBy": 0,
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

## 批量拖拽排序/改挂

**POST** `/permission/batchSort`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `PermissionBatchSortDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `[]` | PermissionSortItemDTO[] | 是 | 待更新节点排序项列表（至少包含一项） |
| `[][]` | PermissionSortItemDTO | 否 | 权限节点排序项 |
| `[][].id` | integer/int32 | 是 | 节点 ID |
| `[][].parentId` | integer/int32 | 是 | 目标父节点 ID（根节点为 0） |
| `[][].sort` | integer/int32 | 是 | 目标排序值 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "items": [
    {
      "id": 0,
      "parentId": 0,
      "sort": 0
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

## 新增权限节点

**POST** `/permission/add`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `PermissionCreateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `parentId` | integer/int32 | 否 | 父节点 ID（默认 0 表示根节点） |
| `scope` | string | 否 | 所属端（ADMIN/FRONT；父节点 > 0 时自动继承父节点 scope） |
| `type` | string | 是 | 节点类型（DIR/MENU/ROUTE/BUTTON） |
| `name` | string | 是 | 节点展示名称 |
| `code` | string | 否 | 权限标识码（BUTTON 必填且全局唯一，如 system:user:add） |
| `path` | string | 否 | 前端路由路径（MENU/ROUTE 必填，DIR 可选，BUTTON 强制为空） |
| `activeMenu` | string | 否 | 仅 ROUTE 使用：进入该非菜单路由时侧边栏高亮的菜单 path |
| `icon` | string | 否 | 图标 |
| `sort` | integer/int32 | 否 | 同级升序排序 |
| `accessMode` | string | 否 | 访问策略（ROLE/LOGIN/PUBLIC；ADMIN 端禁配 PUBLIC） |
| `status` | string | 否 | 状态（1-启用，0-停用） |
| `description` | string | 否 | 备注说明 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "name": "",
  "type": "MENU",
  "parentId": 0,
  "scope": "ADMIN",
  "code": "",
  "path": "",
  "activeMenu": "",
  "icon": "",
  "sort": 0,
  "accessMode": "ROLE",
  "status": "1",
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

## 权限资源管理树（完整四类节点）

**GET** `/permission/tree`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `scope` | query | string | 否 | 所属端（ADMIN 后台，FRONT 前台） |
| `includeDisabled` | query | boolean | 否 | 是否包含已停用及祖先停用节点 |

#### 请求参数 `scope`

**类型:** `string`

##### 请求示例

```
ADMIN
```

#### 请求参数 `includeDisabled`

**类型:** `boolean`

##### 请求示例

```
true
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultListPermissionTreeVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultListPermissionTreeVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PermissionTreeVO[] | 否 | 响应数据 |
| `data[]` | PermissionTreeVO | 否 | 权限资源管理树节点 |
| `data[].id` | integer/int32 | 否 | 节点 ID |
| `data[].parentId` | integer/int32 | 否 | 父节点 ID（0 表示根节点） |
| `data[].scope` | string | 否 | 所属端（ADMIN/FRONT） |
| `data[].type` | string | 否 | 节点类型（DIR/MENU/ROUTE/BUTTON） |
| `data[].name` | string | 否 | 节点展示名称 |
| `data[].code` | string | 否 | 权限标识码 |
| `data[].path` | string | 否 | 前端路由路径 |
| `data[].activeMenu` | string | 否 | 侧边栏高亮菜单路径（仅 ROUTE 使用） |
| `data[].icon` | string | 否 | 图标 |
| `data[].sort` | integer/int32 | 否 | 同级升序排序 |
| `data[].accessMode` | string | 否 | 访问策略（ROLE/LOGIN/PUBLIC） |
| `data[].status` | string | 否 | 状态（1-启用，0-停用） |
| `data[].description` | string | 否 | 备注说明 |
| `data[].createBy` | integer/int32 | 否 | 创建人用户 ID |
| `data[].createTime` | string | 否 | 创建时间 |
| `data[].updateTime` | string | 否 | 更新时间 |
| `data[].effectiveEnabled` | boolean | 否 | 有效启用状态（自身及全部祖先均为启用时为 true） |
| `data[].children` | PermissionTreeVO[] | 否 | 子节点列表 |
| `data[].children[]` | PermissionTreeVO (循环引用) | 否 |  |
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
      "scope": "",
      "type": "",
      "name": "",
      "code": "",
      "path": "",
      "activeMenu": "",
      "icon": "",
      "sort": 0,
      "accessMode": "",
      "status": "",
      "description": "",
      "createBy": 0,
      "createTime": "2025-01-01 12:00:00",
      "updateTime": "2025-01-01 12:00:00",
      "effectiveEnabled": true,
      "children": []
    }
  ],
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 角色已选权限节点集合

**GET** `/permission/roleChoose`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `roleId` | query | integer/int32 | 是 | 角色 ID |
| `scope` | query | string | 否 | 所属端（ADMIN 后台，FRONT 前台） |

#### 请求参数 `roleId`

**类型:** `integer/int32`

##### 请求示例

```
0
```

#### 请求参数 `scope`

**类型:** `string`

##### 请求示例

```
ADMIN
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultRolePermissionChooseVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultRolePermissionChooseVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | RolePermissionChooseVO | 否 | 响应数据 角色已选权限节点回显 |
| `data.checkedIds` | integer/int32[] | 否 | 已选中的实质节点（MENU/ROUTE/BUTTON）及全选 DIR 节点 ID 列表 |
| `data.checkedIds[]` | integer/int32 | 否 |  |
| `data.halfCheckedIds` | integer/int32[] | 否 | 部分子孙被选中的半选 DIR 节点 ID 列表 |
| `data.halfCheckedIds[]` | integer/int32 | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "checkedIds": [
      0
    ],
    "halfCheckedIds": [
      0
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 当前用户按端访问权限快照

**GET** `/permission/myAccess`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `scope` | query | string | 否 | 所属端（ADMIN 后台，FRONT 前台） |

#### 请求参数 `scope`

**类型:** `string`

##### 请求示例

```
FRONT
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultUserAccessVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultUserAccessVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | UserAccessVO | 否 | 响应数据 当前用户访问权限快照 |
| `data.scope` | string | 否 | 所属端（ADMIN/FRONT） |
| `data.menus` | PermissionNavTreeVO[] | 否 | 侧边栏导航菜单树（已裁剪空目录） |
| `data.menus[]` | PermissionNavTreeVO | 否 | 导航菜单树节点 |
| `data.menus[].id` | integer/int32 | 否 | 节点 ID |
| `data.menus[].parentId` | integer/int32 | 否 | 父节点 ID |
| `data.menus[].type` | string | 否 | 节点类型（DIR/MENU） |
| `data.menus[].name` | string | 否 | 展示名称 |
| `data.menus[].path` | string | 否 | 前端路由路径 |
| `data.menus[].icon` | string | 否 | 图标 |
| `data.menus[].description` | string | 否 | 描述说明 |
| `data.menus[].sort` | integer/int32 | 否 | 排序值 |
| `data.menus[].children` | PermissionNavTreeVO[] | 否 | 子菜单列表 |
| `data.menus[].children[]` | PermissionNavTreeVO (循环引用) | 否 |  |
| `data.routes` | PermissionRouteVO[] | 否 | 已授权路由列表（MENU + ROUTE） |
| `data.routes[]` | PermissionRouteVO | 否 | 已授权路由视图对象 |
| `data.routes[].id` | integer/int32 | 否 | 节点 ID |
| `data.routes[].parentId` | integer/int32 | 否 | 父节点 ID |
| `data.routes[].type` | string | 否 | 节点类型（MENU/ROUTE） |
| `data.routes[].name` | string | 否 | 展示名称 |
| `data.routes[].path` | string | 否 | 前端路由路径 |
| `data.routes[].activeMenu` | string | 否 | 侧边栏高亮菜单路径（ROUTE 缺省时后端自动回溯最近 MENU 祖先） |
| `data.routes[].icon` | string | 否 | 图标 |
| `data.routes[].description` | string | 否 | 描述说明 |
| `data.buttonCodes` | string[] | 否 | 已授权按钮权限码集合 |
| `data.buttonCodes[]` | string | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "scope": "",
    "menus": [
      {
        "id": 0,
        "parentId": 0,
        "type": "",
        "name": "",
        "path": "",
        "icon": "",
        "description": "",
        "sort": 0,
        "children": []
      }
    ],
    "routes": [
      {
        "id": 0,
        "parentId": 0,
        "type": "",
        "name": "",
        "path": "",
        "activeMenu": "",
        "icon": "",
        "description": ""
      }
    ],
    "buttonCodes": [
      ""
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 权限节点详情

**GET** `/permission/info`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | query | integer/int32 | 是 | 权限节点 ID |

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
| 200 | OK | HttpResultPermissionVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPermissionVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PermissionVO | 否 | 响应数据 权限资源视图对象 |
| `data.id` | integer/int32 | 否 | 节点 ID |
| `data.parentId` | integer/int32 | 否 | 父节点 ID（0 表示根节点） |
| `data.scope` | string | 否 | 所属端（ADMIN/FRONT） |
| `data.type` | string | 否 | 节点类型（DIR/MENU/ROUTE/BUTTON） |
| `data.name` | string | 否 | 节点展示名称 |
| `data.code` | string | 否 | 权限标识码 |
| `data.path` | string | 否 | 前端路由路径 |
| `data.activeMenu` | string | 否 | 侧边栏高亮菜单路径（仅 ROUTE 使用） |
| `data.icon` | string | 否 | 图标 |
| `data.sort` | integer/int32 | 否 | 同级升序排序 |
| `data.accessMode` | string | 否 | 访问策略（ROLE/LOGIN/PUBLIC） |
| `data.status` | string | 否 | 状态（1-启用，0-停用） |
| `data.description` | string | 否 | 备注说明 |
| `data.createBy` | integer/int32 | 否 | 创建人用户 ID |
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
    "scope": "",
    "type": "",
    "name": "",
    "code": "",
    "path": "",
    "activeMenu": "",
    "icon": "",
    "sort": 0,
    "accessMode": "",
    "status": "",
    "description": "",
    "createBy": 0,
    "createTime": "2025-01-01 12:00:00",
    "updateTime": "2025-01-01 12:00:00"
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 权限节点关联API路径关系树

**GET** `/permission/apiPathTree`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `permissionId` | query | integer/int32 | 是 | 权限节点 ID |

#### 请求参数 `permissionId`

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

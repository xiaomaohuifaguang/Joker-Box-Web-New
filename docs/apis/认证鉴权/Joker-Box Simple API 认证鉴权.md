# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 认证鉴权

## 更新当前用户个人资料

**POST** `/auth/updateUserInfo`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ProfileUpdateDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `username` | string | 否 | 登录账号（可选，修改后会校验格式和唯一性并使旧令牌失效） |
| `nickname` | string | 否 | 用户昵称 |
| `sex` | string | 否 | 性别 |
| `phone` | string | 否 | 手机号 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "username": "",
  "nickname": "",
  "sex": "",
  "phone": ""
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

## 账号注册

**POST** `/auth/register`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `RegisterDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `username` | string | 是 | 登录账号（字母开头，4~20 位字母、数字或下划线） |
| `password` | string | 是 | 登录密码（8~20 位可见字符） |
| `nickname` | string | 否 | 用户昵称（不传默认同用户名） |
| `mail` | string | 是 | 邮箱 |
| `code` | string | 是 | 邮箱验证码 |
| `sex` | string | 否 | 性别（男/女/未知） |
| `phone` | string | 否 | 手机号 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "code": "a",
  "mail": "a",
  "password": "a",
  "username": "a",
  "nickname": "",
  "sex": "",
  "phone": ""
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

## 发送邮箱验证码

**POST** `/auth/mailCode`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `mail` | query | string | 是 | 收件人邮箱 |

#### 请求参数 `mail`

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

## 退出登录

**POST** `/auth/logout`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `Authorization` | header | string | 否 |  |

#### 请求参数 `Authorization`

**类型:** `string`

##### 请求示例

```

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

## 账号密码登录（获取 Token）

**POST** `/auth/getToken`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `LoginDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `username` | string | 是 | 登录账号 |
| `password` | string | 是 | 登录密码 |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "password": "a",
  "username": "admin"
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

## 校验令牌并获取登录用户

**POST** `/auth/getLoginUserByToken`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `TokenVerifyDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `token` | string | 是 | 待校验的 JWT 令牌（可带或不带 Bearer 前缀） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "token": "a"
}
```

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultLoginUser |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultLoginUser`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | LoginUser | 否 | 响应数据 |
| `data.userId` | integer/int32 | 否 |  |
| `data.username` | string | 否 |  |
| `data.nickname` | string | 否 |  |
| `data.roleIds` | integer/int32[] | 否 |  |
| `data.roleIds[]` | integer/int32 | 否 |  |
| `data.orgIds` | integer/int32[] | 否 |  |
| `data.orgIds[]` | integer/int32 | 否 |  |
| `data.admin` | boolean | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "userId": 0,
    "username": "",
    "nickname": "",
    "roleIds": [
      0
    ],
    "orgIds": [
      0
    ],
    "admin": true
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 修改当前用户密码

**POST** `/auth/changePassword`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `application/json` · **类型:** `ChangePasswordDTO` · **必填:** 是

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oldPassword` | string | 是 | 原密码 |
| `newPassword` | string | 是 | 新密码（8~20 位可见字符） |

#### 请求示例

**Content-Type:** `application/json`

```
{
  "newPassword": "a",
  "oldPassword": "a"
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

## 上传当前用户头像

**POST** `/auth/avatarUpload`

### 请求参数

_无请求参数_

### 请求体

**Content-Type:** `multipart/form-data` · **类型:** `object` · **必填:** 否

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `uploadFile` | string/binary | 是 | 头像图片文件 |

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

## 获取当前登录用户信息

**GET** `/auth/userInfo`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultCurrentUserVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultCurrentUserVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | CurrentUserVO | 否 | 响应数据 当前登录用户完整信息 |
| `data.userId` | integer/int32 | 否 | 用户 ID |
| `data.username` | string | 否 | 登录账号 |
| `data.nickname` | string | 否 | 用户昵称 |
| `data.admin` | boolean | 否 | 是否管理员 |
| `data.roles` | RoleVO[] | 否 | 角色列表 |
| `data.roles[]` | RoleVO | 否 | 角色视图对象 |
| `data.roles[].id` | integer/int32 | 否 | 角色 ID |
| `data.roles[].name` | string | 否 | 角色名称 |
| `data.roles[].admin` | string | 否 | 后台管理权限（0-否，1-是） |
| `data.roles[].createTime` | string | 否 | 创建时间 |
| `data.roles[].updateTime` | string | 否 | 更新时间 |
| `data.orgs` | OrgVO[] | 否 | 所属机构列表 |
| `data.orgs[]` | OrgVO | 否 | 组织机构视图对象 |
| `data.orgs[].id` | integer/int32 | 否 | 组织 ID |
| `data.orgs[].parentId` | integer/int32 | 否 | 父级机构 ID |
| `data.orgs[].parentName` | string | 否 | 父级机构名称 |
| `data.orgs[].name` | string | 否 | 机构名称 |
| `data.orgs[].createTime` | string | 否 | 创建时间 |
| `data.orgs[].updateTime` | string | 否 | 更新时间 |
| `data.sex` | string | 否 | 性别 |
| `data.mail` | string | 否 | 邮箱 |
| `data.phone` | string | 否 | 手机号 |
| `data.authPaths` | string[] | 否 | 已授权前端路由路径列表 |
| `data.authPaths[]` | string | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "userId": 0,
    "username": "",
    "nickname": "",
    "admin": true,
    "roles": [
      {
        "id": 0,
        "name": "",
        "admin": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00"
      }
    ],
    "orgs": [
      {
        "id": 0,
        "parentId": 0,
        "parentName": "",
        "name": "",
        "createTime": "2025-01-01 12:00:00",
        "updateTime": "2025-01-01 12:00:00"
      }
    ],
    "sex": "",
    "mail": "",
    "phone": "",
    "authPaths": [
      ""
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 获取用户头像

**GET** `/auth/avatar`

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
| 200 | OK |  |

---

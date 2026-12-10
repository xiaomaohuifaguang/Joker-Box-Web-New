# Joker-Box Simple API

**版本:** 1.0.0

Joker-Box 核心服务接口文档

# 统计中心

## 近 N 天每日新增用户折线图（默认近 7 天）

**GET** `/statisticalCenter/peopleCreateByDay`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `days` | query | integer/int32 | 否 | 统计天数（1~90，默认 7） |

#### 请求参数 `days`

**类型:** `integer/int32`

##### 请求示例

```
7
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultChartDataVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultChartDataVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ChartDataVO | 否 | 响应数据 图表数据视图对象 |
| `data.xdata` | string[] | 否 | X 轴标签集合 |
| `data.xdata[]` | string | 否 |  |
| `data.ydata` | integer/int64[] | 否 | Y 轴数值集合 |
| `data.ydata[]` | integer/int64 | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "xdata": [
      ""
    ],
    "ydata": [
      0
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 用户总数与今日新增统计

**GET** `/statisticalCenter/peopleCount`

### 请求参数

_无请求参数_

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultPeopleCountVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultPeopleCountVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | PeopleCountVO | 否 | 响应数据 用户概览统计视图对象 |
| `data.total` | integer/int64 | 否 | 用户总数 |
| `data.todayRegister` | integer/int64 | 否 | 今日新增注册用户数 |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "total": 0,
    "todayRegister": 0
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

## 接口请求次数 Top N 统计（默认前 10）

**GET** `/statisticalCenter/apiReqTotal`

### 请求参数

| 参数名 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `limit` | query | integer/int32 | 否 | 返回条数上限（1~50，默认 10） |

#### 请求参数 `limit`

**类型:** `integer/int32`

##### 请求示例

```
10
```

### 请求体

_无请求体_

### 响应结构

| 状态码 | 说明 | Schema |
| --- | --- | --- |
| 200 | OK | HttpResultChartDataVO |

#### 状态码 `200`

**Content-Type:** `*/*` · **类型:** `HttpResultChartDataVO`

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `code` | integer/int64 | 否 | 状态码（200 表示成功） |
| `data` | ChartDataVO | 否 | 响应数据 图表数据视图对象 |
| `data.xdata` | string[] | 否 | X 轴标签集合 |
| `data.xdata[]` | string | 否 |  |
| `data.ydata` | integer/int64[] | 否 | Y 轴数值集合 |
| `data.ydata[]` | integer/int64 | 否 |  |
| `msg` | string | 否 | 响应消息 |
| `timestamp` | integer/int64 | 否 | 响应时间戳（毫秒） |

#### 响应示例 `200`

**Content-Type:** `*/*`

```
{
  "code": 200,
  "data": {
    "xdata": [
      ""
    ],
    "ydata": [
      0
    ]
  },
  "msg": "请求成功",
  "timestamp": 0
}
```

---

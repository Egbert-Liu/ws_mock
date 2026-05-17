# WebSocket 测试平台 - 产品需求文档

> 📅 文档版本：v2.16 | 最后更新：2026-05-17

---

## 📋 目录

- [一、项目概述](#一项目概述)
- [二、核心功能模块](#二核心功能模块)
- [三、系统架构](#三系统架构)
- [四、数据库设计](#四数据库设计)
- [五、接口设计](#五接口设计)
- [六、前端交互规范](#六前端交互规范)
- [七、业务流程](#七业务流程)
- [八、技术实现](#八技术实现)
- [九、开发指南](#九开发指南)
- [十、更新记录](#十更新记录)

---

## 一、项目概述

### 1.1 项目简介

WebSocket 测试平台是一个用于测试和调试 WebSocket 通信的综合性工具，支持消息模板管理、响应规则配置、策略脚本执行等功能。

### 1.2 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端 | React + Ant Design | UI 组件库 |
| 后端 | FastAPI + SQLAlchemy | Python Web 框架 |
| 数据库 | MySQL | 关系型数据库 |
| 认证 | JWT + Argon2 | Token + 密码哈希 |

### 1.3 项目结构

```
ws_mock_buddy/
├── frontend/                 # 前端项目
│   ├── src/
│   │   ├── pages/           # 页面组件
│   │   │   ├── TestCaseManage.jsx    # 用例管理
│   │   │   ├── TestCaseForm.jsx       # 用例表单
│   │   │   ├── TemplateManage.jsx     # 模板管理
│   │   │   ├── RuleManage.jsx         # 规则管理
│   │   │   ├── StrategyManage.jsx     # 策略管理
│   │   │   ├── ToolResponseManage.jsx # 工具响应管理
│   │   │   └── Sidebar.jsx             # 右侧边栏
│   │   ├── context/         # React Context
│   │   │   ├── AuthContext.jsx
│   │   │   ├── WebSocketContext.jsx
│   │   │   └── TemplateContext.jsx  # 🆕 模板数据共享
│   │   ├── hooks/           # 自定义 Hooks 🆕
│   │   │   └── useVariables.js    # 全局变量管理
│   │   ├── api/             # API 请求模块
│   │   └── utils/            # 工具函数
│   └── .env                  # 前端环境配置
│
├── backend/                  # 后端项目
│   ├── routers/              # API 路由
│   ├── models/               # 数据库模型
│   ├── schemas/              # Pydantic Schema
│   ├── main.py               # 应用入口
│   └── .env                  # 后端环境配置
│
└── 需求文档md.md             # 本文档
```

---

## 二、核心功能模块

### 2.1 功能模块总览

```
┌─────────────────────────────────────────────────────────────────┐
│                        WebSocket 测试平台                         │
├───────────────┬─────────────────────────┬───────────────────────┤
│   用例管理     │      消息模板管理        │     策略管理           │
│   ┌─────────┐ │      ┌─────────┐        │      ┌─────────┐       │
│   │ 列表/筛选 │ │      │ CRUD   │        │      │ 脚本编辑 │       │
│   │ 新建/编辑 │ │      │ 格式化  │        │      │ 变量插值 │       │
│   │ 一键测试 │ │      │ 关联引用│        │      │ 参数配置 │       │
│   └─────────┘ │      └─────────┘        │      └─────────┘       │
├───────────────┼─────────────────────────┼───────────────────────┤
│   响应规则     │      工具响应管理        │     权限控制           │
│   ┌─────────┐ │      ┌─────────┐        │      ┌─────────┐       │
│   │ 条件配置 │ │      │ CRUD   │        │      │ 用户隔离 │       │
│   │ 策略/模板│ │      │ 快速查询│        │      │ Token认证│       │
│   │ AND/OR  │ │      │        │        │      │         │       │
│   └─────────┘ │      └─────────┘        │      └─────────┘       │
└───────────────┴─────────────────────────┴───────────────────────┘
```

### 2.2 模块详细说明

#### 🎯 用例管理 (`TestCaseManage.jsx`)

| 功能 | 说明 | 状态 |
|------|------|------|
| 左侧筛选 | 按模块、状态筛选用例 | ✅ |
| 用例表格 | 展示标题、模块、状态、创建人、时间 | ✅ |
| 分页/刷新 | 支持分页和列表刷新 | ✅ |
| 新建用例 | 创建新的测试用例 | ✅ |
| 编辑用例 | 修改已有用例配置 | ✅ |
| 查看详情 | 查看完整用例信息 | ✅ |
| 删除用例 | 删除不需要的用例 | ✅ |
| 复制用例 | 快速复制用例 | ✅ |
| 一键测试 | 加载用例到右侧执行测试 | ✅ |
| 从当前配置创建 🆕 | 读取右侧面板配置快速创建用例 | ✅ |
| 布局重构 🆕 | 左右两块撑满底部，右侧独立滚动 | ✅ |

#### 📝 消息模板管理 (`TemplateManage.jsx`)

| 功能 | 说明 | 状态 |
|------|------|------|
| 模板列表 | 展示所有消息模板 | ✅ |
| 创建模板 | 新建消息模板 | ✅ |
| 编辑模板 | 修改模板内容 | ✅ |
| 删除模板 | 删除模板 | ✅ |
| 查看详情 | 查看模板完整信息 | ✅ |
| JSON 格式化 | 支持 JSON 格式化展示 | ✅ |
| 自动刷新 | 创建后刷新到第一页 | ✅ |
| 实时同步 | 保存后自动同步到侧边栏 | ✅ |

#### ⚙️ 响应规则管理 (`RuleManage.jsx`)

| 功能 | 说明 | 状态 |
|------|------|------|
| 规则列表 | 展示所有响应规则（按优先级排序） | ✅ |
| 创建规则 | 配置触发条件和响应 | ✅ |
| 编辑规则 | 修改规则配置 | ✅ |
| 删除规则 | 删除规则 | ✅ |
| 查看详情 | 查看规则完整信息 | ✅ |
| 条件组合 | 支持 AND/OR 逻辑组合 | ✅ |
| 策略关联 | 可关联策略脚本执行 | ✅ |
| 模板关联 | 可直接关联消息模板 | ✅ |
| 多选支持 | 侧边栏支持多选规则 | ✅ |
| 优先级字段 🆕 | 支持设置规则优先级（1-9999） | ✅ |
| 优先级显示 | 列表显示 P 值，区分颜色 | ✅ |

#### 📜 策略管理 (`StrategyManage.jsx`)

| 功能 | 说明 | 状态 |
|------|------|------|
| 策略列表 | 展示所有策略 | ✅ |
| 创建策略 | 新建策略脚本 | ✅ |
| 编辑策略 | 修改策略内容 | ✅ |
| 删除策略 | 删除策略 | ✅ |
| 查看详情 | 查看策略完整信息 | ✅ |
| 变量插值 | 支持 `{{变量名}}` 格式 | ✅ |
| 参数配置 | JSON 格式参数管理 | ✅ |
| 格式化按钮 | JSON 参数格式化 | ✅ |

#### 🔧 工具响应管理 (`ToolResponseManage.jsx`)

| 功能 | 说明 | 状态 |
|------|------|------|
| 响应列表 | 展示所有工具响应 | ✅ |
| 创建响应 | 添加工具响应 | ✅ |
| 编辑响应 | 修改响应内容 | ✅ |
| 删除响应 | 删除响应 | ✅ |
| 查看详情 | 查看响应完整信息 | ✅ |
| 快速查询 | 支持关键词搜索 | ✅ |

#### 🔐 权限控制

| 功能 | 说明 | 状态 |
|------|------|------|
| 自动注册 | 首次登录自动创建用户 | ✅ |
| 用户验证 | 已存在用户验证登录 | ✅ |
| 数据隔离 | 按 create_by 隔离数据 | ✅ |
| Token 认证 | JWT Token 认证机制 | ✅ |

---

## 三、系统架构

### 3.1 整体架构图

```
                          ┌─────────────────┐
                          │   Browser       │
                          │   (React App)   │
                          └────────┬────────┘
                                   │ HTTP/WebSocket
                          ┌────────▼────────┐
                          │   FastAPI       │
                          │   Backend       │
                          ├─────────────────┤
                          │  JWT Auth       │
                          │  Routers        │
                          │  Schemas        │
                          └────────┬────────┘
                                   │
                          ┌────────▼────────┐
                          │   SQLite        │
                          │   Database      │
                          └─────────────────┘
```

### 3.2 前端状态管理

```
┌──────────────────────────────────────────────────────────────┐
│                    React Application                           │
├──────────────────┬───────────────────┬─────────────────────┤
│   AuthContext    │ WebSocketContext   │  TemplateContext 🆕 │
│   ┌───────────┐  │  ┌─────────────┐  │  ┌───────────────┐  │
│   │ user_id   │  │  │ connected   │  │  │ templates[]   │  │
│   │ token     │  │  │ messages[]  │  │  │ refresh()     │  │
│   │ login()   │  │  │ connect()   │  │  │ loadTemplates │  │
│   │ logout()  │  │  │ disconnect()│  │  └───────────────┘  │
│   └───────────┘  │  │ send()      │  │                     │
│                  │  └─────────────┘  │                     │
└──────────────────┴───────────────────┴─────────────────────┘
```

### 3.3 后端模块划分

```
backend/
├── main.py              # 应用入口，CORS 配置
├── database.py          # 数据库连接配置
├── models/              # SQLAlchemy 模型
│   ├── user.py
│   ├── test_case.py     # [已更新] 心跳配置字段
│   ├── message_template.py
│   ├── response_rule.py
│   ├── strategy.py
│   └── tool_response.py
├── schemas/             # Pydantic Schema
│   ├── user.py
│   ├── test_case.py     # [已更新] 心跳配置字段
│   ├── message_template.py
│   ├── response_rule.py
│   ├── strategy.py
│   └── tool_response.py
├── routers/             # API 路由
│   ├── auth.py
│   ├── test_cases.py    # [已更新] 心跳配置 API
│   ├── message_templates.py
│   ├── response_rules.py
│   ├── strategies.py
│   └── tool_responses.py
└── auth.py              # JWT/密码认证
```

---

## 四、数据库设计

### 4.1 ER 关系图

```
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│    users     │       │  test_cases   │       │message_templa │
│──────────────│       │──────────────│       │───────│───────│
│ user_id (PK) │◄──────│ create_by(FK) │       │template_id(PK)│
│ username     │       │ case_id (PK) │       │ name         │
│ created_at   │       │ title        │       │ content      │
└──────────────┘       │ module       │       │ description  │
                        │ status       │       │ create_by(FK)│
                        │ config (JSON)│       └──────────────┘
                        │ description  │                │
                        └──────┬───────┘                │
                               │                        │
                        ┌──────▼───────┐          ┌──────▼───────┐
                        │response_rules│          │   strategies │
                        │──────────────│          │───────│──────│
                        │ rule_id (PK) │          │strat_id(PK) │
                        │ name         │          │ name        │
                        │ conditions   │          │ description │
                        │ is_use_strat │          │ script      │
                        │ strategy_id  │◄─────────│ param (JSON)│
                        │ template_id  │          │ create_by(FK)│
                        │ create_by(FK)│          └──────────────┘
                        └──────────────┘
                                │
                        ┌───────▼────────┐
                        │ tool_responses │
                        │─────────────── │
                        │ id (PK)        │
                        │ tool_id        │
                        │ tool_name      │
                        │ response       │
                        │ create_by(FK)  │
                        └────────────────┘
```

### 4.2 表结构详情

#### ① 用户表 (users)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| user_id | INTEGER | PK, AUTO | 主键 |
| username | VARCHAR(50) | UNIQUE, NOT NULL | 用户名 |
| password_hash | VARCHAR(255) | NOT NULL | 密码哈希 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

#### ② 用例表 (test_cases) 🆕 已更新

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| case_id | INTEGER | PK, AUTO | 主键 |
| title | VARCHAR(100) | NOT NULL, UNIQUE | 用例标题（唯一） |
| module | VARCHAR(50) | NOT NULL | 所属模块 |
| status | VARCHAR(20) | NOT NULL | draft/active/disabled |
| config | JSON | - | 连接配置 |
| description | TEXT | - | 功能描述 |
| create_by | INTEGER | FK → users | 创建人 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |
| **heartbeat_enabled** | INTEGER | DEFAULT 0 | **🆕 心跳启用** |
| **heartbeat_interval** | INTEGER | DEFAULT 30000 | **🆕 心跳间隔(ms)** |
| **heartbeat_template_id** | INTEGER | NULLABLE | **🆕 心跳模板ID** |

#### ③ 消息模板表 (message_templates)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| template_id | INTEGER | PK, AUTO | 主键 |
| name | VARCHAR(100) | NOT NULL, UNIQUE | 模板名称（唯一） |
| content | TEXT | NOT NULL | 消息内容 |
| description | TEXT | - | 用途说明 |
| create_by | INTEGER | FK → users | 创建人 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

#### ④ 响应规则表 (response_rules)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| rule_id | INTEGER | PK, AUTO | 主键 |
| name | VARCHAR(100) | NOT NULL, UNIQUE | 规则名称（唯一） |
| trigger_condition | TEXT | JSON | 触发条件 |
| description | TEXT | - | 规则说明 |
| is_use_strategy | BOOLEAN | DEFAULT FALSE | 是否启用策略 |
| strategy_id | INTEGER | FK → strategies | 关联策略 |
| template_id | INTEGER | FK → templates | 关联模板 |
| create_by | INTEGER | FK → users | 创建人 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

#### ⑤ 策略表 (strategies)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| strategy_id | INTEGER | PK, AUTO | 主键 |
| name | VARCHAR(100) | NOT NULL, UNIQUE | 策略名称（唯一） |
| description | TEXT | - | 策略说明 |
| script_content | TEXT | - | Python 脚本 |
| script_param | JSON | - | 脚本参数 |
| create_by | INTEGER | FK → users | 创建人 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

#### ⑥ 工具响应表 (tool_responses)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INTEGER | PK, AUTO | 主键 |
| tool_id | INTEGER | NOT NULL | 工具ID |
| tool_name | VARCHAR(100) | NOT NULL, UNIQUE | 工具名称（唯一） |
| description | TEXT | - | 功能说明 |
| response | TEXT | NOT NULL | 响应内容 |
| create_by | INTEGER | FK → users | 创建人 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

#### ⑦ 连接表 (connections) 🆕

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| connection_id | INTEGER | PK, AUTO | 主键 |
| connection_name | VARCHAR(100) | NOT NULL, UNIQUE | 连接名称（唯一） |
| config | JSON | NOT NULL | 连接配置 |
| user_id | INTEGER | FK → users | 用户ID |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

---

## 五、接口设计

### 5.1 认证接口

#### POST /api/auth/login
> 用户登录（自动注册）

**请求：**
```json
{
  "username": "string",
  "password": "string"
}
```

**响应：**
```json
{
  "access_token": "string",
  "token_type": "bearer",
  "user_id": 1,
  "username": "string"
}
```

### 5.2 用例接口

#### GET /api/test-cases
> 获取用例列表

**查询参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| page | int | 页码 |
| page_size | int | 每页数量 |
| module | string | 模块筛选 |
| status | string | 状态筛选 |

#### POST /api/test-cases
> 创建用例 🆕 支持心跳配置

**请求：**
```json
{
  "title": "string",
  "module": "string",
  "status": "draft|active|disabled",
  "config": {
    "ws_url": "ws://localhost:8080",
    "connection_name": "测试连接",
    "auth_token": "optional-token",
    "global_variables": {}
  },
  "description": "string",
  "heartbeat_enabled": false,
  "heartbeat_interval": 30000,
  "heartbeat_template_id": null
}
```

#### GET /api/test-cases/{id}
> 获取用例详情

#### PUT /api/test-cases/{id}
> 更新用例 🆕 支持心跳配置

#### DELETE /api/test-cases/{id}
> 删除用例

### 5.3 消息模板接口

#### GET /api/message-templates
> 获取模板列表

#### POST /api/message-templates
> 创建模板

#### GET /api/message-templates/all
> 获取所有模板（用于下拉选择）

### 5.4 响应规则接口

#### GET /api/response-rules
> 获取规则列表

#### POST /api/response-rules
> 创建规则

#### GET /api/response-rules/all
> 获取所有规则（用于下拉选择）

### 5.5 策略接口

#### GET /api/strategies
> 获取策略列表

#### POST /api/strategies
> 创建策略

#### GET /api/strategies/all
> 获取所有策略（用于下拉选择）

### 5.6 工具响应接口

#### GET /api/tool-responses
> 获取工具响应列表

#### POST /api/tool-responses
> 创建工具响应

---

## 六、前端交互规范

### 6.1 页面布局

```
┌────────────────────────────────────────────────────────────────┐
│                         Header / Nav                            │
├──────────┬─────────────────────────────────┬───────────────────┤
│          │                                 │                   │
│  左侧     │           中间区域              │      右侧          │
│  筛选器   │         列表/表格               │     操作区         │
│          │                                 │                   │
│ ┌──────┐ │  ┌─────────────────────────┐  │ ┌───────────────┐ │
│ │ 模块  │ │  │                         │  │ │ WS 连接配置   │ │
│ ├──────┤ │  │                         │  │ ├───────────────┤ │
│ │ 状态  │ │  │     数据表格            │  │ │ 消息发送      │ │
│ └──────┘ │  │                         │  │ ├───────────────┤ │
│          │  │                         │  │ │ 消息模板      │ │
│          │  └─────────────────────────┘  │ ├───────────────┤ │
│          │                                 │ │ 心跳配置 🆕   │ │
│          │  ┌─────────────────────────┐  │ ├───────────────┤ │
│          │  │     分页控件             │  │ │ 响应规则      │ │
│          │  └─────────────────────────┘  │ ├───────────────┤ │
│          │                                 │ │ 全局变量      │ │
│          │                                 │ └───────────────┘ │
└──────────┴─────────────────────────────────┴───────────────────┘
```

### 6.2 右侧边栏功能区 🆕 增强版

#### 📡 WebSocket 连接配置
```
┌─────────────────────────────────┐
│ WebSocket 连接                   │
├─────────────────────────────────┤
│ 连接地址: [ws://localhost:8080 ] │
│ 连接名称: [测试连接            ] │
│ Auth Token: [                 ] │
│                                 │
│ [ 连接 ]  [ 断开 ]              │
│ 状态: ● 已连接 / ○ 未连接       │
└─────────────────────────────────┘
```

#### 📤 消息发送
```
┌─────────────────────────────────┐
│ 消息发送                         │
├─────────────────────────────────┤
│ [                              ] │
│ [         消息内容              ] │
│                                 │
│ [ 发送 ] [ 清空 ]               │
└─────────────────────────────────┘
```

#### 📋 消息模板选择 🆕
```
┌─────────────────────────────────┐
│ 消息模板                         │
├─────────────────────────────────┤
│ 选择模板: [ 🔍 搜索模板...    ▼] │
│                                 │
│ ┌─────────────────────────────┐ │
│ │ 预览内容:                   │ │
│ │ {                         │ │
│ │   "type": "message",       │ │
│ │   "content": "..."         │ │
│ │ }                         │ │
│ └─────────────────────────────┘ │
│                                 │
│ [ 发送模板消息 ]                │
└─────────────────────────────────┘
```

#### 💓 心跳配置 🆕 新增
```
┌─────────────────────────────────┐
│ 心跳配置                   [🔘] │
├─────────────────────────────────┤
│ 启用心跳:  [开关]               │
│                                 │
│ 心跳间隔: [ 30000    ] 毫秒     │
│                                 │
│ 心跳模板: [ 🔍 选择模板...   ▼] │
│                                 │
│ ┌─────────────────────────────┐ │
│ │ 心跳内容预览:                │ │
│ │ {                           │ │
│ │   "type": "heartbeat"       │ │
│ │ }                           │ │
│ └─────────────────────────────┘ │
│                                 │
│ [ 立即发送心跳 ]                │
└─────────────────────────────────┘
```

#### ⚡ 响应规则 🆕 动态加载
```
┌─────────────────────────────────┐
│ 响应规则                         │
├─────────────────────────────────┤
│ 选择规则: [ 🔍 搜索规则...    ▼] │
│                                 │
│ ┌─────────────────────────────┐ │
│ │ 规则详情:                    │ │
│ │ • 触发条件: 包含 "error"     │ │
│ │ • 响应方式: 发送模板         │ │
│ │ • 关联模板: 错误提示模板      │ │
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

#### 🔧 全局变量
```
┌─────────────────────────────────┐
│ 全局变量                         │
├─────────────────────────────────┤
│ ┌─────────┬─────────┬────────┐ │
│ │ 变量名   │  值      │ 操作   │ │
│ ├─────────┼─────────┼────────┤ │
│ │ api_key │ xxx...  │ [删除] │ │
│ │ user_id │ 1001    │ [删除] │ │
│ └─────────┴─────────┴────────┘ │
│                                 │
│ [+ 添加变量]                     │
└─────────────────────────────────┘
```

### 6.3 列表页面通用规范

| 规范 | 说明 |
|------|------|
| 刷新按钮 | 每个列表页右上角有刷新按钮 |
| 新建成功 | 刷新到第一页 |
| 错误提示 | 格式化 Pydantic 验证错误 |
| 查看详情 | 所有记录支持查看详情弹窗 |

### 6.4 JSON 输入规范

```
┌─────────────────────────────────┐
│ JSON 配置                       │
├─────────────────────────────────┤
│ {                               │
│   "key": "value",               │
│   "nested": {                   │
│     "inner": true              │
│   }                             │
│ }                               │
│                                 │
│ [ 格式化 ]  [ 校验 ]            │
│ ⚠️ JSON 格式错误，请检查        │
└─────────────────────────────────┘
```

### 6.5 响应规则条件类型

| 条件类型 | 操作符 | 说明 | 示例 |
|----------|--------|------|------|
| **比较类** | `=` | 等于 | `status = "active"` |
| | `!=` | 不等于 | `code != 200` |
| | `>`, `>=` | 大于/大于等于 | `count >= 10` |
| | `<`, `<=` | 小于/小于等于 | `price < 100` |
| **字符串类** | 包含 | 包含子串 | `msg 包含 "error"` |
| | 不包含 | 不包含子串 | `msg 不包含 "fail"` |
| | 开头是 | 前缀匹配 | `name 开头是 "test_"` |
| | 结尾是 | 后缀匹配 | `ext 结尾是 ".json"` |
| | 正则匹配 | 正则表达式 | `email 正则 "^\\w+@"` |
| **存在类** | 存在 | JSON 路径存在 | `$.data 存在` |
| | 不存在 | JSON 路径不存在 | `$.error 不存在` |
| | 为空 | 值为空 | `value 为空` |
| | 不为空 | 值非空 | `value 不为空` |

---

## 七、业务流程

### 7.1 用例测试流程

```
┌─────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ 选择用例 │───►│ 加载配置    │───►│ 建立连接    │───►│ 收发消息    │
└─────────┘    └─────────────┘    └─────────────┘    └──────┬──────┘
                                                             │
     ┌───────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ 模板发送    │───►│ 心跳发送 🆕  │───►│ 规则匹配    │───►│ 响应处理    │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

### 7.2 规则匹配流程

```
收到消息
    │
    ▼
遍历关联规则
    │
    ▼
检查触发条件 ───┬─── 条件满足 ───► 执行策略脚本 OR 发送模板消息
    │              │
    │         ┌────┴────┐
    │         │         │
    ▼         ▼         ▼
   ...    策略模式   模板模式
```

### 7.3 权限控制流程

```
用户登录
    │
    ▼
首次登录？ ── 是 ──► 自动注册用户
    │
    否
    │
    ▼
验证密码 ── 失败 ──► 返回错误
    │
  成功
    │
    ▼
生成 JWT Token
    │
    ▼
所有 API 请求携带 Token
    │
    ▼
后端校验 create_by/user_id
    │
    ▼
返回该用户的数据
```

### 7.4 资源权限控制 🆕 新增

**权限模型：**

| 角色 | 查看 | 使用/复制 | 编辑 | 删除 |
|------|------|----------|------|------|
| 创建者 | ✅ | ✅ | ✅ | ✅ |
| 其他用户 | ✅ | ✅ | ❌ | ❌ |

**权限判断逻辑：**
```javascript
const isCreator = user && record.create_by === user.user_id

// 操作列渲染
<Space>
  <Button icon={<EyeOutlined />} />      {/* 所有用户可见 */}
  <Button icon={<CopyOutlined />} />     {/* 所有用户可见 */}
  {isCreator && (
    <>
      <Button icon={<EditOutlined />} />  {/* 仅创建者 */}
      <Button icon={<DeleteOutlined />} /> {/* 仅创建者 */}
    </>
  )}
</Space>
```

**后端权限控制：**
- **列表/详情接口**：不过滤用户，所有用户可见
- **创建接口**：自动设置 create_by 为当前用户
- **编辑/删除接口**：校验 create_by === user_id，仅创建者可操作

### 7.5 字段唯一性约束 🆕 新增

**唯一性约束表：**

| 模块 | 字段 | 约束说明 |
|------|------|---------|
| 用例管理 | title（用例标题） | 全局唯一 |
| 消息模板 | name（模板名称） | 全局唯一 |
| 响应规则 | name（规则名称） | 全局唯一 |
| 策略管理 | name（策略名称） | 全局唯一 |
| 工具响应 | tool_name（工具名称） | 全局唯一 |
| 连接管理 | connection_name（连接名称） | 全局唯一 |

**验证逻辑：**
- 创建时：检查名称是否已存在，存在则返回 `400: {detail: "xxx名称已存在"}`
- 更新时：检查新名称是否与其他记录冲突（排除自身），冲突则返回 `400: {detail: "xxx名称已存在"}`
- 复制时：自动处理名称唯一性，循环尝试生成不重复名称（如 "xxx (副本)", "xxx (副本 2)", "xxx (副本 3)"...）

---

## 八、技术实现

### 8.1 API 响应格式

**成功响应：**
```json
// 列表接口
{
  "data": [...],
  "total": 100,
  "page": 1,
  "page_size": 10
}

// 单条接口
{
  "id": 1,
  "name": "string",
  ...
}
```

**错误响应：**
```json
{
  "detail": [
    {
      "loc": ["body", "field"],
      "msg": "field required",
      "type": "value_error"
    }
  ]
}
```

### 8.2 前端 API 调用

```javascript
// api/testCase.js
export const getTestCases = (params) => 
  request.get('/api/test-cases', { params });

export const createTestCase = (data) => 
  request.post('/api/test-cases', data);

export const updateTestCase = (id, data) => 
  request.put(`/api/test-cases/${id}`, data);

// api/template.js
export const getAllTemplates = () => 
  request.get('/api/message-templates/all');

// api/rule.js
export const getAllRules = () => 
  request.get('/api/response-rules/all');
```

### 8.3 密码认证

```python
# backend/auth.py
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)
```

### 8.4 JWT 认证

```python
# backend/auth.py
from jose import JWTError, jwt
from datetime import datetime, timedelta

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = "HS256"

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
```

---

## 九、开发指南

### 9.1 环境配置

#### 前端配置 (frontend/.env)
```env
REACT_APP_API_URL=http://localhost:8000
```

#### 后端配置 (backend/.env)
```env
DATABASE_URL=sqlite:///./ws_test.db
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_DAYS=7
```

### 9.2 启动开发服务

#### 后端启动
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

#### 前端启动
```bash
cd frontend
npm install
npm start
```

### 9.3 数据库迁移

> ⚠️ **重要**：当修改数据库模型后（如新增 heartbeat 字段），需要重启后端服务以创建新的数据库列。

**自动迁移：** FastAPI + SQLAlchemy 会在应用启动时自动创建/更新表结构。

**手动迁移（如需）：**
```python
# 在 Python 控制台执行
from backend.database import engine
from backend.models import test_case

# 导入所有模型以确保注册
import backend.models.user
import backend.models.test_case
# ...

# 创建所有表
from sqlalchemy import inspect
inspector = inspect(engine)
for table_name in inspector.get_table_names():
    print(f"Table: {table_name}")
```

### 9.4 新增功能开发流程

1. **数据库模型** → `backend/models/`
2. **Schema 定义** → `backend/schemas/`
3. **API 路由** → `backend/routers/`
4. **前端 API** → `frontend/src/api/`
5. **页面组件** → `frontend/src/pages/`
6. **测试验证**

### 9.5 代码规范

| 规范 | 说明 |
|------|------|
| 命名 | 驼峰命名 (camelCase) |
| 组件 | 大驼峰 (PascalCase) |
| 常量 | 全大写 + 下划线 |
| API 路径 |  kebab-case (`/test-cases`) |

---

## 十、更新记录

### 📅 2026-05-17 (v2.16)

#### 🚀 用例管理布局重构与"从当前配置创建"功能

**功能说明：**

1. **用例管理页面布局重构**
   - 左侧：用例列表（表格+分页）
   - 右侧：配置面板（用例编辑表单）
   - 两块区域撑满页面底部，独立滚动互不影响

2. **"从当前配置创建"按钮**
   - 位于用例列表右上角
   - 点击后自动读取当前右侧控制面板的所有配置
   - 包括：WebSocket 连接配置、全局变量、选中的消息模板和响应规则
   - 自动填充到右侧编辑表单，用户只需填写基本信息后保存

3. **布局技术实现**
   - 使用 `<aside className="config-panel">` 包裹右侧 Card
   - 外层 div 不设置 `overflow: hidden`（否则会阻止子元素滚动）
   - CSS 模块 `.content` 设置 `overflow: visible`（允许内容溢出滚动）
   - `.config-panel` 设置 `overflow-y: auto` 产生独立滚动条

4. **Select 组件 null 值修复**
   - 过滤掉 `template_id` 和 `rule_id` 为 `null` 的选项
   - 避免 Ant Design Select 组件的 `value` 为 null 导致的警告

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `frontend/src/pages/TestCaseManage.jsx` | 布局重构，添加 aside + className="config-panel"，新增 handleCreateFromConfig 函数 |
| `frontend/src/components/forms/TestCaseForm.jsx` | 过滤 null 值选项，移除默认心跳 template_id: null |
| `frontend/src/index.css` | 添加 `.config-panel` 样式规则 |
| `frontend/src/components/Layout/index.module.css` | `.content` 设置 `overflow: visible` |

**布局结构：**

```
┌──────────────────────────────────────────────────────────────────┐
│                          Header / Nav                            │
├──────────┬─────────────────────────────────────┬──────────────────┤
│          │           TabNav                     │                  │
│          ├─────────────────────────────────────┤                  │
│          │                                     │   <aside>        │
│          │   ┌───────────────────────────┐     │   .config-panel  │
│          │   │      用例列表 Card         │     │   (420px 宽度)   │
│          │   │  ┌─────────────────────┐  │     │                  │
│          │   │  │    Table 表格       │  │     │   ┌──────────┐   │
│          │   │  │                     │  │     │   │ 编辑表单  │   │
│          │   │  └─────────────────────┘  │     │   │          │   │
│          │   │  ┌─────────────────────┐  │     │   │ 滚动区域  │   │
│          │   │  │      分页控件        │  │     │   │ (overflow)│   │
│          │   │  └─────────────────────┘  │     │   └──────────┘   │
│          │   └───────────────────────────┘     │                  │
└──────────┴─────────────────────────────────────┴──────────────────┘
```

**"从当前配置创建"流程：**

```
用户点击按钮
     │
     ▼
handleCreateFromConfig()
     │
     ├── 读取 config.url → ws_url
     ├── 读取 config.connectionName → connection_name
     ├── 读取 config.auth.token → auth_token
     ├── 读取 config.heartbeat → heartbeat.enabled/interval/template_id
     ├── 读取 globalVariables → global_variables
     ├── 读取 config.selectedTemplate → template_ids[0]
     ├── 读取 config.selectedRules → rule_ids
     │
     ▼
setSelectedRow(newCase)
     │
     ▼
右侧表单自动填充，显示 "已从当前配置创建用例"
     │
     ▼
用户填写 title、module 后点击保存
```

**CSS 关键样式：**

```css
/* index.css */
.config-panel {
  width: 420px;
  flex-shrink: 0;
  height: 100%;
  overflow-y: auto !important;
}

.config-panel .ant-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.config-panel .ant-card-body {
  flex: 1;
  overflow-y: auto !important;
}

/* Layout/index.module.css */
.content {
  overflow: visible;  /* 关键！允许子元素独立滚动 */
}
```

**注意事项：**

1. ⚠️ 外层 div **不要**设置 `overflow: hidden`，否则会阻止子元素滚动
2. ⚠️ Ant Design Card 的 `.ant-card-body` 需要单独设置 `overflow-y: auto`
3. ⚠️ Select 选项的 value **不能为 null**，过滤掉无效数据

---

### 📅 2026-05-17 (v2.15)

#### 🔧 useVariables Hook 与全局变量同步修复

**问题描述：**
- 一键测试时，调用 `updateConfig` 后 `config.globalVariables` 没有正确更新
- `useVariables` hook 的 state 与 Context 不同步

**根本原因：**
1. `updateConfig` 调用时没有传入 `globalVariables` 参数
2. `useVariables` 使用独立的 state，没有监听 Context 变化

**修复方案：**

1. **updateConfig 包含 globalVariables**
```javascript
// TestCaseManage.jsx - handleRun
updateConfig({
  // ... 其他配置
  globalVariables: varsToAdd,  // 添加这一行
})
```

2. **useVariables 监听 Context 变化**
```javascript
// useVariables.js
const { config, updateConfig } = useWebSocket()

// 同步 Context 中的 globalVariables 到本地 state
useEffect(() => {
  if (config.globalVariables && Object.keys(config.globalVariables).length > 0) {
    setVariables(config.globalVariables)
    variablesRef.current = config.globalVariables
  }
}, [config.globalVariables])

// addVariables 同时更新 Context
const addVariables = useCallback((varsObj) => {
  const merged = { ...variablesRef.current, ...varsObj }
  variablesRef.current = merged
  setVariables(merged)
  updateConfig({ globalVariables: merged })  // 同步到 Context
}, [updateConfig])
```

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `frontend/src/hooks/useVariables.js` | 添加 useEffect 监听 config.globalVariables，addVariables 同步到 Context |
| `frontend/src/pages/TestCaseManage.jsx` | updateConfig 调用添加 globalVariables 参数 |

---

### 📅 2026-05-17 (v2.14)

#### 🏷️ 响应规则添加优先级字段

**功能说明：**

1. **优先级字段**
   - 新增 `priority` 字段，范围 1-9999
   - 数值越小优先级越高
   - 默认值为 100

2. **列表排序优化**
   - 规则列表按优先级升序排列
   - 相同优先级按创建时间降序

3. **前端交互**
   - 列表新增优先级列（显示 P 值）
   - 表单新增优先级输入框
   - 详情弹窗显示优先级

**优先级颜色映射：**

| 优先级范围 | 标签颜色 | 说明 |
|----------|---------|------|
| P1-P10 | 红色 | 最高优先级 |
| P11-P50 | 橙色 | 高优先级 |
| P51-P100 | 蓝色 | 普通优先级 |
| P101+ | 灰色 | 低优先级 |

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `backend/models/response_rule.py` | 添加 priority 字段 |
| `backend/schemas/response_rule.py` | 添加 priority 字段定义 |
| `backend/routers/rules.py` | 按优先级排序查询 |
| `frontend/src/pages/RuleManage.jsx` | 列表显示优先级 |
| `frontend/src/components/forms/RuleForm.jsx` | 表单添加优先级输入 |
| `backend/migrations/add_rule_priority.py` | 数据库迁移脚本 |
| `需求文档md.md` | 更新文档记录 |

---

#### 🐛 一键测试全局变量赋值修复

**问题描述：**
- 一键测试时，必填的全局变量（`x-trace-id`、`topicId`、`sessionId`）没有正确随机赋值

**修复内容：**

1. **后端 Schema 修复**
   - `TestCaseCreate` 添加 `global_variables` 字段
   - `TestCaseUpdate` 添加 `global_variables` 字段
   - `TestCaseResponse` 添加 `global_variables` 字段

2. **后端路由修复**
   - 创建/更新用例时，将 `global_variables` 存入 `config.global_variables`
   - 获取用例详情时，从 `config.global_variables` 提取

3. **前端变量 Hook 优化**
   - `useVariables` 新增 `addVariables` 批量添加方法
   - 使用 `useRef` 确保变量状态正确同步

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `backend/schemas/test_case.py` | 添加 global_variables 字段 |
| `backend/routers/test_cases.py` | 保存/提取 global_variables |
| `frontend/src/hooks/useVariables.js` | 新增 addVariables 批量添加 |
| `frontend/src/pages/TestCaseManage.jsx` | 使用 addVariables 批量设置 |

---

### 📅 2026-05-17 (v2.13)

#### 🚀 一键测试功能增强

**功能说明：**

1. **用例一键测试智能化**
   - 点击测试按钮后，自动获取用例完整配置
   - 将用例的 WebSocket 连接配置应用到右侧面板
   - 自动加载选中的消息模板内容

2. **连接名自动追加时间戳**
   - 避免同一用例多次测试时连接名重复
   - 格式：`{原始名称}_{YYYYMMDDHHmmss}`
   - 示例：`测试连接_20260517133045`

3. **全局变量一键随机赋值**
   - 必填变量（`x-trace-id`、`topicId`、`sessionId`）自动生成随机 UUID
   - 支持在用例配置中定义全局变量
   - 支持动态值标记：`{{uuid}}`、`{{timestamp}}`
   - 自定义变量自动追加时间戳避免重复

4. **自动跳转测试页面**
   - 连接成功后自动跳转到测试页面 Tab
   - 无需手动切换页面

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `frontend/src/pages/TestCaseManage.jsx` | 重构 handleRun，实现一键测试完整逻辑 |
| `frontend/src/api/testCases.js` | 修正 API 路径（/run → /test, /batch-run → /batch-test） |
| `backend/routers/test_cases.py` | 修复 Table 对象查询方式 |
| `backend/schemas/test_case.py` | 添加 status 字段支持 |
| `需求文档md.md` | 更新文档记录 |

**一键测试流程：**

```
┌─────────────┐
│ 点击测试按钮 │
└──────┬──────┘
       │
       ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ 获取用例配置 │───►│ 应用到面板  │───►│ 初始化变量  │───►│ 连接并跳转  │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
      │                  │                  │
      ▼                  ▼                  ▼
   WebSocket URL    连接名+时间戳      随机 UUID
   认证 Token       消息模板内容       动态变量
   心跳配置         规则/模板ID
```

**变量动态值标记：**

| 标记 | 说明 | 示例输出 |
|------|------|---------|
| `{{uuid}}` | 随机 UUID | `a1b2c3d4-e5f6-...` |
| `{{timestamp}}` | 时间戳 | `1715933445000` |
| 无标记 | 追加时间戳 | `value_20260517133045` |

---

### 📅 2026-05-17 (v2.12)

#### 🔧 后端详细日志功能

**功能说明：**

1. **统一的日志工具模块**
   - 新增 `utils/logger.py` 日志工具
   - 支持分级日志：DEBUG、INFO、WARNING、ERROR
   - 统一的日志格式：`时间 | 级别 | 模块:函数:行号 | 消息`
   - LogContext 上下文管理器，自动追踪执行时长

2. **模块化日志记录器**
   - `app_logger` - 应用启动/关闭
   - `ws_logger` - WebSocket 连接和消息
   - `rule_logger` - 规则匹配流程
   - `variable_logger` - 变量解析/更新
   - `api_logger` - API 请求/响应

3. **WebSocket 日志**
   - 连接建立/断开
   - 消息接收/发送
   - 变量解析
   - 规则匹配过程

4. **规则匹配日志**
   - 规则遍历过程
   - 条件组匹配细节
   - 单个条件比较过程
   - 策略执行/模板渲染

5. **变量解析日志**
   - 变量提取路径
   - 模板渲染替换
   - 全局变量更新

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `backend/utils/logger.py` | 新增日志工具模块 |
| `backend/main.py` | 添加启动/关闭日志 |
| `backend/routers/websocket.py` | 详细消息流转日志 |
| `backend/routers/templates.py` | API 操作日志 |
| `backend/routers/rules.py` | API 操作日志 |
| `backend/services/rule_matcher.py` | 规则匹配详细日志 |
| `backend/services/variable_parser.py` | 变量解析日志 |

**日志输出示例：**

```
2026-05-17 12:15:30 | INFO     | APP:app                      | 🚀 WS-MOCK 服务启动中...
2026-05-17 12:15:31 | INFO     | WEBSOCKET:connect            | ✓ 连接已建立
2026-05-17 12:15:32 | INFO     | WEBSOCKET:websocket_endpoint  | 📥 收到消息 #1
2026-05-17 12:15:32 | INFO     | RULE:match_rule               | 🎯 开始规则匹配流程
2026-05-17 12:15:32 | INFO     | RULE:_execute_rule_action     | ⚙️ 执行规则动作
```

---

### 📅 2026-05-17 (v2.11)

#### 🔧 消息页面清空与恢复功能

**功能说明：**

1. **清空按钮优化**
   - 点击清空仅清空页面显示
   - 数据内容自动备份，可恢复

2. **恢复按钮**
   - 仅在清空后才可点击（蓝色高亮）
   - 点击恢复所有被清空的消息
   - 新消息到达时自动取消恢复状态

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `frontend/src/context/WebSocketContext.jsx` | 添加 restoreMessages，修改 clearMessages 备份消息 |
| `frontend/src/pages/TestPage.jsx` | 添加 isCleared 状态，启用恢复按钮逻辑 |

---

### 📅 2026-05-17 (v2.10)

#### 🔧 全局变量必填标识与初始化优化

**功能说明：**

1. **预置必填变量**
   - 全局变量面板预先显示三个必填变量
   - 变量：`x-trace-id`、`topicId`、`sessionId`
   - 左边红色星号（*）标识必填
   - 显示"未设置"占位符

2. **一键初始化**
   - 顶部"一键初始化"按钮
   - 自动生成随机 UUID 并填充三个必填变量

3. **格式统一**
   - 必填变量以 Tag 形式展示，与其他变量风格统一
   - 浅红色背景区分

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `frontend/src/components/Layout/Sidebar.jsx` | 重构全局变量面板，添加必填变量区域 |

**界面预览：**

```
┌─────────────────────────────┐
│    [一键初始化]             │
├─────────────────────────────┤
│ * x-trace-id: 未设置        │
│ * topicId: 未设置           │
│ * sessionId: 未设置         │
├─────────────────────────────┤
│ 其他变量 (可添加/删除)      │
│ var1: value1                │
│ var2: value2 [×]            │
├─────────────────────────────┤
│ [变量名输入框]              │
│ [变量值输入框]              │
│      [添加变量]             │
└─────────────────────────────┘
```

---

### 📅 2026-05-17 (v2.9)

#### 🔧 WebSocket 连接与全局变量增强

**功能说明：**

1. **WebSocket 直接连接模式**
   - 移除代理模式，直接连接用户指定的 WebSocket 地址
   - 用户输入 `ws://localhost:8081` 则直接连接该地址

2. **连接前全局变量校验**
   - 连接前检查必需的全局变量：`x-trace-id`、`topicId`、`sessionId`
   - 缺少必需变量时提示用户先初始化

3. **发送消息连接状态检查**
   - 发送消息前检查 WebSocket 连接状态
   - 未连接时提示用户先建立连接

4. **全局变量一键初始化**
   - 在全局变量面板添加"一键初始化"按钮
   - 自动生成随机的 UUID 并初始化三个必需变量
   - 避免手动输入的繁琐

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `frontend/src/context/WebSocketContext.jsx` | 改为直接连接用户 URL |
| `frontend/src/components/Layout/Sidebar.jsx` | 添加连接/发送前检查，添加一键初始化按钮 |

---

### 📅 2026-05-17 (v2.8)

#### 🔧 CodeViewer 组件 templateMode 支持

**功能说明：**

1. **CodeViewer templateMode 参数**
   - 新增 `templateMode` 参数，默认为 `false`
   - 模板模式下跳过 JSON 格式化（因为模板可能包含 `{{variable}}`）
   - 避免格式化失败导致内容无法正确显示

2. **相关组件同步修复**
   - 侧边栏模板预览：原始模板内容使用 `templateMode={true}`
   - 侧边栏心跳模板预览：使用 `templateMode={true}`

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `frontend/src/components/common/CodeViewer.jsx` | 新增 templateMode 参数 |
| `frontend/src/components/Layout/Sidebar.jsx` | 模板预览添加 templateMode |

---

### 📅 2026-05-17 (v2.7)

#### 🚀 模板数据实时同步与多项增强

**功能说明：**

1. **TemplateContext 数据共享**
   - 新增 `TemplateContext.jsx` 统一管理模板数据
   - 所有组件共享同一份模板列表
   - 保存/删除模板后自动通知刷新

2. **响应规则多选支持**
   - 右侧配置面板支持多选响应规则
   - 选中后展示规则详情（名称+描述）
   - 支持单独移除已选规则

3. **WebSocket 连接控制**
   - 连接配置面板添加连接/断开按钮
   - 实时显示连接状态（已连接/未连接）
   - 连接状态下地址输入框禁用

4. **模板变量插值支持**
   - CodeEditor 组件新增 `templateMode` 参数
   - 模板模式下禁用 JSON 校验，支持 `{{variable}}` 语法
   - 发送消息时自动解析变量占位符
   - 预览模式显示解析前后对比

5. **JSON 校验功能**
   - 消息发送前支持 JSON 校验
   - 解析后的内容可一键校验

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `frontend/src/context/TemplateContext.jsx` | 🆕 新增模板数据共享 Context |
| `frontend/src/App.jsx` | 添加 TemplateProvider 包裹 |
| `frontend/src/components/Layout/Sidebar.jsx` | 使用 useTemplates，支持多选规则，连接按钮 |
| `frontend/src/components/common/CodeEditor.jsx` | 新增 templateMode 参数 |
| `frontend/src/components/forms/TemplateForm.jsx` | 启用模板模式 |
| `frontend/src/pages/TemplateManage.jsx` | 保存后刷新模板列表 |

---

### 📅 2026-05-17 (v2.6)

#### 🎨 前端 UI 优化

**功能说明：**
1. **消息发送与模板选择融合**
   - 右侧配置面板中的"消息发送"和"消息模板选择"合并为一个面板
   - 支持选择模板后自动填充到编辑区
   - 支持编辑/预览模式切换

2. **通用代码编辑器组件 (`CodeEditor.jsx`)**
   - 支持 JSON/Python/通用代码编辑
   - 格式化/压缩功能（JSON）
   - 语法校验（JSON）
   - 一键复制

3. **通用代码查看器组件 (`CodeViewer.jsx`)**
   - 支持格式化展示
   - 折叠/展开功能
   - 行号显示
   - 语法高亮提示

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `frontend/src/components/common/CodeViewer.jsx` | 🆕 新增代码查看组件 |
| `frontend/src/components/common/CodeEditor.jsx` | 🆕 新增代码编辑组件 |
| `frontend/src/components/Layout/Sidebar.jsx` | 融合消息发送与模板选择 |
| `frontend/src/components/forms/TemplateForm.jsx` | 使用 CodeEditor 组件 |
| `frontend/src/components/forms/StrategyForm.jsx` | 使用 CodeEditor 组件 |

---

### 📅 2026-05-17 (v2.5)

#### 🔒 数据库层唯一性约束

**增强说明：**
- 在数据库模型层添加 UNIQUE 约束，实现双重保障
- 应用层：友好的错误提示（400 状态码）
- 数据库层：最后一道防线，防止数据不一致

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `backend/models/test_case.py` | title 字段添加 unique=True |
| `backend/models/message_template.py` | name 字段添加 unique=True |
| `backend/models/response_rule.py` | name 字段添加 unique=True |
| `backend/models/strategy.py` | name 字段添加 unique=True |
| `backend/models/tool_response.py` | tool_name 字段添加 unique=True |
| `backend/models/connection.py` | connection_name 字段添加 unique=True |

**注意：** 重启服务后需执行数据库迁移（重新创建表）以应用约束。

---

### 📅 2026-05-17 (v2.4)

#### 🔧 复制用例唯一性处理修复

**问题描述：**
复制用例时直接拼接 "xxx (副本)"，多次复制同一用例会导致唯一性冲突

**修复方案：**
- 循环检查生成的副本名称是否已存在
- 自动递增后缀：`(副本)` → `(副本 2)` → `(副本 3)` ...

**修改文件：**
| 文件 | 修改内容 |
|------|---------|
| `backend/routers/test_cases.py` | `copy_test_case` 函数添加名称唯一性检查 |

---

### 📅 2026-05-17 (v2.3)

#### 🔒 字段唯一性约束（应用层）

**功能说明：**
- 用例标题、模板名称、规则名称、策略名称、工具名称、连接名称保持全局唯一
- 创建和更新时自动校验，重复则返回友好错误提示

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `backend/routers/test_cases.py` | 创建/更新时检查 title 唯一性 |
| `backend/routers/templates.py` | 创建/更新时检查 name 唯一性 |
| `backend/routers/rules.py` | 创建/更新时检查 name 唯一性 |
| `backend/routers/strategies.py` | 创建/更新时检查 name 唯一性 |
| `backend/routers/tool_responses.py` | 创建/更新时检查 tool_name 唯一性 |
| `backend/routers/connections.py` | 创建/更新时检查 connection_name 唯一性 |

**验证错误响应示例：**
```json
{
  "detail": "用例标题已存在"
}
```

---

### 📅 2026-05-17 (v2.2)

#### 🔐 权限控制优化

**修改说明：**
- **原逻辑**：所有用户只能看到自己创建的数据（完全隔离）
- **新逻辑**：所有用户可以看到所有数据，但只有创建者能编辑/删除

**修改文件：**

| 文件 | 修改内容 |
|------|---------|
| `backend/routers/test_cases.py` | 列表接口去掉 create_by 过滤 |
| `backend/routers/templates.py` | 列表/详情接口去掉 create_by 过滤 |
| `backend/routers/rules.py` | 列表/详情接口去掉 create_by 过滤 |
| `backend/routers/strategies.py` | 列表/详情接口去掉 create_by 过滤 |
| `backend/routers/tool_responses.py` | 列表/详情接口去掉 create_by 过滤 |
| `frontend/src/pages/TestCaseManage.jsx` | 添加 useAuth，权限判断显示编辑/删除按钮 |
| `frontend/src/pages/TemplateManage.jsx` | 添加 useAuth，权限判断显示编辑/删除按钮 |
| `frontend/src/pages/RuleManage.jsx` | 添加 useAuth，权限判断显示编辑/删除按钮 |
| `frontend/src/pages/StrategyManage.jsx` | 添加 useAuth，权限判断显示编辑/删除按钮 |
| `frontend/src/pages/ToolResponseManage.jsx` | 添加 useAuth，权限判断显示编辑/删除按钮 |

**权限对照表：**

| 功能 | 创建者 | 其他用户 |
|------|--------|---------|
| 查看详情 | ✅ | ✅ |
| 复制 | ✅ | ✅ |
| 测试/使用 | ✅ | ✅ |
| 编辑 | ✅ | ❌ |
| 删除 | ✅ | ❌ |

---

### 📅 2026-05-16 (v2.1)

#### 🆕 新增功能

| 功能 | 文件 | 说明 |
|------|------|------|
| 管理页面查看功能 | `pages/*.jsx` | 5个管理页面查看按钮完整实现 |
| 消息模板动态加载 | `TestCaseForm.jsx` | 从 API 动态加载，支持搜索 |
| 响应规则动态加载 | `Sidebar.jsx` | 从 API 动态加载规则列表 |
| 完整心跳配置 | `TestCaseForm.jsx` | 心跳开关、间隔、模板选择 |
| WebSocket 连接配置 | `TestCaseForm.jsx` | ws_url、连接名、Token |
| 后端心跳 API | `schemas/model/routers` | 心跳相关字段支持 |

#### 🔧 修改文件

**前端：**
- `frontend/src/pages/TestCaseManage.jsx` - 添加 API 导入、查看功能
- `frontend/src/pages/TestCaseForm.jsx` - 完全重写，完整功能
- `frontend/src/pages/Sidebar.jsx` - 动态加载规则
- `frontend/src/pages/TemplateManage.jsx` - 添加查看功能
- `frontend/src/pages/RuleManage.jsx` - 添加查看功能
- `frontend/src/pages/StrategyManage.jsx` - 添加查看功能
- `frontend/src/pages/ToolResponseManage.jsx` - 添加查看功能

**后端：**
- `backend/schemas/test_case.py` - 添加心跳字段
- `backend/models/test_case.py` - 添加心跳字段
- `backend/routers/test_cases.py` - 心跳配置 CRUD

#### 📊 数据库变更

```sql
-- 用例表新增心跳配置字段
ALTER TABLE test_cases ADD COLUMN heartbeat_enabled INT DEFAULT 0;
ALTER TABLE test_cases ADD COLUMN heartbeat_interval INT DEFAULT 30000;
ALTER TABLE test_cases ADD COLUMN heartbeat_template_id INT;
```

#### ⚠️ 注意事项

> 🔴 **重启后端服务**：由于数据库模型添加了新字段，**必须重启后端服务**以创建新的数据库列。

#### 🐛 修复内容

| 问题 | 解决方案 |
|------|---------|
| 查看按钮无响应 | 添加 onClick 处理、Modal、handleView 函数 |
| 模板/规则下拉框为空 | 从 API 动态加载数据 |
| 用例保存失败 | 添加缺失的 createTestCase、updateTestCase 导入 |
| 数据回显不正确 | 异步加载完成后设置预览内容 |

---

### 📅 2026-05-15 (v2.0)

- 完整功能实现
- 用例管理、模板管理、规则管理、策略管理
- WebSocket 连接测试
- JWT 认证 + 数据隔离

---

> 📝 **文档维护**：本文档随项目迭代持续更新，如有疑问请联系开发团队。

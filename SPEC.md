# 智能助手WebSocket长链路模拟工具 - 规格说明书

## 1. 项目概述

### 项目名称
**SmartAssistant WS Simulator** (智能助手WebSocket模拟器)

### 项目类型
纯前端Web应用（单页应用）

### 核心功能
为测试人员和程序员提供纯前端工具，模拟手机智能助手与服务端的长链路WebSocket交互，支持连接管理、消息模板配置、响应规则定义、测试用例保存及日志展示。

### 目标用户
- 测试人员
- 程序员

---

## 2. 技术方案

### 框架选择
- **React 18** + TypeScript
- **Vite** 构建工具
- **Tailwind CSS** 样式框架
- **Zustand** 状态管理
- **SQL.js** (SQLite in-browser) 本地数据库

### 数据库设计

#### ER图
```
users (1) ──── (N) test_cases
    │                │
    │                │
    └─── (1) ────────┤
            active_case
```

#### 表结构

**users** - 用户表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| employee_id | TEXT | 工号，唯一 |
| login_time | TEXT | 登录时间 |
| created_at | TEXT | 创建时间 |

**test_cases** - 测试用例表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| user_id | INTEGER | 外键关联users |
| name | TEXT | 用例名称 |
| description | TEXT | 用例描述 |
| config | TEXT | JSON配置 |
| message_template | TEXT | JSON消息模板 |
| response_rules | TEXT | JSON响应规则 |
| created_at | TEXT | 创建时间 |
| updated_at | TEXT | 更新时间 |

**logs** - 日志表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键，自增 |
| user_id | INTEGER | 外键关联users |
| direction | TEXT | 发送/接收 |
| type | TEXT | 消息类型 |
| content | TEXT | JSON内容 |
| raw | TEXT | 原始数据 |
| timestamp | TEXT | 时间戳 |

**active_case** - 活跃用例表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| user_id | INTEGER | 外键，唯一 |
| case_id | INTEGER | 外键关联test_cases |

### 数据隔离策略
- 基于工号（Employee ID）的数据隔离
- 所有数据通过工号作为主键进行关联
- SQLite数据库存储在浏览器localStorage中

---

## 3. UI/UX 规格

### 3.1 整体布局

```
┌─────────────────────────────────────────────────────────────┐
│  Header: Logo + 工号显示 + 退出登录                          │
├───────────────────────┬─────────────────────────────────────┤
│                       │                                     │
│   左侧边栏            │   主内容区                           │
│   - 连接配置          │   - Tab切换: 测试界面 / 用例管理      │
│   - 消息模板          │                                     │
│   - 响应规则          │   ┌─────────────────────────────┐   │
│   - 发送配置          │   │ 日志展示区域                 │   │
│                       │   │                             │   │
│   [连接/断开按钮]     │   │                             │   │
│                       │   │                             │   │
│                       │   └─────────────────────────────┘   │
│                       │                                     │
│                       │   [暂停日志] [清空日志] [导出日志]   │
└───────────────────────┴─────────────────────────────────────┘
```

### 3.2 配色方案

| 用途 | 颜色 | Hex |
|------|------|-----|
| 主色-深蓝 | 导航栏、按钮背景 | #1e3a5f |
| 主色-浅蓝 | 强调元素、链接 | #3b82f6 |
| 辅助色-金色 | 图标、重要提示 | #f59e0b |
| 背景色-深灰 | 页面背景 | #0f172a |
| 背景色-卡片 | 卡片、面板背景 | #1e293b |
| 文字-主色 | 主要文字 | #f1f5f9 |
| 文字-次色 | 次要文字 | #94a3b8 |
| 成功色 | 发送成功 | #10b981 |
| 错误色 | 错误提示 | #ef4444 |
| 警告色 | 超时警告 | #f59e0b |
| 接收消息 | 消息气泡-接收 | #334155 |
| 发送消息 | 消息气泡-发送 | #1e40af |

### 3.3 字体规范

- **主字体**: "Inter", system-ui, -apple-system, sans-serif
- **等宽字体**: "JetBrains Mono", "Fira Code", monospace（用于JSON展示）
- **标题字号**: 24px (h1), 20px (h2), 16px (h3)
- **正文字号**: 14px
- **小字号**: 12px

### 3.4 间距系统

- 基础单位: 4px
- 组件内间距: 12px / 16px
- 卡片间距: 16px
- 区块间距: 24px

### 3.5 视觉效果

- **卡片阴影**: `0 4px 6px -1px rgba(0, 0, 0, 0.3)`
- **卡片圆角**: 8px
- **按钮圆角**: 6px
- **输入框圆角**: 6px
- **过渡动画**: 150ms ease-in-out
- **消息气泡**: 带方向箭头，模拟聊天气泡效果

---

## 4. 功能模块规格

### 4.1 登录模块

#### 界面元素
- 工号输入框（唯一标识，必填）
- 密码输入框（可选，用于简单验证）
- 登录按钮
- 错误提示区域

#### 交互逻辑
1. 用户输入工号
2. 点击登录，系统记录工号并初始化用户数据空间
3. 跳转到主界面
4. 工号存储在localStorage中，用于标识用户身份

#### 状态
- 未登录：显示登录界面
- 已登录：显示主界面，Header显示工号

### 4.2 连接配置面板

#### 界面元素
- WebSocket地址输入框（默认: `ws://localhost:8080`）
- 连接超时时间输入框（单位：秒，默认30）
- 认证信息输入框（Token或API Key）
- 连接/断开按钮

#### 交互逻辑
- 输入WebSocket地址
- 设置超时时间
- 可选输入认证信息
- 点击连接，尝试建立WebSocket连接
- 连接成功显示连接状态指示灯（绿色）
- 连接失败显示错误信息（红色闪烁）

### 4.3 消息模板配置

#### 界面元素
- JSON编辑器（支持语法高亮）
- 变量声明区域
- 模板预览按钮
- 模板保存按钮

#### 变量系统
```javascript
// 支持的预定义变量
{
  "${timestamp}": "当前时间戳",
  "${uuid}": "随机UUID",
  "${seq}": "序号递增",
  "${employeeId}": "当前工号"
}
```

#### 交互逻辑
1. 用户在JSON编辑器中编写消息模板
2. 系统实时校验JSON格式
3. 支持变量占位符的自动替换
4. 保存模板到当前用例

### 4.4 响应规则配置（条件判断）

#### 界面元素
- 规则列表（可添加多条规则，按优先级排序）
- 每条规则包含：
  - 规则名称
  - 优先级（数字越小优先级越高）
  - 条件组编辑器
  - 回复模板JSON编辑器
  - 启用/禁用开关
- 添加规则按钮
- 复制/编辑/删除规则按钮
- **变量助手面板**（展示可用变量参考）

#### 条件判断支持的操作符

| 操作符 | 说明 | 示例 |
|--------|------|------|
| = | 等于 | `data.status = "success"` |
| ≠ | 不等于 | `data.code ≠ 0` |
| > | 大于 | `data.count > 10` |
| < | 小于 | `data.count < 100` |
| ≥ | 大于等于 | `data.count ≥ 5` |
| ≤ | 小于等于 | `data.count ≤ 50` |
| 包含 | 字符串包含 | `data.msg 包含 "error"` |
| 不包含 | 字符串不包含 | `type 不包含 "system"` |
| 开头是 | 字符串开头匹配 | `type 开头是 "user."` |
| 结尾是 | 字符串结尾匹配 | `type 结尾是 ".ack"` |
| 正则匹配 | 正则表达式 | `data.id 正则 "^U[0-9]+$"` |
| 在列表中 | 值在逗号分隔列表中 | `data.type 在列表中 "a,b,c"` |
| 不在列表中 | 值不在列表中 | `data.type 不在列表中 "x,y"` |
| 存在 | 字段存在 | `data.token 存在` |
| 不存在 | 字段不存在 | `data.error 不存在` |
| 为空 | 字段为空 | `data.msg 为空` |
| 不为空 | 字段不为空 | `data.msg 不为空` |

#### 条件组逻辑
- **AND (且)**: 所有条件都满足才匹配
- **OR (或)**: 任一条件满足即匹配

#### 规则匹配逻辑
```javascript
// 响应规则数据结构
{
  id: "rule_001",
  name: "成功响应处理",
  enabled: true,
  priority: 10,
  conditionGroup: {
    id: "group_001",
    logic: "AND",
    conditions: [
      { id: "cond_001", field: "data.code", operator: "equals", value: "0" },
      { id: "cond_002", field: "type", operator: "equals", value: "response" }
    ]
  },
  responseTemplate: {
    type: "user.ack",
    data: {
      messageId: "${uuid}",
      status: "received"
    }
  }
}
```

#### 轮次（Round）概念

响应规则支持**轮次追踪**机制，用于跟踪对话交互的上下文：

```typescript
// 轮次上下文数据结构
interface RoundContext {
  id: string;              // 轮次唯一ID
  count: number;           // 轮次编号（从1开始）
  timestamp: string;        // 轮次开始时间 (ISO格式)
  startMessage: Message;    // 触发轮次的原始消息
  parsedVariables: {};     // 从消息中解析的变量
}
```

#### 模板变量系统

响应模板支持多种变量的动态替换：

**1. 系统变量**

| 变量 | 说明 | 示例输出 |
|------|------|----------|
| `${timestamp}` | 当前时间 | `2024-01-15T10:30:00.000Z` |
| `${uuid}` | UUID v4 | `a1b2c3d4-e5f6-...` |
| `${seq}` | 序号计数器 | `1, 2, 3...` |
| `${employeeId}` | 当前工号 | `EMP001` |

**2. 轮次变量**

| 变量 | 说明 | 示例输出 |
|------|------|----------|
| `${round.id}` | 当前轮次ID | `uuid-xxx` |
| `${round.count}` | 轮次编号 | `1, 2, 3...` |
| `${round.timestamp}` | 轮次开始时间 | `2024-01-15T10:30:00.000Z` |
| `${round.total}` | 总轮次数量 | `5` |

**3. 消息变量（从接收消息解析）**

| 变量 | 说明 | 示例 |
|------|------|------|
| `${type}` | 消息类型 | `${type}` → `assistant.message` |
| `${data.xxx}` | data下的字段 | `${data.status}` → `success` |
| `${xxx}` | 消息中任意字段 | `${messageId}` → `msg_123` |

**模板示例**

```json
{
  "type": "user.ack",
  "data": {
    "originalType": "${type}",
    "roundId": "${round.id}",
    "roundCount": "${round.count}",
    "refMessageId": "${data.messageId}",
    "userName": "${data.user.name}",
    "timestamp": "${timestamp}",
    "seq": "${seq}"
  }
}
```

**工作流程**

1. 收到服务端消息 → 解析消息中的所有字段为可用变量
2. 启动新轮次 → 记录轮次ID和开始时间
3. 匹配响应规则 → 根据条件匹配规则
4. 替换模板变量 → 使用轮次上下文和消息变量填充模板
5. 发送响应 → 将替换后的消息发送给服务端
6. 结束轮次 → 保存到历史记录

### 4.5 发送配置

#### 界面元素
- 心跳包发送开关
- 心跳间隔输入框（秒，默认30）
- 心跳内容输入框
- 手动发送按钮
- 批量发送间隔（用于自动化发送）

### 4.6 日志展示区域

#### 界面元素
- 消息列表（垂直滚动）
- 每条消息包含：
  - 时间戳
  - 消息方向（发送/接收）标签
  - 消息类型标签
  - 消息内容预览
  - 展开/收起按钮
- 状态栏：
  - 连接状态
  - 消息计数（发送/接收）
  - 当前时间

#### 交互功能
- 自动滚动到底部（可关闭）
- 点击消息展开查看完整JSON
- 支持长消息的截断与展开
- 暂停日志更新
- 清空日志
- 导出日志（JSON格式）

#### 消息气泡样式
```
[发送消息]                    [接收消息]
┌─────────────────┐           ┌─────────────────┐
│ 📤 发送  12:30  │           │ 📥 接收  12:31  │
│                 │           │                 │
│ { "type":      │           │ { "event":      │
│   "user.msg" } │           │   "response" }  │
│                 │           │                 │
│ [展开详情]      │           │ [展开详情]      │
└─────────────────┘           └─────────────────┘
```

### 4.7 用例管理

#### 界面元素
- 用例列表（左侧）
- 用例详情区（右侧）
- 操作按钮：
  - 新建用例
  - 保存用例
  - 编辑用例
  - 删除用例
  - 导入用例（JSON）
  - 导出用例（JSON）

#### 用例数据结构
```javascript
{
  id: "case_001",
  name: "登录流程测试",
  description: "测试完整的登录交互流程",
  createdAt: "2024-01-01T10:00:00Z",
  updatedAt: "2024-01-01T12:00:00Z",
  config: {
    wsUrl: "ws://localhost:8080",
    timeout: 30,
    authToken: "xxx",
    heartbeat: {
      enabled: true,
      interval: 30,
      content: { "type": "ping" }
    }
  },
  messageTemplate: { /* ... */ },
  responseRules: [ /* ... */ ]
}
```

#### 交互逻辑
- 选择用例切换到对应配置
- 修改配置自动标记为未保存
- 保存时更新用例数据
- 删除前二次确认
- 导入导出使用标准JSON格式

---

## 5. 数据存储规格

### localStorage数据结构

```javascript
{
  // 用户认证信息
  "auth": {
    "employeeId": "EMP001",
    "loginTime": "2024-01-01T10:00:00Z"
  },

  // 用例列表（按工号隔离）
  "cases_EMP001": [
    {
      id: "case_001",
      name: "用例名称",
      // ... 完整用例数据
    }
  ],

  // 当前活跃用例ID
  "activeCase_EMP001": "case_001",

  // 日志记录（限制最近1000条）
  "logs_EMP001": [
    {
      id: "log_001",
      timestamp: "2024-01-01T10:00:00Z",
      direction: "send" | "receive",
      type: "message" | "heartbeat" | "error",
      content: {},
      raw: "..."
    }
  ]
}
```

---

## 6. 组件清单

### 6.1 LoginPage
- 状态：未登录显示登录表单
- 输入验证：工号非空

### 6.2 Header
- 显示Logo、应用名称
- 显示当前工号
- 退出登录按钮

### 6.3 SidePanel
- 连接配置区域
- 消息模板区域
- 响应规则区域
- 发送配置区域
- 连接/断开按钮

### 6.4 ConnectionConfig
- WebSocket地址输入
- 超时设置
- 认证信息

### 6.5 MessageTemplateEditor
- JSON编辑器
- 变量预览
- 格式化按钮

### 6.6 ResponseRulesPanel
- 规则列表
- 规则编辑器
- 添加/删除规则

### 6.7 SendConfig
- 心跳开关
- 心跳间隔
- 手动发送按钮

### 6.8 MainContent
- Tab切换：测试界面 / 用例管理
- 日志展示区
- 操作按钮区

### 6.9 MessageLog
- 消息列表
- 消息气泡
- 展开详情
- 自动滚动控制

### 6.10 CaseManagement
- 用例列表
- 用例编辑器
- 导入导出

### 6.11 JsonViewer
- JSON语法高亮
- 折叠/展开
- 复制功能

---

## 7. 验收标准

### 7.1 登录功能
- [ ] 可以输入工号登录
- [ ] 工号存储在localStorage
- [ ] 退出登录清除会话

### 7.2 WebSocket连接
- [ ] 可以连接指定WebSocket地址
- [ ] 显示连接状态
- [ ] 连接失败显示错误提示
- [ ] 可以断开连接

### 7.3 消息模板
- [ ] 可以编辑JSON模板
- [ ] 支持变量替换
- [ ] JSON格式校验

### 7.4 响应规则（条件判断）
- [ ] 可以添加/编辑/删除规则
- [ ] 规则可以启用/禁用
- [ ] 支持多种条件操作符（比较、字符串、存在性）
- [ ] 支持AND/OR条件组合
- [ ] 支持设置规则优先级
- [ ] 支持复制规则
- [ ] 自动根据条件匹配响应
- [ ] 支持轮次（Round）追踪机制
- [ ] 模板支持系统变量（timestamp, uuid, seq, employeeId）
- [ ] 模板支持轮次变量（round.id, round.count, round.timestamp, round.total）
- [ ] 模板支持消息变量（从接收消息中解析的字段）
- [ ] 变量助手面板显示可用变量参考

### 7.5 日志展示
- [ ] 实时显示发送/接收消息
- [ ] 消息分类标签
- [ ] 消息展开查看详情
- [ ] 支持暂停/清空
- [ ] 支持导出日志

### 7.6 用例管理
- [ ] 可以新建/保存用例
- [ ] 可以编辑/删除用例
- [ ] 可以导入单个用例（JSON）
- [ ] 可以导入批量用例（JSON数组）
- [ ] 可以导出单个用例（JSON）
- [ ] 可以导出全部用例（JSON数组）
- [ ] 用例间切换保持状态

### 7.7 界面效果
- [ ] 深色主题，视觉统一
- [ ] 动画流畅
- [ ] 响应式布局
- [ ] 无控制台错误

---

## 8. 文件结构

```
src/
├── main.tsx
├── App.tsx
├── index.css
├── components/
│   ├── Login/
│   │   └── LoginPage.tsx
│   ├── Layout/
│   │   ├── Header.tsx
│   │   └── SidePanel.tsx
│   ├── Connection/
│   │   ├── ConnectionConfig.tsx
│   │   └── SendConfig.tsx
│   ├── Template/
│   │   ├── MessageTemplateEditor.tsx
│   │   └── ResponseRulesPanel.tsx
│   ├── Log/
│   │   ├── MessageLog.tsx
│   │   └── JsonViewer.tsx
│   └── Case/
│       ├── CaseManagement.tsx
│       └── CaseEditor.tsx
├── stores/
│   ├── authStore.ts
│   ├── connectionStore.ts
│   ├── caseStore.ts
│   └── logStore.ts
├── utils/
│   ├── websocket.ts
│   ├── storage.ts
│   ├── variables.ts
│   └── formatters.ts
└── types/
    └── index.ts
```

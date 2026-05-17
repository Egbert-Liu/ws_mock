# WS-MOCK 前端项目

WebSocket 长连接模拟测试平台前端

## 技术栈

- React 18
- Ant Design 5
- React Router 6
- 状态管理：React Context + Hooks
- HTTP客户端：axios
- WebSocket：原生WebSocket API
- 构建工具：Vite
- JSONPath 解析：jsonpath-plus
- 代码编辑器：@uiw/react-textarea-code-editor

## 项目结构

```
frontend/
├── public/
├── src/
│   ├── main.jsx              # 应用入口
│   ├── App.jsx               # 路由配置
│   ├── index.css             # 全局样式
│   ├── api/                  # API 接口
│   │   ├── index.js          # axios 实例
│   │   ├── auth.js           # 认证接口
│   │   ├── testCases.js      # 用例管理接口
│   │   ├── templates.js      # 模板接口
│   │   ├── rules.js          # 规则接口
│   │   ├── strategies.js      # 策略接口
│   │   ├── toolResponses.js  # 工具响应接口
│   │   ├── connections.js    # 连接接口
│   │   └── logs.js           # 日志接口
│   ├── components/
│   │   ├── Layout/           # 布局组件
│   │   │   ├── index.jsx     # 主布局
│   │   │   ├── Header.jsx    # 顶部导航
│   │   │   ├── Sidebar.jsx   # 右侧配置侧边栏
│   │   │   └── TabNav.jsx    # 横向Tab导航
│   │   ├── common/           # 通用组件
│   │   │   ├── PageHeader.jsx
│   │   │   └── FormModal.jsx
│   │   └── forms/            # 表单组件
│   │       ├── TestCaseForm.jsx
│   │       ├── TemplateForm.jsx
│   │       ├── RuleForm.jsx
│   │       ├── StrategyForm.jsx
│   │       └── ToolResponseForm.jsx
│   ├── pages/                # 页面组件
│   │   ├── Login.jsx         # 登录页
│   │   ├── TestPage.jsx      # 测试页面
│   │   ├── TestCaseManage.jsx # 用例管理
│   │   ├── TemplateManage.jsx # 模板管理
│   │   ├── RuleManage.jsx    # 规则管理
│   │   ├── StrategyManage.jsx # 策略管理
│   │   └── ToolResponseManage.jsx # 工具响应管理
│   ├── context/              # Context 状态管理
│   │   ├── AuthContext.jsx   # 认证状态
│   │   ├── ThemeContext.jsx  # 主题状态
│   │   └── WebSocketContext.jsx # WebSocket状态
│   ├── hooks/                # 自定义 Hooks
│   │   ├── useWebSocket.js
│   │   └── useVariables.js   # 变量管理
│   └── utils/                # 工具函数
│       ├── storage.js        # 本地存储
│       └── jsonPath.js       # JSONPath 解析
├── index.html
├── vite.config.js
├── package.json
└── .env
```

## 安装与运行

```bash
# 安装依赖
npm install

# 开发环境
npm run dev

# 生产构建
npm run build

# 预览构建
npm run preview
```

## 功能特性

### 页面布局
- 顶部导航栏：用户信息、主题切换、登出
- 左侧横向Tab：6个页面入口
- 右侧可折叠配置侧边栏：8个配置模块

### 页面功能
1. **测试页面**：IM风格对话展示、消息发送、筛选导出
2. **用例管理**：CRUD、一键测试、批量测试
3. **消息模板**：CRUD、变量插值支持
4. **响应规则**：条件组配置、AND/OR逻辑、模板/策略互斥绑定
5. **策略管理**：脚本编辑、JSON参数配置
6. **工具响应**：CRUD

### 主题支持
- 明暗主题切换
- Ant Design ConfigProvider 动态主题

### WebSocket 集成
- 双向通信
- 自动重连
- 消息收发
- 响应解析变量提取

## 环境变量

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_WS_URL=ws://localhost:8000/ws
```

## API 代理配置

Vite 开发服务器配置了以下代理：
- `/api` -> `http://localhost:8000`
- `/ws` -> `ws://localhost:8000`

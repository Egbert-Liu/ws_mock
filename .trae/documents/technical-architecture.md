# WebSocket 测试平台 - 技术架构文档

## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        "Browser[浏览器 React 18]"
    end

    subgraph "网关层"
        "Nginx[Nginx 反向代理]"
    end

    subgraph "应用层"
        "FastAPI[FastAPI 应用]"
        "WS[WebSocket 服务]"
        "SSE[SSE 推送服务]"
    end

    subgraph "数据层"
        "MySQL[(MySQL 8.0)]"
        "Redis[(Redis 缓存)]"
    end

    subgraph "异步任务"
        "Celery[Celery Worker]"
    end

    "Browser" --> "Nginx"
    "Nginx" --> "FastAPI"
    "Nginx" --> "WS"
    "Nginx" --> "SSE"
    "FastAPI" --> "MySQL"
    "FastAPI" --> "Redis"
    "Celery" --> "Redis"
    "Celery" --> "MySQL"
```

## 2. 技术说明

### 前端技术栈
- **框架**：React 18 + TypeScript
- **构建工具**：Vite
- **UI 组件库**：Ant Design 5（深色主题定制）
- **状态管理**：Zustand
- **异步请求**：React Query（TanStack Query）
- **路由**：React Router DOM v6
- **HTTP 客户端**：Axios

### 后端技术栈
- **框架**：FastAPI
- **ORM**：SQLAlchemy 2.0（异步模式）
- **认证**：JWT（python-jose）+ bcrypt 密码加密
- **数据库**：MySQL 8.0（aiomysql 异步驱动）
- **缓存**：Redis（aredis）
- **异步任务**：Celery + Redis
- **数据校验**：Pydantic v2

### 基础设施
- **容器化**：Docker + Docker Compose
- **反向代理**：Nginx
- **数据库迁移**：Alembic

## 3. 路由定义

### 前端路由

| 路由 | 用途 |
|------|------|
| `/login` | 登录页面 |
| `/` | 测试主页面（默认页） |
| `/cases` | 用例管理 |
| `/templates` | 消息模板管理 |
| `/rules` | 响应规则管理 |
| `/strategies` | 策略管理 |
| `/tool-response` | 工具响应管理 |
| `/connections` | 连接管理 |
| `/users` | 用户管理（管理员） |

### 后端 API 路由

| 路由前缀 | 用途 |
|----------|------|
| `/api/v1/auth` | 认证相关（登录、刷新令牌） |
| `/api/v1/users` | 用户管理 CRUD |
| `/api/v1/connections` | 连接配置 CRUD |
| `/api/v1/templates` | 消息模板 CRUD |
| `/api/v1/rules` | 响应规则 CRUD |
| `/api/v1/cases` | 测试用例 CRUD + 执行 |
| `/api/v1/strategies` | 策略管理 CRUD |
| `/api/v1/tool-response` | 工具响应管理 |
| `/api/v1/variables` | 全局变量管理 |
| `/ws/{connection_id}` | WebSocket 连接端点 |
| `/api/v1/sse/logs` | SSE 日志推送端点 |

## 4. API 定义

### 4.1 统一响应格式

```typescript
interface ApiResponse<T> {
  code: number;
  msg: string;
  data: T;
}

interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
```

### 4.2 认证接口

```typescript
// POST /api/v1/auth/login
interface LoginRequest {
  username: string;
  password: string;
}
interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  user: UserInfo;
}

// POST /api/v1/auth/refresh
interface RefreshRequest {
  refresh_token: string;
}
```

### 4.3 连接配置接口

```typescript
// POST /api/v1/connections
interface ConnectionCreate {
  name: string;
  ws_url: string;
  headers: Record<string, string>;
  auth_type: "none" | "token" | "basic";
  auth_config: Record<string, any>;
  timeout: number;
  reconnect: boolean;
  reconnect_interval: number;
  max_reconnect: number;
}

// GET /api/v1/connections/{id}
interface ConnectionInfo extends ConnectionCreate {
  id: number;
  status: "connected" | "disconnected" | "connecting";
  created_at: string;
  updated_at: string;
}
```

### 4.4 消息模板接口

```typescript
// POST /api/v1/templates
interface TemplateCreate {
  name: string;
  content: string;
  category: string;
  description: string;
  variables: string[];
}

// GET /api/v1/templates/{id}
interface TemplateInfo extends TemplateCreate {
  id: number;
  created_at: string;
  updated_at: string;
}
```

### 4.5 响应规则接口

```typescript
// POST /api/v1/rules
interface RuleCreate {
  name: string;
  match_type: "contains" | "regex" | "exact" | "json_path";
  match_pattern: string;
  response_type: "template" | "strategy" | "none";
  response_ref_id: number | null;
  priority: number;
  enabled: boolean;
}

// GET /api/v1/rules/{id}
interface RuleInfo extends RuleCreate {
  id: number;
  created_at: string;
  updated_at: string;
}
```

### 4.6 测试用例接口

```typescript
// POST /api/v1/cases
interface TestCaseCreate {
  name: string;
  description: string;
  connection_id: number;
  steps: TestStep[];
}

interface TestStep {
  type: "send" | "wait" | "assert";
  template_id?: number;
  content?: string;
  wait_ms?: number;
  assert_rule?: string;
  assert_value?: string;
}

// POST /api/v1/cases/{id}/execute
interface CaseExecution {
  case_id: number;
  status: "running" | "passed" | "failed";
  results: StepResult[];
}

interface StepResult {
  step_index: number;
  status: "passed" | "failed";
  actual: string;
  expected: string;
  duration_ms: number;
}
```

### 4.7 全局变量接口

```typescript
// POST /api/v1/variables
interface VariableCreate {
  name: string;
  value: string;
  description: string;
}

// GET /api/v1/variables
interface VariableInfo extends VariableCreate {
  id: number;
  created_at: string;
  updated_at: string;
}
```

## 5. 服务端架构图

```mermaid
graph LR
    subgraph "API层"
        "Router[路由层]"
        "Middleware[中间件层]"
    end

    subgraph "业务层"
        "AuthService[认证服务]"
        "ConnectionService[连接服务]"
        "MessageService[消息服务]"
        "RuleService[规则服务]"
        "CaseService[用例服务]"
        "VariableService[变量服务]"
    end

    subgraph "数据层"
        "Repository[数据仓库]"
        "Cache[缓存层]"
    end

    subgraph "存储层"
        "DB[(MySQL)]"
        "RD[(Redis)]"
    end

    "Router" --> "Middleware"
    "Middleware" --> "AuthService"
    "Middleware" --> "ConnectionService"
    "Middleware" --> "MessageService"
    "Middleware" --> "RuleService"
    "Middleware" --> "CaseService"
    "Middleware" --> "VariableService"
    "AuthService" --> "Repository"
    "ConnectionService" --> "Repository"
    "MessageService" --> "Repository"
    "RuleService" --> "Repository"
    "CaseService" --> "Repository"
    "VariableService" --> "Repository"
    "Repository" --> "DB"
    "Cache" --> "RD"
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "users" {
        int id PK
        string username
        string password_hash
        string email
        int role_id FK
        boolean is_active
        datetime created_at
        datetime updated_at
        boolean is_delete
        string create_by
    }

    "roles" {
        int id PK
        string name
        string permissions
        datetime created_at
        datetime updated_at
        boolean is_delete
    }

    "connections" {
        int id PK
        string name
        string ws_url
        json headers
        string auth_type
        json auth_config
        int timeout
        boolean reconnect
        int reconnect_interval
        int max_reconnect
        string create_by
        datetime created_at
        datetime updated_at
        boolean is_delete
    }

    "message_templates" {
        int id PK
        string name
        text content
        string category
        string description
        json variables
        string create_by
        datetime created_at
        datetime updated_at
        boolean is_delete
    }

    "response_rules" {
        int id PK
        string name
        string match_type
        string match_pattern
        string response_type
        int response_ref_id
        int priority
        boolean enabled
        int connection_id FK
        string create_by
        datetime created_at
        datetime updated_at
        boolean is_delete
    }

    "test_cases" {
        int id PK
        string name
        string description
        int connection_id FK
        json steps
        json variables
        string create_by
        datetime created_at
        datetime updated_at
        boolean is_delete
    }

    "global_variables" {
        int id PK
        string name
        string value
        string description
        string create_by
        datetime created_at
        datetime updated_at
        boolean is_delete
    }

    "strategies" {
        int id PK
        string name
        text script
        string description
        string create_by
        datetime created_at
        datetime updated_at
        boolean is_delete
    }

    "users" }o--|| "roles" : "has role"
    "response_rules" }o--|| "connections" : "belongs to"
    "test_cases" }o--|| "connections" : "uses"
```

### 6.2 数据定义语言（DDL）

```sql
-- 角色表
CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    permissions JSON NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_delete TINYINT(1) DEFAULT 0
);

-- 用户表
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100),
    role_id INT NOT NULL,
    is_active TINYINT(1) DEFAULT 1,
    create_by VARCHAR(50),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_delete TINYINT(1) DEFAULT 0,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 连接配置表
CREATE TABLE connections (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    ws_url VARCHAR(500) NOT NULL,
    headers JSON,
    auth_type ENUM('none', 'token', 'basic') DEFAULT 'none',
    auth_config JSON,
    timeout INT DEFAULT 30,
    reconnect TINYINT(1) DEFAULT 1,
    reconnect_interval INT DEFAULT 5,
    max_reconnect INT DEFAULT 10,
    create_by VARCHAR(50),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_delete TINYINT(1) DEFAULT 0
);

-- 消息模板表
CREATE TABLE message_templates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) DEFAULT 'default',
    description VARCHAR(500),
    variables JSON,
    create_by VARCHAR(50),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_delete TINYINT(1) DEFAULT 0
);

-- 响应规则表
CREATE TABLE response_rules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    match_type ENUM('contains', 'regex', 'exact', 'json_path') NOT NULL,
    match_pattern VARCHAR(500) NOT NULL,
    response_type ENUM('template', 'strategy', 'none') DEFAULT 'none',
    response_ref_id INT,
    priority INT DEFAULT 0,
    enabled TINYINT(1) DEFAULT 1,
    connection_id INT,
    create_by VARCHAR(50),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_delete TINYINT(1) DEFAULT 0,
    FOREIGN KEY (connection_id) REFERENCES connections(id)
);

-- 测试用例表
CREATE TABLE test_cases (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    connection_id INT,
    steps JSON NOT NULL,
    variables JSON,
    create_by VARCHAR(50),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_delete TINYINT(1) DEFAULT 0,
    FOREIGN KEY (connection_id) REFERENCES connections(id)
);

-- 全局变量表
CREATE TABLE global_variables (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    value TEXT NOT NULL,
    description VARCHAR(500),
    create_by VARCHAR(50),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_delete TINYINT(1) DEFAULT 0
);

-- 策略脚本表
CREATE TABLE strategies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    script TEXT NOT NULL,
    description VARCHAR(500),
    create_by VARCHAR(50),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_delete TINYINT(1) DEFAULT 0
);

-- 初始数据
INSERT INTO roles (name, permissions) VALUES
('super_admin', '["all"]'),
('admin', '["manage_users", "manage_resources", "view_all"]'),
('user', '["manage_own_resources", "view_own"]'),
('readonly', '["view_own"]');

INSERT INTO users (username, password_hash, email, role_id, create_by) VALUES
('admin', '$2b$12$hashed_password', 'admin@example.com', 1, 'system');
```

## 7. 项目目录结构

```
ws_mock_trae/
├── frontend/                    # 前端 React 项目
│   ├── public/
│   ├── src/
│   │   ├── components/          # 通用组件
│   │   ├── pages/               # 页面组件
│   │   ├── stores/              # Zustand 状态管理
│   │   ├── services/            # API 请求服务
│   │   ├── hooks/               # 自定义 Hooks
│   │   ├── utils/               # 工具函数
│   │   ├── types/               # TypeScript 类型定义
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── backend/                     # 后端 FastAPI 项目
│   ├── app/
│   │   ├── api/                 # API 路由
│   │   ├── core/                # 核心配置
│   │   ├── models/              # 数据库模型
│   │   ├── schemas/             # Pydantic 模型
│   │   ├── services/            # 业务逻辑
│   │   ├── utils/               # 工具函数
│   │   └── main.py
│   ├── migrations/              # 数据库迁移
│   ├── requirements.txt
│   └── alembic.ini
├── deploy/                      # Docker 部署
│   ├── docker-compose.yml
│   ├── Dockerfile.frontend
│   ├── Dockerfile.backend
│   └── nginx.conf
└── docs/                        # 文档
```

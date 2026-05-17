# WS-MOCK Backend

WebSocket长连接对话模拟测试平台后端服务

## 技术栈

- **框架**: FastAPI (异步Web框架)
- **数据库**: MySQL 5.7 + SQLAlchemy ORM
- **认证**: JWT (python-jose)
- **密码加密**: bcrypt (passlib)
- **包管理**: uv

## 项目结构

```
backend/
├── main.py                 # 应用入口
├── config.py               # 配置文件
├── database.py             # 数据库连接
├── models/                 # 数据模型
│   ├── user.py            # 用户模型
│   ├── test_case.py       # 用例模型
│   ├── response_rule.py   # 响应规则模型
│   ├── message_template.py# 消息模板模型
│   ├── strategy.py        # 策略模型
│   ├── tool_response.py   # 工具响应模型
│   ├── connection.py      # 连接模型
│   └── connection_log.py  # 日志模型
├── schemas/                # Pydantic模式
├── routers/                # API路由
│   ├── auth.py            # 认证路由
│   ├── test_cases.py      # 用例管理路由
│   ├── templates.py       # 模板路由
│   ├── rules.py           # 规则路由
│   ├── strategies.py      # 策略路由
│   ├── tool_responses.py  # 工具响应路由
│   ├── connections.py     # 连接路由
│   ├── logs.py            # 日志路由
│   ├── websocket.py       # WebSocket路由
│   └── parse.py           # 变量解析路由
├── services/               # 业务服务
│   ├── auth_service.py    # 认证服务
│   ├── variable_parser.py # 变量解析服务
│   └── rule_matcher.py    # 规则匹配引擎
├── utils/                  # 工具模块
│   ├── security.py        # 安全工具
│   └── json_path.py       # JSON路径提取
├── pyproject.toml         # 项目配置
├── Dockerfile             # Docker镜像
├── docker-compose.yml     # Docker编排
├── Makefile               # 构建脚本
├── init.sql               # 数据库初始化
└── requirements.txt       # 依赖列表
```

## 快速开始

### 1. 安装依赖

```bash
# 使用uv安装
make install

# 或手动安装
uv sync
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件配置数据库连接
```

### 3. 启动服务

```bash
# 开发模式
make dev

# 生产模式
make prod
```

### 4. 使用Docker

```bash
# 构建并启动
make docker-build
make docker-up

# 查看日志
make docker-logs
```

## API文档

启动服务后访问:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## 主要功能

### 认证模块
- `POST /api/auth/login` - 登录（首次登录自动注册）
- `POST /api/auth/logout` - 登出
- `GET /api/auth/me` - 获取当前用户信息

### 用例管理
- `GET /api/test-cases` - 用例列表（分页）
- `GET /api/test-cases/{id}` - 用例详情
- `POST /api/test-cases` - 创建用例
- `PUT /api/test-cases/{id}` - 更新用例
- `DELETE /api/test-cases/{id}` - 删除用例
- `POST /api/test-cases/{id}/copy` - 复制用例
- `POST /api/test-cases/{id}/test` - 一键测试
- `POST /api/test-cases/batch-test` - 批量测试

### WebSocket
- `WS /ws/connect` - WebSocket连接（支持双向通信）

### 变量解析
- `POST /api/parse/variables` - 解析JSON路径提取变量

## 开发命令

| 命令 | 说明 |
|------|------|
| `make install` | 安装依赖 |
| `make dev` | 启动开发服务器 |
| `make docker-up` | 启动Docker服务 |
| `make test` | 运行测试 |
| `make lint` | 代码检查 |
| `make format` | 代码格式化 |
| `make clean` | 清理缓存 |

## License

MIT

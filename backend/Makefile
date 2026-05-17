# Makefile for WS-MOCK Backend

# 默认目标
.PHONY: help

# 帮助信息
help:
	@echo "WS-MOCK Backend - 可用命令:"
	@echo ""
	@echo "  make install        - 安装依赖 (使用uv)"
	@echo "  make dev           - 启动开发服务器"
	@echo "  make prod          - 启动生产服务器"
	@echo "  make docker-build  - 构建Docker镜像"
	@echo "  make docker-up     - 启动Docker服务"
	@echo "  make docker-down   - 停止Docker服务"
	@echo "  make docker-logs   - 查看Docker日志"
	@echo "  make db-init       - 初始化数据库"
	@echo "  make test          - 运行测试"
	@echo "  make lint          - 代码检查"
	@echo "  make format        - 代码格式化"
	@echo "  make clean         - 清理缓存和构建文件"

# 环境变量
export ENV ?= dev
export DATABASE_URL ?= mysql+pymysql://root:rootpassword@localhost:3306/ws_mock?charset=utf8mb4

# 安装依赖
install:
	@echo "安装依赖..."
	uv sync
	@echo "依赖安装完成"

# 安装开发依赖
install-dev:
	@echo "安装开发依赖..."
	uv sync --dev
	@echo "开发依赖安装完成"

# 启动开发服务器
dev:
	@echo "启动开发服务器..."
	uv run uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# 启动生产服务器
prod:
	@echo "启动生产服务器..."
	uv run uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4

# 构建Docker镜像
docker-build:
	@echo "构建Docker镜像..."
	docker build -t ws-mock-backend:latest .
	@echo "Docker镜像构建完成"

# 启动Docker服务
docker-up:
	@echo "启动Docker服务..."
	docker-compose up -d
	@echo "Docker服务已启动"

# 停止Docker服务
docker-down:
	@echo "停止Docker服务..."
	docker-compose down
	@echo "Docker服务已停止"

# 查看Docker日志
docker-logs:
	docker-compose logs -f

# 重新构建并启动Docker服务
docker-rebuild: docker-down docker-build docker-up

# 初始化数据库
db-init:
	@echo "初始化数据库..."
	@echo "请确保MySQL服务正在运行"
	uv run python -c "from database import engine, Base; from models import *; Base.metadata.create_all(bind=engine)"
	@echo "数据库初始化完成"

# 运行测试
test:
	@echo "运行测试..."
	uv run pytest tests/ -v

# 代码检查
lint:
	@echo "代码检查..."
	uv run mypy .
	@echo "代码检查完成"

# 代码格式化
format:
	@echo "代码格式化..."
	uv run black .
	uv run isort .
	@echo "代码格式化完成"

# 清理缓存和构建文件
clean:
	@echo "清理文件..."
	find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name "*.pyc" -delete 2>/dev/null || true
	find . -type f -name "*.pyo" -delete 2>/dev/null || true
	find . -type d -name "*.egg-info" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name ".pytest_cache" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name ".mypy_cache" -exec rm -rf {} + 2>/dev/null || true
	rm -rf dist/ build/ *.egg-info
	@echo "清理完成"

# 数据库迁移 (预留)
migrate:
	@echo "数据库迁移..."
	@echo "TODO: 实现数据库迁移脚本"

# 生成requirements.txt
requirements:
	@echo "生成requirements.txt..."
	uv pip freeze > requirements.txt
	@echo "requirements.txt已生成"

# 健康检查
health:
	@echo "检查服务状态..."
	@curl -s http://localhost:8000/health || echo "服务未运行"

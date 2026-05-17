"""
FastAPI应用入口
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from sqlalchemy import text
import re

from config import settings
from database import engine, Base
from routers import (
    auth_router,
    test_cases_router,
    templates_router,
    rules_router,
    strategies_router,
    tool_responses_router,
    connections_router,
    logs_router,
    websocket_router,
    parse_router
)
from utils.logger import app_logger


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    app_logger.info("=" * 60)
    app_logger.info("🚀 WS-MOCK 服务启动中...")
    app_logger.info("=" * 60)
    
    try:
        # 自动创建数据库（如果不存在）
        db_url = str(settings.DATABASE_URL)
        match = re.match(r'mysql\+pymysql://(.+?):(.+?)@(.+?):(\d+)/(.+?)\?', db_url)
        if match:
            user, password, host, port, db_name = match.groups()
            app_logger.info(f"📦 正在检查数据库: {host}:{port}/{db_name}")
            temp_url = f"mysql+pymysql://{user}:{password}@{host}:{port}/?connect_timeout=10"
            from sqlalchemy import create_engine
            temp_engine = create_engine(temp_url, pool_pre_ping=True)
            with temp_engine.connect() as conn:
                conn.execute(text(f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"))
                conn.commit()
            temp_engine.dispose()
            app_logger.info(f"✓ 数据库检查完成")
        
        # 启动时创建表
        app_logger.info("📋 正在创建数据库表...")
        Base.metadata.create_all(bind=engine)
        app_logger.info(f"✓ 数据库表创建完成")
        
        app_logger.info("=" * 60)
        app_logger.info(f"✅ WS-MOCK 服务启动成功！")
        app_logger.info(f"   监听地址: http://{settings.HOST}:{settings.PORT}")
        app_logger.info(f"   调试模式: {settings.DEBUG}")
        app_logger.info("=" * 60)
    except Exception as e:
        app_logger.error(f"✗ 服务启动失败: {e}")
    
    yield
    
    # 关闭时清理资源
    app_logger.info("🛑 WS-MOCK 服务关闭中...")
    app_logger.info("✓ 服务已关闭")


# 创建应用
app = FastAPI(
    title="WS-MOCK API",
    description="WebSocket长连接对话模拟测试平台",
    version="1.0.0",
    lifespan=lifespan
)

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(auth_router)
app.include_router(test_cases_router)
app.include_router(templates_router)
app.include_router(rules_router)
app.include_router(strategies_router)
app.include_router(tool_responses_router)
app.include_router(connections_router)
app.include_router(logs_router)
app.include_router(websocket_router)
app.include_router(parse_router)


@app.get("/")
async def root():
    """根路径"""
    return {
        "name": "WS-MOCK API",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
async def health_check():
    """健康检查"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG
    )

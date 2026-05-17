"""
路由模块
"""
from .auth import router as auth_router
from .test_cases import router as test_cases_router
from .templates import router as templates_router
from .rules import router as rules_router
from .strategies import router as strategies_router
from .tool_responses import router as tool_responses_router
from .connections import router as connections_router
from .logs import router as logs_router
from .websocket import router as websocket_router
from .parse import router as parse_router

__all__ = [
    "auth_router",
    "test_cases_router",
    "templates_router",
    "rules_router",
    "strategies_router",
    "tool_responses_router",
    "connections_router",
    "logs_router",
    "websocket_router",
    "parse_router"
]

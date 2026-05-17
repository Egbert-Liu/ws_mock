"""
日志工具模块
提供统一的日志记录功能，支持不同级别和彩色输出
"""
import json
import logging
import sys
from datetime import datetime
from typing import Optional

# 配置日志格式
LOG_FORMAT = '%(asctime)s | %(levelname)-8s | %(name)s:%(funcName)s:%(lineno)d | %(message)s'
DATE_FORMAT = '%Y-%m-%d %H:%M:%S'


def setup_logger(
    name: str,
    level: int = logging.INFO,
    color: bool = True
) -> logging.Logger:
    """
    创建并配置日志记录器
    
    Args:
        name: 日志记录器名称
        level: 日志级别
        color: 是否使用彩色输出
        
    Returns:
        配置好的日志记录器
    """
    logger = logging.getLogger(name)
    logger.setLevel(level)
    
    # 避免重复添加处理器
    if logger.handlers:
        return logger
    
    # 创建控制台处理器
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(level)
    
    # 设置格式
    formatter = logging.Formatter(LOG_FORMAT, DATE_FORMAT)
    handler.setFormatter(formatter)
    
    logger.addHandler(handler)
    logger.propagate = False
    
    return logger


# 常用日志记录器
app_logger = setup_logger('APP', logging.INFO)
ws_logger = setup_logger('WEBSOCKET', logging.INFO)
rule_logger = setup_logger('RULE', logging.INFO)
variable_logger = setup_logger('VARIABLE', logging.INFO)
api_logger = setup_logger('API', logging.INFO)
db_logger = setup_logger('DATABASE', logging.INFO)


class LogContext:
    """日志上下文管理器，用于追踪执行流程"""
    
    def __init__(self, logger: logging.Logger, operation: str, **kwargs):
        self.logger = logger
        self.operation = operation
        self.kwargs = kwargs
        self.start_time = None
        
    def __enter__(self):
        self.start_time = datetime.now()
        params = ", ".join(f"{k}={v}" for k, v in self.kwargs.items()) if self.kwargs else ""
        self.logger.info(f"▶ {self.operation} 开始" + (f" [{params}]" if params else ""))
        return self
        
    def __exit__(self, exc_type, exc_val, exc_tb):
        duration = (datetime.now() - self.start_time).total_seconds() * 1000
        if exc_type:
            self.logger.error(f"✗ {self.operation} 失败 [{duration:.2f}ms] - {exc_val}")
        else:
            self.logger.info(f"✓ {self.operation} 完成 [{duration:.2f}ms]")
        return False


def log_request(logger: logging.Logger, method: str, path: str, **kwargs):
    """记录API请求"""
    params = ", ".join(f"{k}={v}" for k, v in kwargs.items()) if kwargs else ""
    logger.info(f"📥 请求: {method} {path}" + (f" [{params}]" if params else ""))


def log_response(logger: logging.Logger, method: str, path: str, status: int, **kwargs):
    """记录API响应"""
    params = ", ".join(f"{k}={v}" for k, v in kwargs.items()) if kwargs else ""
    status_icon = "✓" if 200 <= status < 300 else "✗"
    logger.info(f"📤 响应: {method} {path} [{status}] {status_icon}" + (f" [{params}]" if params else ""))


def log_ws_message(logger: logging.Logger, direction: str, connection_id: int, content: str, max_lines: int = 20):
    """
    记录WebSocket消息，支持JSON格式化输出
    
    Args:
        logger: 日志记录器
        direction: 消息方向 ('send' 或 'receive')
        connection_id: 连接ID
        content: 消息内容
        max_lines: 最大显示行数
    """
    icon = "↑" if direction == "send" else "↓"
    direction_cn = "发送" if direction == "send" else "接收"
    
    # 尝试解析JSON并格式化
    try:
        parsed = json.loads(content)
        formatted = json.dumps(parsed, indent=2, ensure_ascii=False)
        lines = formatted.split('\n')
        
        # 如果内容过长，截断中间部分
        if len(lines) > max_lines:
            display_lines = lines[:max_lines//2] + ['    ... [内容过长，已截断] ...'] + lines[-max_lines//2:]
            display_content = '\n'.join(display_lines)
        else:
            display_content = formatted
        
        # 提取关键字段
        msg_type = parsed.get('type', 'N/A')
        logger.info("")
        logger.info(f"{'='*60}")
        logger.info(f"{icon} WS消息 [{direction_cn}] conn={connection_id}")
        logger.info(f"{'─'*60}")
        logger.info(f"📋 类型(type): {msg_type}")
        logger.info(f"📏 长度: {len(content)} 字符, {len(lines)} 行")
        logger.info(f"{'─'*60}")
        logger.info(f"📄 内容:")
        logger.info(display_content)
        logger.info(f"{'='*60}")
        logger.info("")
        
    except json.JSONDecodeError:
        # 非JSON格式，直接显示原始内容
        display_content = content[:200] + "..." if len(content) > 200 else content
        logger.info("")
        logger.info(f"{'='*60}")
        logger.info(f"{icon} WS消息 [{direction_cn}] conn={connection_id} [非JSON]")
        logger.info(f"{'─'*60}")
        logger.info(f"📄 内容: {display_content}")
        logger.info(f"{'='*60}")
        logger.info("")


def log_variable_update(logger: logging.Logger, key: str, value: any, action: str = "set"):
    """记录变量更新"""
    display_value = str(value)[:50] + "..." if len(str(value)) > 50 else value
    logger.debug(f"📌 变量 {action}: {key} = {display_value}")


def log_rule_match(logger: logging.Logger, rule_name: str, matched: bool, reason: str = ""):
    """记录规则匹配结果"""
    if matched:
        logger.info(f"🎯 规则匹配成功: {rule_name}")
    else:
        logger.debug(f"○ 规则不匹配: {rule_name}" + (f" - {reason}" if reason else ""))


def log_execution_flow(logger: logging.Logger, step: str, **context):
    """记录执行流程"""
    ctx = ", ".join(f"{k}={v}" for k, v in context.items()) if context else ""
    logger.debug(f"➤ 流程: {step}" + (f" [{ctx}]" if ctx else ""))

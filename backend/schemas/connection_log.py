"""
日志模式
"""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict, Any


class LogResponse(BaseModel):
    """日志响应"""
    log_id: int
    connection_id: int
    message_type: str
    content: str
    user_id: int
    created_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class LogListResponse(BaseModel):
    """日志列表响应"""
    items: List[LogResponse]
    total: int
    page: int
    page_size: int


class LogExportRequest(BaseModel):
    """日志导出请求"""
    connection_id: Optional[int] = None
    message_type: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None

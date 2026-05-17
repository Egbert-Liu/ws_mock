"""
连接模式
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, Dict, Any


class ConnectionCreate(BaseModel):
    """连接创建"""
    connection_name: str = Field(..., min_length=1, max_length=100)
    config: Dict[str, Any]


class ConnectionUpdate(BaseModel):
    """连接更新"""
    connection_name: Optional[str] = Field(None, max_length=100)
    config: Optional[Dict[str, Any]] = None


class ConnectionResponse(BaseModel):
    """连接响应"""
    connection_id: int
    connection_name: str
    config: Dict[str, Any]
    user_id: int
    created_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

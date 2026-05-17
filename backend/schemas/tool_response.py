"""
工具响应模式
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional


class ToolResponseCreate(BaseModel):
    """工具响应创建"""
    tool_id: int
    tool_name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    response: str = Field(..., min_length=1)


class ToolResponseUpdate(BaseModel):
    """工具响应更新"""
    tool_id: Optional[int] = None
    tool_name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    response: Optional[str] = None


class ToolResponseResponse(BaseModel):
    """工具响应响应"""
    id: int
    tool_id: int
    tool_name: str
    description: Optional[str] = None
    response: str
    create_by: int
    created_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

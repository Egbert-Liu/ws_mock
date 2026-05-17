"""
消息模板模式
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional


class TemplateCreate(BaseModel):
    """模板创建"""
    name: str = Field(..., min_length=1, max_length=100)
    content: str = Field(..., min_length=1)
    description: Optional[str] = None


class TemplateUpdate(BaseModel):
    """模板更新"""
    name: Optional[str] = Field(None, max_length=100)
    content: Optional[str] = None
    description: Optional[str] = None


class TemplateResponse(BaseModel):
    """模板响应"""
    template_id: int
    name: str
    content: str
    description: Optional[str] = None
    create_by: int
    created_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

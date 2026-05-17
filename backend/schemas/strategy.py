"""
策略模式
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, Dict, Any


class StrategyCreate(BaseModel):
    """策略创建"""
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    script_content: Optional[str] = None
    script_param: Optional[Dict[str, Any]] = None


class StrategyUpdate(BaseModel):
    """策略更新"""
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    script_content: Optional[str] = None
    script_param: Optional[Dict[str, Any]] = None


class StrategyResponse(BaseModel):
    """策略响应"""
    strategy_id: int
    name: str
    description: Optional[str] = None
    script_content: Optional[str] = None
    script_param: Optional[Dict[str, Any]] = None
    create_by: int
    created_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

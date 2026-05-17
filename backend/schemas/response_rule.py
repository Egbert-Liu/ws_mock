"""
响应规则模式
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, Dict, Any


class RuleCreate(BaseModel):
    """规则创建"""
    name: str = Field(..., min_length=1, max_length=100)
    trigger_condition: Dict[str, Any]  # JSON存储条件组
    description: Optional[str] = None
    priority: int = Field(default=100, ge=1, le=9999)  # 优先级，1-9999，数值越小优先级越高
    is_use_strategy: bool = False
    strategy_id: Optional[int] = None
    template_id: Optional[int] = None


class RuleUpdate(BaseModel):
    """规则更新"""
    name: Optional[str] = Field(None, max_length=100)
    trigger_condition: Optional[Dict[str, Any]] = None
    description: Optional[str] = None
    priority: Optional[int] = Field(None, ge=1, le=9999)
    is_use_strategy: Optional[bool] = None
    strategy_id: Optional[int] = None
    template_id: Optional[int] = None


class RuleResponse(BaseModel):
    """规则响应"""
    rule_id: int
    name: str
    trigger_condition: str  # JSON字符串
    description: Optional[str] = None
    priority: int = 100
    is_use_strategy: bool
    strategy_id: Optional[int] = None
    template_id: Optional[int] = None
    create_by: int
    created_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

"""
响应规则模型
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean
from sqlalchemy.sql import func
from database import Base


class ResponseRule(Base):
    """响应规则表"""
    __tablename__ = "response_rules"
    
    rule_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, unique=True)
    trigger_condition = Column(Text, nullable=False)  # JSON存储条件组
    description = Column(Text, nullable=True)
    priority = Column(Integer, default=100, nullable=False)  # 优先级，数值越小优先级越高
    is_use_strategy = Column(Boolean, default=False)
    strategy_id = Column(Integer, nullable=True)
    template_id = Column(Integer, nullable=True)
    create_by = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    
    def __repr__(self):
        return f"<ResponseRule(rule_id={self.rule_id}, name='{self.name}', priority={self.priority})>"

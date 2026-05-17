"""
策略模型
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, JSON
from sqlalchemy.sql import func
from database import Base


class Strategy(Base):
    """策略表"""
    __tablename__ = "strategies"
    
    strategy_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    script_content = Column(Text, nullable=True)
    script_param = Column(JSON, nullable=True)
    create_by = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    
    def __repr__(self):
        return f"<Strategy(strategy_id={self.strategy_id}, name='{self.name}')>"

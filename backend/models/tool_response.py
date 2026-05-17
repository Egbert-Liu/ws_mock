"""
工具响应模型
"""
from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func
from database import Base


class ToolResponse(Base):
    """工具响应表"""
    __tablename__ = "tool_responses"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    tool_id = Column(Integer, nullable=False)
    tool_name = Column(String(100), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    response = Column(Text, nullable=False)
    create_by = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    
    def __repr__(self):
        return f"<ToolResponse(id={self.id}, tool_name='{self.tool_name}')>"

"""
消息模板模型
"""
from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func
from database import Base


class MessageTemplate(Base):
    """消息模板表"""
    __tablename__ = "message_templates"
    
    template_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, unique=True)
    content = Column(Text, nullable=False)
    description = Column(Text, nullable=True)
    create_by = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    
    def __repr__(self):
        return f"<MessageTemplate(template_id={self.template_id}, name='{self.name}')>"

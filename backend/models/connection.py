"""
连接模型
"""
from sqlalchemy import Column, Integer, String, DateTime, JSON
from sqlalchemy.sql import func
from database import Base


class Connection(Base):
    """连接表"""
    __tablename__ = "connections"
    
    connection_id = Column(Integer, primary_key=True, autoincrement=True)
    connection_name = Column(String(100), nullable=False, unique=True)
    config = Column(JSON, nullable=False)
    user_id = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    
    def __repr__(self):
        return f"<Connection(connection_id={self.connection_id}, name='{self.connection_name}')>"

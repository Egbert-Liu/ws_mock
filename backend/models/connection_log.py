"""
连接日志模型
"""
from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func
from database import Base


class ConnectionLog(Base):
    """连接日志表"""
    __tablename__ = "connection_logs"
    
    log_id = Column(Integer, primary_key=True, autoincrement=True)
    connection_id = Column(Integer, nullable=False)
    message_type = Column(String(20), nullable=False)  # send/receive
    content = Column(Text, nullable=False)
    user_id = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    
    def __repr__(self):
        return f"<ConnectionLog(log_id={self.log_id}, type='{self.message_type}')>"

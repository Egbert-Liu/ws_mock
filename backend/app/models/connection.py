from sqlalchemy import Column, Integer, String, DateTime, Boolean, JSON
from sqlalchemy.sql import func
from app.core.database import Base


class Connection(Base):
    __tablename__ = "connections"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    ws_url = Column(String(500), nullable=False)
    headers = Column(JSON)
    auth_type = Column(String(20), default="none")
    auth_config = Column(JSON)
    timeout = Column(Integer, default=30)
    reconnect = Column(Boolean, default=True)
    reconnect_interval = Column(Integer, default=5)
    max_reconnect = Column(Integer, default=10)
    create_by = Column(String(50))
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    is_delete = Column(Boolean, default=False)

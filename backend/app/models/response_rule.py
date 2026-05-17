from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.core.database import Base


class ResponseRule(Base):
    __tablename__ = "response_rules"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    match_type = Column(String(20), nullable=False)
    match_pattern = Column(String(500), nullable=False)
    response_type = Column(String(20), default="none")
    response_ref_id = Column(Integer)
    priority = Column(Integer, default=0)
    enabled = Column(Boolean, default=True)
    connection_id = Column(Integer, ForeignKey("connections.id"))
    create_by = Column(String(50))
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    is_delete = Column(Boolean, default=False)

from pydantic import BaseModel
from typing import Optional


class RuleCreate(BaseModel):
    name: str
    match_type: str
    match_pattern: str
    response_type: str = "none"
    response_ref_id: Optional[int] = None
    priority: int = 0
    enabled: bool = True
    connection_id: Optional[int] = None


class RuleUpdate(BaseModel):
    name: Optional[str] = None
    match_type: Optional[str] = None
    match_pattern: Optional[str] = None
    response_type: Optional[str] = None
    response_ref_id: Optional[int] = None
    priority: Optional[int] = None
    enabled: Optional[bool] = None
    connection_id: Optional[int] = None


class RuleResponse(BaseModel):
    id: int
    name: str
    match_type: str
    match_pattern: str
    response_type: str
    response_ref_id: Optional[int]
    priority: int
    enabled: bool
    connection_id: Optional[int]

    class Config:
        from_attributes = True

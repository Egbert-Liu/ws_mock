from pydantic import BaseModel
from typing import Optional


class StrategyCreate(BaseModel):
    name: str
    script: str
    description: Optional[str] = None


class StrategyUpdate(BaseModel):
    name: Optional[str] = None
    script: Optional[str] = None
    description: Optional[str] = None


class StrategyResponse(BaseModel):
    id: int
    name: str
    script: str
    description: Optional[str]

    class Config:
        from_attributes = True

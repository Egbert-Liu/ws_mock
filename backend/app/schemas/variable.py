from pydantic import BaseModel
from typing import Optional


class VariableCreate(BaseModel):
    name: str
    value: str
    description: Optional[str] = None


class VariableUpdate(BaseModel):
    value: Optional[str] = None
    description: Optional[str] = None


class VariableResponse(BaseModel):
    id: int
    name: str
    value: str
    description: Optional[str]

    class Config:
        from_attributes = True

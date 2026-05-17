from pydantic import BaseModel
from typing import Optional, List


class TemplateCreate(BaseModel):
    name: str
    content: str
    category: str = "default"
    description: Optional[str] = None
    variables: Optional[List[str]] = None


class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    variables: Optional[List[str]] = None


class TemplateResponse(BaseModel):
    id: int
    name: str
    content: str
    category: str
    description: Optional[str]
    variables: Optional[List[str]]

    class Config:
        from_attributes = True

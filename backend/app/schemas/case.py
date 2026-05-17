from pydantic import BaseModel
from typing import Optional, List, Any


class TestStep(BaseModel):
    type: str
    template_id: Optional[int] = None
    content: Optional[str] = None
    wait_ms: Optional[int] = None
    assert_rule: Optional[str] = None
    assert_value: Optional[str] = None


class CaseCreate(BaseModel):
    name: str
    description: Optional[str] = None
    connection_id: Optional[int] = None
    steps: List[TestStep]
    variables: Optional[Any] = None


class CaseUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    connection_id: Optional[int] = None
    steps: Optional[List[TestStep]] = None
    variables: Optional[Any] = None


class CaseResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    connection_id: Optional[int]
    steps: List[Any]
    variables: Optional[Any]

    class Config:
        from_attributes = True

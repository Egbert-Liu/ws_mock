from pydantic import BaseModel
from typing import Optional


class UserCreate(BaseModel):
    username: str
    password: str
    email: Optional[str] = None
    role_id: int = 3


class UserUpdate(BaseModel):
    email: Optional[str] = None
    role_id: Optional[int] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    id: int
    username: str
    email: Optional[str]
    role_id: int
    is_active: bool

    class Config:
        from_attributes = True

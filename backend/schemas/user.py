"""
用户模式
"""
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from typing import Optional


class UserCreate(BaseModel):
    """用户创建"""
    username: str = Field(..., min_length=1, max_length=50)
    password: str = Field(..., min_length=1, max_length=200)

    @field_validator('password', mode='before')
    @classmethod
    def truncate_password(cls, v):
        # bcrypt 限制 72 字节
        if isinstance(v, str) and len(v.encode('utf-8')) > 72:
            return v[:72]
        return v


class UserLogin(BaseModel):
    """用户登录"""
    username: str = Field(..., min_length=1, max_length=50)
    password: str = Field(..., min_length=1, max_length=200)

    @field_validator('password', mode='before')
    @classmethod
    def truncate_password(cls, v):
        # bcrypt 限制 72 字节
        if isinstance(v, str) and len(v.encode('utf-8')) > 72:
            return v[:72]
        return v


class UserResponse(BaseModel):
    """用户响应"""
    user_id: int
    username: str
    created_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    """令牌响应"""
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

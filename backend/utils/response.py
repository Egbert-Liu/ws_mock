"""
统一的响应工具
确保前后端响应格式一致
"""
from typing import Any, Optional, Generic, TypeVar
from pydantic import BaseModel, Field
from datetime import datetime


T = TypeVar('T')


class StandardResponse(BaseModel, Generic[T]):
    """标准响应格式"""
    code: int = Field(default=200, description="响应状态码")
    message: str = Field(default="success", description="响应消息")
    data: Optional[T] = Field(default=None, description="响应数据")
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat(), description="响应时间戳")
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat() if v else None
        }


class ErrorResponse(BaseModel):
    """错误响应格式"""
    code: int = Field(..., description="错误状态码")
    message: str = Field(..., description="错误信息")
    details: Optional[Any] = Field(default=None, description="错误详情")
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat(), description="响应时间戳")


def success_response(data: Any = None, message: str = "success") -> dict:
    """
    创建成功响应
    
    Args:
        data: 响应数据
        message: 响应消息
        
    Returns:
        标准格式的响应字典
    """
    return {
        "code": 200,
        "message": message,
        "data": data,
        "timestamp": datetime.now().isoformat()
    }


def error_response(code: int, message: str, details: Any = None) -> dict:
    """
    创建错误响应
    
    Args:
        code: 错误状态码
        message: 错误信息
        details: 错误详情
        
    Returns:
        错误格式的响应字典
    """
    return {
        "code": code,
        "message": message,
        "details": details,
        "timestamp": datetime.now().isoformat()
    }


def paginated_response(items: list, total: int, page: int, page_size: int, message: str = "success") -> dict:
    """
    创建分页响应
    
    Args:
        items: 数据列表
        total: 总条数
        page: 当前页
        page_size: 每页条数
        message: 响应消息
        
    Returns:
        标准格式的分页响应字典
    """
    return {
        "code": 200,
        "message": message,
        "data": {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 1
        },
        "timestamp": datetime.now().isoformat()
    }

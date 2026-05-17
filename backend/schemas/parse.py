"""
变量解析模式
"""
from pydantic import BaseModel
from typing import Dict, Any, List


class ParseVariablesRequest(BaseModel):
    """变量解析请求"""
    content: str
    json_data: Dict[str, Any]
    json_paths: List[str]


class ParseVariablesResponse(BaseModel):
    """变量解析响应"""
    parsed_content: str
    variables: Dict[str, Any]

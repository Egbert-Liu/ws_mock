"""
变量解析路由
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Dict, Any, List

from database import get_db
from schemas.parse import ParseVariablesRequest, ParseVariablesResponse
from services.variable_parser import VariableParser
from routers.auth import get_current_user_id

router = APIRouter(prefix="/api/parse", tags=["变量解析"])


@router.post("/variables", response_model=ParseVariablesResponse)
async def parse_variables(
    request: ParseVariablesRequest,
    user_id: int = Depends(get_current_user_id)
):
    """
    解析JSON路径提取变量
    
    - 从JSON数据中按指定路径提取变量
    - 使用变量渲染模板内容
    - 全局缓存解析变量，供模板、规则、策略渲染
    """
    # 解析变量
    variables = VariableParser.parse_json_paths(request.json_data, request.json_paths)
    
    # 更新全局变量
    VariableParser.update_global_variables(request.json_data, request.json_paths)
    
    # 渲染内容
    parsed_content = VariableParser.render_template(request.content, variables)
    
    return ParseVariablesResponse(
        parsed_content=parsed_content,
        variables=VariableParser.get_global_variables()
    )


@router.get("/variables")
async def get_variables(
    user_id: int = Depends(get_current_user_id)
):
    """获取当前全局变量"""
    return VariableParser.get_global_variables()


@router.delete("/variables")
async def clear_variables(
    user_id: int = Depends(get_current_user_id)
):
    """清空全局变量"""
    VariableParser.clear_global_variables()
    return {"message": "全局变量已清空"}

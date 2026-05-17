"""
工具响应路由
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from schemas.tool_response import ToolResponseCreate, ToolResponseUpdate, ToolResponseResponse
from models.tool_response import ToolResponse
from routers.auth import get_current_user_id
from utils.logger import api_logger, LogContext

router = APIRouter(prefix="/api/tool-responses", tags=["工具响应"])


@router.get("", response_model=List[ToolResponseResponse])
async def list_tool_responses(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取工具响应列表（所有用户可见）"""
    with LogContext(api_logger, "获取工具响应列表", user_id=user_id):
        responses = db.query(ToolResponse).order_by(
            ToolResponse.created_at.desc()
        ).all()
        api_logger.info(f"   工具响应总数: {len(responses)}")
        return [ToolResponseResponse.model_validate(r) for r in responses]


@router.get("/{tool_response_id}", response_model=ToolResponseResponse)
async def get_tool_response(
    tool_response_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取工具响应详情"""
    with LogContext(api_logger, "获取工具响应详情", tool_response_id=tool_response_id, user_id=user_id):
        response = db.query(ToolResponse).filter(
            ToolResponse.id == tool_response_id
        ).first()
        
        if not response:
            api_logger.warning(f"   工具响应不存在: {tool_response_id}")
            raise HTTPException(status_code=404, detail="工具响应不存在")
        
        api_logger.info(f"   工具名称: {response.tool_name}")
        return ToolResponseResponse.model_validate(response)


@router.post("", response_model=ToolResponseResponse)
async def create_tool_response(
    response_data: ToolResponseCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """创建工具响应"""
    with LogContext(api_logger, "创建工具响应", tool_name=response_data.tool_name, user_id=user_id):
        # 检查名称唯一性
        existing = db.query(ToolResponse).filter(ToolResponse.tool_name == response_data.tool_name).first()
        if existing:
            api_logger.warning(f"   工具名称已存在: {response_data.tool_name}")
            raise HTTPException(status_code=400, detail="工具名称已存在")
        
        tool_response = ToolResponse(
            tool_id=response_data.tool_id,
            tool_name=response_data.tool_name,
            description=response_data.description,
            response=response_data.response,
            create_by=user_id
        )
        
        try:
            db.add(tool_response)
            db.commit()
            db.refresh(tool_response)
        except Exception as e:
            db.rollback()
            api_logger.error(f"   创建失败: {e}")
            raise HTTPException(status_code=500, detail="创建工具响应失败")
        
        api_logger.info(f"   创建成功: id={tool_response.id}")
        return ToolResponseResponse.model_validate(tool_response)


@router.put("/{tool_response_id}", response_model=ToolResponseResponse)
async def update_tool_response(
    tool_response_id: int,
    response_data: ToolResponseUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """更新工具响应"""
    with LogContext(api_logger, "更新工具响应", tool_response_id=tool_response_id, user_id=user_id):
        tool_response = db.query(ToolResponse).filter(
            ToolResponse.id == tool_response_id,
            ToolResponse.create_by == user_id
        ).first()
        
        if not tool_response:
            api_logger.warning(f"   工具响应不存在或无权限: {tool_response_id}")
            raise HTTPException(status_code=404, detail="工具响应不存在")
        
        # 检查名称唯一性（排除自己）
        if response_data.tool_name is not None and response_data.tool_name != tool_response.tool_name:
            existing = db.query(ToolResponse).filter(
                ToolResponse.tool_name == response_data.tool_name,
                ToolResponse.id != tool_response_id
            ).first()
            if existing:
                api_logger.warning(f"   新名称已存在: {response_data.tool_name}")
                raise HTTPException(status_code=400, detail="工具名称已存在")
        
        if response_data.tool_id is not None:
            tool_response.tool_id = response_data.tool_id
        if response_data.tool_name is not None:
            api_logger.info(f"   更新名称: {tool_response.tool_name} -> {response_data.tool_name}")
            tool_response.tool_name = response_data.tool_name
        if response_data.description is not None:
            tool_response.description = response_data.description
        if response_data.response is not None:
            tool_response.response = response_data.response
        
        try:
            db.commit()
            db.refresh(tool_response)
        except Exception as e:
            db.rollback()
            api_logger.error(f"   更新失败: {e}")
            raise HTTPException(status_code=500, detail="更新工具响应失败")
        
        api_logger.info(f"   更新完成")
        return ToolResponseResponse.model_validate(tool_response)


@router.delete("/{tool_response_id}")
async def delete_tool_response(
    tool_response_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """删除工具响应"""
    with LogContext(api_logger, "删除工具响应", tool_response_id=tool_response_id, user_id=user_id):
        tool_response = db.query(ToolResponse).filter(
            ToolResponse.id == tool_response_id,
            ToolResponse.create_by == user_id
        ).first()
        
        if not tool_response:
            api_logger.warning(f"   工具响应不存在或无权限: {tool_response_id}")
            raise HTTPException(status_code=404, detail="工具响应不存在")
        
        api_logger.info(f"   删除工具响应: {tool_response.tool_name}")
        
        try:
            db.delete(tool_response)
            db.commit()
        except Exception as e:
            db.rollback()
            api_logger.error(f"   删除失败: {e}")
            raise HTTPException(status_code=500, detail="删除工具响应失败")
        
        api_logger.info(f"   删除成功")
        return {"message": "删除成功"}

"""
连接管理路由
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from schemas.connection import ConnectionCreate, ConnectionUpdate, ConnectionResponse
from models.connection import Connection
from routers.auth import get_current_user_id

router = APIRouter(prefix="/api/connections", tags=["连接管理"])


@router.get("", response_model=List[ConnectionResponse])
async def list_connections(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取连接列表"""
    connections = db.query(Connection).filter(
        Connection.user_id == user_id
    ).order_by(Connection.created_at.desc()).all()
    
    return [ConnectionResponse.model_validate(c) for c in connections]


@router.post("", response_model=ConnectionResponse)
async def create_connection(
    connection_data: ConnectionCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """创建连接"""
    # 检查名称唯一性
    existing = db.query(Connection).filter(Connection.connection_name == connection_data.connection_name).first()
    if existing:
        raise HTTPException(status_code=400, detail="连接名称已存在")
    
    connection = Connection(
        connection_name=connection_data.connection_name,
        config=connection_data.config,
        user_id=user_id
    )
    db.add(connection)
    db.commit()
    db.refresh(connection)
    
    return ConnectionResponse.model_validate(connection)


@router.put("/{connection_id}", response_model=ConnectionResponse)
async def update_connection(
    connection_id: int,
    connection_data: ConnectionUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """更新连接"""
    connection = db.query(Connection).filter(
        Connection.connection_id == connection_id,
        Connection.user_id == user_id
    ).first()
    
    if not connection:
        raise HTTPException(status_code=404, detail="连接不存在")
    
    # 检查名称唯一性（排除自己）
    if connection_data.connection_name is not None and connection_data.connection_name != connection.connection_name:
        existing = db.query(Connection).filter(
            Connection.connection_name == connection_data.connection_name,
            Connection.connection_id != connection_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="连接名称已存在")
    
    if connection_data.connection_name is not None:
        connection.connection_name = connection_data.connection_name
    if connection_data.config is not None:
        connection.config = connection_data.config
    
    db.commit()
    db.refresh(connection)
    
    return ConnectionResponse.model_validate(connection)


@router.delete("/{connection_id}")
async def delete_connection(
    connection_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """删除连接"""
    connection = db.query(Connection).filter(
        Connection.connection_id == connection_id,
        Connection.user_id == user_id
    ).first()
    
    if not connection:
        raise HTTPException(status_code=404, detail="连接不存在")
    
    db.delete(connection)
    db.commit()
    
    return {"message": "删除成功"}

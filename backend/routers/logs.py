"""
日志管理路由
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import Optional, List
import csv
import io
from datetime import datetime

from database import get_db
from schemas.connection_log import LogResponse, LogListResponse, LogExportRequest
from models.connection_log import ConnectionLog
from routers.auth import get_current_user_id

router = APIRouter(prefix="/api/logs", tags=["日志管理"])


@router.get("", response_model=LogListResponse)
async def list_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    connection_id: Optional[int] = None,
    message_type: Optional[str] = None,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取日志列表（支持按连接ID、消息类型筛选）"""
    query = db.query(ConnectionLog).filter(ConnectionLog.user_id == user_id)
    
    if connection_id:
        query = query.filter(ConnectionLog.connection_id == connection_id)
    if message_type:
        query = query.filter(ConnectionLog.message_type == message_type)
    
    total = query.count()
    items = query.order_by(ConnectionLog.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    
    return LogListResponse(
        items=[LogResponse.model_validate(log) for log in items],
        total=total,
        page=page,
        page_size=page_size
    )


@router.get("/export")
async def export_logs(
    connection_id: Optional[int] = None,
    message_type: Optional[str] = None,
    start_time: Optional[datetime] = None,
    end_time: Optional[datetime] = None,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """导出日志"""
    query = db.query(ConnectionLog).filter(ConnectionLog.user_id == user_id)
    
    if connection_id:
        query = query.filter(ConnectionLog.connection_id == connection_id)
    if message_type:
        query = query.filter(ConnectionLog.message_type == message_type)
    if start_time:
        query = query.filter(ConnectionLog.created_at >= start_time)
    if end_time:
        query = query.filter(ConnectionLog.created_at <= end_time)
    
    logs = query.order_by(ConnectionLog.created_at.desc()).all()
    
    # 生成CSV
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["日志ID", "连接ID", "消息类型", "内容", "创建时间"])
    
    for log in logs:
        writer.writerow([
            log.log_id,
            log.connection_id,
            log.message_type,
            log.content,
            log.created_at.isoformat() if log.created_at else ""
        ])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=logs.csv"}
    )

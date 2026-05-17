from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.connection import Connection
from app.schemas.connection import ConnectionCreate, ConnectionUpdate, ConnectionResponse

router = APIRouter()


@router.get("", response_model=List[ConnectionResponse])
async def list_connections(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Connection).where(Connection.is_delete == False).order_by(Connection.created_at.desc())
    )
    return result.scalars().all()


@router.post("", response_model=ConnectionResponse, status_code=201)
async def create_connection(
    conn_in: ConnectionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    conn = Connection(**conn_in.model_dump(), create_by=current_user.username)
    db.add(conn)
    await db.commit()
    await db.refresh(conn)
    return conn


@router.get("/{conn_id}", response_model=ConnectionResponse)
async def get_connection(
    conn_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Connection).where(Connection.id == conn_id, Connection.is_delete == False))
    conn = result.scalar_one_or_none()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    return conn


@router.put("/{conn_id}", response_model=ConnectionResponse)
async def update_connection(
    conn_id: int,
    conn_in: ConnectionUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Connection).where(Connection.id == conn_id, Connection.is_delete == False))
    conn = result.scalar_one_or_none()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    update_data = conn_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(conn, key, value)
    await db.commit()
    await db.refresh(conn)
    return conn


@router.delete("/{conn_id}")
async def delete_connection(
    conn_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Connection).where(Connection.id == conn_id, Connection.is_delete == False))
    conn = result.scalar_one_or_none()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    conn.is_delete = True
    await db.commit()
    return {"code": 200, "msg": "deleted", "data": None}

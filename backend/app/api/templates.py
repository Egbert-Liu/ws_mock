from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.message_template import MessageTemplate
from app.schemas.template import TemplateCreate, TemplateUpdate, TemplateResponse

router = APIRouter()


@router.get("", response_model=List[TemplateResponse])
async def list_templates(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(MessageTemplate).where(MessageTemplate.is_delete == False).order_by(MessageTemplate.created_at.desc())
    )
    return result.scalars().all()


@router.post("", response_model=TemplateResponse, status_code=201)
async def create_template(
    tpl_in: TemplateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    tpl = MessageTemplate(**tpl_in.model_dump(), create_by=current_user.username)
    db.add(tpl)
    await db.commit()
    await db.refresh(tpl)
    return tpl


@router.get("/{tpl_id}", response_model=TemplateResponse)
async def get_template(tpl_id: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(MessageTemplate).where(MessageTemplate.id == tpl_id, MessageTemplate.is_delete == False))
    tpl = result.scalar_one_or_none()
    if not tpl:
        raise HTTPException(status_code=404, detail="Template not found")
    return tpl


@router.put("/{tpl_id}", response_model=TemplateResponse)
async def update_template(
    tpl_id: int,
    tpl_in: TemplateUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(MessageTemplate).where(MessageTemplate.id == tpl_id, MessageTemplate.is_delete == False))
    tpl = result.scalar_one_or_none()
    if not tpl:
        raise HTTPException(status_code=404, detail="Template not found")
    update_data = tpl_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(tpl, key, value)
    await db.commit()
    await db.refresh(tpl)
    return tpl


@router.delete("/{tpl_id}")
async def delete_template(
    tpl_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(MessageTemplate).where(MessageTemplate.id == tpl_id, MessageTemplate.is_delete == False))
    tpl = result.scalar_one_or_none()
    if not tpl:
        raise HTTPException(status_code=404, detail="Template not found")
    tpl.is_delete = True
    await db.commit()
    return {"code": 200, "msg": "deleted", "data": None}

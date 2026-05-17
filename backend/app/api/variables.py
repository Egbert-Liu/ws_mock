from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.global_variable import GlobalVariable
from app.schemas.variable import VariableCreate, VariableUpdate, VariableResponse

router = APIRouter()


@router.get("", response_model=List[VariableResponse])
async def list_variables(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(GlobalVariable).where(GlobalVariable.is_delete == False).order_by(GlobalVariable.created_at.desc())
    )
    return result.scalars().all()


@router.post("", response_model=VariableResponse, status_code=201)
async def create_variable(
    var_in: VariableCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    var = GlobalVariable(**var_in.model_dump(), create_by=current_user.username)
    db.add(var)
    await db.commit()
    await db.refresh(var)
    return var


@router.put("/{var_id}", response_model=VariableResponse)
async def update_variable(
    var_id: int,
    var_in: VariableUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(GlobalVariable).where(GlobalVariable.id == var_id, GlobalVariable.is_delete == False))
    var = result.scalar_one_or_none()
    if not var:
        raise HTTPException(status_code=404, detail="Variable not found")
    update_data = var_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(var, key, value)
    await db.commit()
    await db.refresh(var)
    return var


@router.delete("/{var_id}")
async def delete_variable(
    var_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(GlobalVariable).where(GlobalVariable.id == var_id, GlobalVariable.is_delete == False))
    var = result.scalar_one_or_none()
    if not var:
        raise HTTPException(status_code=404, detail="Variable not found")
    var.is_delete = True
    await db.commit()
    return {"code": 200, "msg": "deleted", "data": None}

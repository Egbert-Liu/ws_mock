from fastapi import APIRouter, Depends
from app.core.deps import get_current_user
from app.models.user import User

router = APIRouter()


@router.get("")
async def list_tool_responses(current_user: User = Depends(get_current_user)):
    return {"code": 200, "msg": "ok", "data": []}


@router.post("")
async def create_tool_response(current_user: User = Depends(get_current_user)):
    return {"code": 200, "msg": "created", "data": None}

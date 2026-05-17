"""
认证路由
"""
import logging
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import Optional

from database import get_db
from schemas.user import UserLogin, UserResponse, TokenResponse
from services.auth_service import AuthService
from utils.security import decode_token

# 配置日志
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["认证"])
security = HTTPBearer()


def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> int:
    """获取当前用户ID"""
    token = credentials.credentials
    payload = decode_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="无效的令牌")
    
    user_id = int(payload.get("sub", 0))
    if not user_id:
        raise HTTPException(status_code=401, detail="无效的用户")
    
    return user_id


@router.post("/login", response_model=TokenResponse)
async def login(
    request: Request,
    login_data: UserLogin,
    db: Session = Depends(get_db)
):
    """用户登录（首次登录自动注册）"""
    logger.info(f"[AUTH] 收到登录请求 - 用户名: {login_data.username}")
    logger.debug(f"[AUTH] 请求体: {login_data}")
    
    try:
        user, access_token = AuthService.login(
            db, 
            login_data.username, 
            login_data.password
        )
        logger.info(f"[AUTH] 登录成功 - 用户ID: {user.user_id}, 用户名: {user.username}")
        return TokenResponse(
            access_token=access_token,
            user=UserResponse.model_validate(user)
        )
    except ValueError as e:
        logger.error(f"[AUTH] 登录失败 - 用户名: {login_data.username}, 错误: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.exception(f"[AUTH] 登录异常 - 用户名: {login_data.username}, 错误: {str(e)}")
        raise HTTPException(status_code=500, detail=f"服务器内部错误: {str(e)}")


@router.post("/logout")
async def logout():
    """用户登出（前端清除令牌即可）"""
    return {"message": "登出成功"}


@router.get("/me", response_model=UserResponse)
async def get_current_user(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """获取当前用户信息"""
    user = AuthService.get_current_user(db, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    return UserResponse.model_validate(user)

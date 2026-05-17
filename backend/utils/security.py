"""
安全工具模块
"""
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from jose import JWTError, jwt
from passlib.context import CryptContext
from config import settings

# 配置日志
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

# 密码上下文 - 使用 argon2 算法（无长度限制）
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """验证密码"""
    logger.debug(f"[SECURITY] 验证密码 - 密码长度: {len(plain_password)}")
    result = pwd_context.verify(plain_password, hashed_password)
    logger.debug(f"[SECURITY] 密码验证结果: {result}")
    return result


def get_password_hash(password: str) -> str:
    """获取密码哈希"""
    logger.debug(f"[SECURITY] 开始哈希密码 - 密码长度: {len(password)}")
    hashed = pwd_context.hash(password)
    logger.debug(f"[SECURITY] 哈希完成 - 哈希长度: {len(hashed)}")
    return hashed


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """创建访问令牌"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    logger.debug(f"[SECURITY] 令牌创建 - data: {data}")
    return encoded_jwt


def decode_token(token: str) -> Optional[Dict[str, Any]]:
    """解码令牌"""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        logger.debug(f"[SECURITY] 令牌解码成功: {payload}")
        return payload
    except JWTError as e:
        logger.warning(f"[SECURITY] 令牌解码失败: {str(e)}")
        return None

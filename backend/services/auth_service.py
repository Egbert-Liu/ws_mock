"""
认证服务
"""
import logging
from typing import Optional, Tuple
from sqlalchemy.orm import Session
from models.user import User
from utils.security import verify_password, get_password_hash, create_access_token
from datetime import timedelta
from config import settings

# 配置日志
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)


class AuthService:
    """认证服务"""
    
    @staticmethod
    def register(db: Session, username: str, password: str) -> Tuple[User, str]:
        """
        注册新用户
        
        Args:
            db: 数据库会话
            username: 用户名
            password: 密码
            
        Returns:
            (用户对象, 访问令牌)
        """
        logger.info(f"[AUTH_SERVICE] 开始注册用户 - 用户名: {username}")
        logger.debug(f"[AUTH_SERVICE] 原始密码长度: {len(password)} bytes")
        
        # 检查用户是否已存在
        existing_user = db.query(User).filter(User.username == username).first()
        if existing_user:
            logger.warning(f"[AUTH_SERVICE] 用户已存在 - 用户名: {username}")
            raise ValueError("用户名已存在")
        
        try:
            # 创建用户
            password_hash = get_password_hash(password)
            logger.debug(f"[AUTH_SERVICE] 密码哈希完成 - 哈希长度: {len(password_hash)}")
            
            user = User(username=username, password_hash=password_hash)
            db.add(user)
            db.commit()
            db.refresh(user)
            
            logger.info(f"[AUTH_SERVICE] 用户注册成功 - 用户ID: {user.user_id}")
            
            # 创建访问令牌
            access_token = create_access_token(
                data={"sub": str(user.user_id), "username": user.username}
            )
            logger.debug(f"[AUTH_SERVICE] 令牌创建完成 - 令牌长度: {len(access_token)}")
            
            return user, access_token
        except Exception as e:
            logger.exception(f"[AUTH_SERVICE] 注册失败 - 用户名: {username}, 错误: {str(e)}")
            db.rollback()
            raise
    
    @staticmethod
    def login(db: Session, username: str, password: str) -> Tuple[User, str]:
        """
        用户登录
        
        Args:
            db: 数据库会话
            username: 用户名
            password: 密码
            
        Returns:
            (用户对象, 访问令牌)
        """
        logger.info(f"[AUTH_SERVICE] 开始登录 - 用户名: {username}")
        logger.debug(f"[AUTH_SERVICE] 密码长度: {len(password)} bytes")
        
        # 查找用户
        user = db.query(User).filter(User.username == username).first()
        
        if not user:
            logger.info(f"[AUTH_SERVICE] 用户不存在，执行自动注册 - 用户名: {username}")
            # 首次登录自动注册
            return AuthService.register(db, username, password)
        
        # 验证密码
        logger.debug(f"[AUTH_SERVICE] 验证密码 - 用户ID: {user.user_id}")
        if not verify_password(password, user.password_hash):
            logger.warning(f"[AUTH_SERVICE] 密码错误 - 用户名: {username}")
            raise ValueError("密码错误")
        
        # 创建访问令牌
        access_token = create_access_token(
            data={"sub": str(user.user_id), "username": user.username}
        )
        
        logger.info(f"[AUTH_SERVICE] 登录成功 - 用户ID: {user.user_id}")
        return user, access_token
    
    @staticmethod
    def get_current_user(db: Session, user_id: int) -> Optional[User]:
        """
        获取当前用户
        
        Args:
            db: 数据库会话
            user_id: 用户ID
            
        Returns:
            用户对象或None
        """
        return db.query(User).filter(User.user_id == user_id).first()

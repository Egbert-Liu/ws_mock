"""
策略管理路由
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from schemas.strategy import StrategyCreate, StrategyUpdate, StrategyResponse
from models.strategy import Strategy
from routers.auth import get_current_user_id
from utils.logger import api_logger, LogContext

router = APIRouter(prefix="/api/strategies", tags=["策略管理"])


@router.get("", response_model=List[StrategyResponse])
async def list_strategies(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取策略列表（所有用户可见）"""
    with LogContext(api_logger, "获取策略列表", user_id=user_id):
        strategies = db.query(Strategy).order_by(
            Strategy.created_at.desc()
        ).all()
        api_logger.info(f"   策略总数: {len(strategies)}")
        return [StrategyResponse.model_validate(s) for s in strategies]


@router.get("/{strategy_id}", response_model=StrategyResponse)
async def get_strategy(
    strategy_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取策略详情"""
    with LogContext(api_logger, "获取策略详情", strategy_id=strategy_id, user_id=user_id):
        strategy = db.query(Strategy).filter(
            Strategy.strategy_id == strategy_id
        ).first()
        
        if not strategy:
            api_logger.warning(f"   策略不存在: {strategy_id}")
            raise HTTPException(status_code=404, detail="策略不存在")
        
        api_logger.info(f"   策略名称: {strategy.name}")
        return StrategyResponse.model_validate(strategy)


@router.post("", response_model=StrategyResponse)
async def create_strategy(
    strategy_data: StrategyCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """创建策略"""
    with LogContext(api_logger, "创建策略", name=strategy_data.name, user_id=user_id):
        # 检查名称唯一性
        existing = db.query(Strategy).filter(Strategy.name == strategy_data.name).first()
        if existing:
            api_logger.warning(f"   策略名称已存在: {strategy_data.name}")
            raise HTTPException(status_code=400, detail="策略名称已存在")
        
        api_logger.info(f"   脚本参数: {strategy_data.script_param}")
        
        strategy = Strategy(
            name=strategy_data.name,
            description=strategy_data.description,
            script_content=strategy_data.script_content,
            script_param=strategy_data.script_param,
            create_by=user_id
        )
        
        try:
            db.add(strategy)
            db.commit()
            db.refresh(strategy)
        except Exception as e:
            db.rollback()
            api_logger.error(f"   创建失败: {e}")
            raise HTTPException(status_code=500, detail="创建策略失败")
        
        api_logger.info(f"   创建成功: strategy_id={strategy.strategy_id}")
        return StrategyResponse.model_validate(strategy)


@router.put("/{strategy_id}", response_model=StrategyResponse)
async def update_strategy(
    strategy_id: int,
    strategy_data: StrategyUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """更新策略"""
    with LogContext(api_logger, "更新策略", strategy_id=strategy_id, user_id=user_id):
        strategy = db.query(Strategy).filter(
            Strategy.strategy_id == strategy_id,
            Strategy.create_by == user_id
        ).first()
        
        if not strategy:
            api_logger.warning(f"   策略不存在或无权限: {strategy_id}")
            raise HTTPException(status_code=404, detail="策略不存在")
        
        # 检查名称唯一性（排除自己）
        if strategy_data.name is not None and strategy_data.name != strategy.name:
            existing = db.query(Strategy).filter(
                Strategy.name == strategy_data.name,
                Strategy.strategy_id != strategy_id
            ).first()
            if existing:
                api_logger.warning(f"   新名称已存在: {strategy_data.name}")
                raise HTTPException(status_code=400, detail="策略名称已存在")
        
        if strategy_data.name is not None:
            api_logger.info(f"   更新名称: {strategy.name} -> {strategy_data.name}")
            strategy.name = strategy_data.name
        if strategy_data.description is not None:
            strategy.description = strategy_data.description
        if strategy_data.script_content is not None:
            strategy.script_content = strategy_data.script_content
        if strategy_data.script_param is not None:
            strategy.script_param = strategy_data.script_param
        
        try:
            db.commit()
            db.refresh(strategy)
        except Exception as e:
            db.rollback()
            api_logger.error(f"   更新失败: {e}")
            raise HTTPException(status_code=500, detail="更新策略失败")
        
        api_logger.info(f"   更新完成")
        return StrategyResponse.model_validate(strategy)


@router.delete("/{strategy_id}")
async def delete_strategy(
    strategy_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """删除策略"""
    with LogContext(api_logger, "删除策略", strategy_id=strategy_id, user_id=user_id):
        strategy = db.query(Strategy).filter(
            Strategy.strategy_id == strategy_id,
            Strategy.create_by == user_id
        ).first()
        
        if not strategy:
            api_logger.warning(f"   策略不存在或无权限: {strategy_id}")
            raise HTTPException(status_code=404, detail="策略不存在")
        
        api_logger.info(f"   删除策略: {strategy.name}")
        
        try:
            db.delete(strategy)
            db.commit()
        except Exception as e:
            db.rollback()
            api_logger.error(f"   删除失败: {e}")
            raise HTTPException(status_code=500, detail="删除策略失败")
        
        api_logger.info(f"   删除成功")
        return {"message": "删除成功"}

"""
响应规则路由
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import json

from database import get_db
from schemas.response_rule import RuleCreate, RuleUpdate, RuleResponse
from models.response_rule import ResponseRule
from routers.auth import get_current_user_id
from utils.logger import api_logger, LogContext

router = APIRouter(prefix="/api/rules", tags=["响应规则"])


@router.get("", response_model=List[RuleResponse])
async def list_rules(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取规则列表（按优先级排序）"""
    with LogContext(api_logger, "获取规则列表", user_id=user_id):
        # 按优先级升序排序（优先级高的排前面），相同优先级按创建时间降序
        rules = db.query(ResponseRule).order_by(
            ResponseRule.priority.asc(),
            ResponseRule.created_at.desc()
        ).all()
        api_logger.info(f"   规则总数: {len(rules)}")
        return [RuleResponse.model_validate(r) for r in rules]


@router.get("/{rule_id}", response_model=RuleResponse)
async def get_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取规则详情"""
    with LogContext(api_logger, "获取规则详情", rule_id=rule_id, user_id=user_id):
        rule = db.query(ResponseRule).filter(
            ResponseRule.rule_id == rule_id
        ).first()
        
        if not rule:
            api_logger.warning(f"   规则不存在: {rule_id}")
            raise HTTPException(status_code=404, detail="规则不存在")
        
        api_logger.info(f"   规则名称: {rule.name}")
        return RuleResponse.model_validate(rule)


@router.post("", response_model=RuleResponse)
async def create_rule(
    rule_data: RuleCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """创建规则"""
    with LogContext(api_logger, "创建规则", name=rule_data.name, user_id=user_id):
        # 检查名称唯一性
        existing = db.query(ResponseRule).filter(ResponseRule.name == rule_data.name).first()
        if existing:
            api_logger.warning(f"   规则名称已存在: {rule_data.name}")
            raise HTTPException(status_code=400, detail="规则名称已存在")
        
        # 验证策略/模板互斥
        api_logger.info(f"   使用策略: {rule_data.is_use_strategy}")
        api_logger.info(f"   策略ID: {rule_data.strategy_id}")
        api_logger.info(f"   模板ID: {rule_data.template_id}")
        
        if rule_data.is_use_strategy and rule_data.template_id:
            api_logger.warning(f"   策略和模板不能同时选择")
            raise HTTPException(status_code=400, detail="策略和模板不能同时选择")
        if not rule_data.is_use_strategy and not rule_data.template_id:
            api_logger.warning(f"   必须选择策略或模板")
            raise HTTPException(status_code=400, detail="必须选择策略或模板")
        
        rule = ResponseRule(
            name=rule_data.name,
            trigger_condition=json.dumps(rule_data.trigger_condition),
            description=rule_data.description,
            priority=rule_data.priority,
            is_use_strategy=rule_data.is_use_strategy,
            strategy_id=rule_data.strategy_id,
            template_id=rule_data.template_id,
            create_by=user_id
        )
        
        try:
            db.add(rule)
            db.commit()
            db.refresh(rule)
        except Exception as e:
            db.rollback()
            api_logger.error(f"   创建失败: {e}")
            raise HTTPException(status_code=500, detail="创建规则失败")
        
        api_logger.info(f"   创建成功: rule_id={rule.rule_id}")
        return RuleResponse.model_validate(rule)


@router.put("/{rule_id}", response_model=RuleResponse)
async def update_rule(
    rule_id: int,
    rule_data: RuleUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """更新规则"""
    with LogContext(api_logger, "更新规则", rule_id=rule_id, user_id=user_id):
        rule = db.query(ResponseRule).filter(
            ResponseRule.rule_id == rule_id,
            ResponseRule.create_by == user_id
        ).first()
        
        if not rule:
            api_logger.warning(f"   规则不存在或无权限: {rule_id}")
            raise HTTPException(status_code=404, detail="规则不存在")
        
        # 检查名称唯一性（排除自己）
        if rule_data.name is not None and rule_data.name != rule.name:
            existing = db.query(ResponseRule).filter(
                ResponseRule.name == rule_data.name,
                ResponseRule.rule_id != rule_id
            ).first()
            if existing:
                api_logger.warning(f"   新名称已存在: {rule_data.name}")
                raise HTTPException(status_code=400, detail="规则名称已存在")
        
        if rule_data.name is not None:
            api_logger.info(f"   更新名称: {rule.name} -> {rule_data.name}")
            rule.name = rule_data.name
        if rule_data.trigger_condition is not None:
            rule.trigger_condition = json.dumps(rule_data.trigger_condition)
        if rule_data.description is not None:
            rule.description = rule_data.description
        if rule_data.priority is not None:
            rule.priority = rule_data.priority
        if rule_data.is_use_strategy is not None:
            rule.is_use_strategy = rule_data.is_use_strategy
        if rule_data.strategy_id is not None:
            rule.strategy_id = rule_data.strategy_id
        if rule_data.template_id is not None:
            rule.template_id = rule_data.template_id
        
        # 验证策略/模板互斥
        if rule.is_use_strategy and rule.template_id:
            api_logger.warning(f"   策略和模板不能同时选择")
            raise HTTPException(status_code=400, detail="策略和模板不能同时选择")
        if not rule.is_use_strategy and not rule.template_id:
            api_logger.warning(f"   必须选择策略或模板")
            raise HTTPException(status_code=400, detail="必须选择策略或模板")
        
        try:
            db.commit()
            db.refresh(rule)
        except Exception as e:
            db.rollback()
            api_logger.error(f"   更新失败: {e}")
            raise HTTPException(status_code=500, detail="更新规则失败")
        
        api_logger.info(f"   更新完成")
        return RuleResponse.model_validate(rule)


@router.delete("/{rule_id}")
async def delete_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """删除规则"""
    with LogContext(api_logger, "删除规则", rule_id=rule_id, user_id=user_id):
        rule = db.query(ResponseRule).filter(
            ResponseRule.rule_id == rule_id,
            ResponseRule.create_by == user_id
        ).first()
        
        if not rule:
            api_logger.warning(f"   规则不存在或无权限: {rule_id}")
            raise HTTPException(status_code=404, detail="规则不存在")
        
        api_logger.info(f"   删除规则: {rule.name}")
        
        try:
            db.delete(rule)
            db.commit()
        except Exception as e:
            db.rollback()
            api_logger.error(f"   删除失败: {e}")
            raise HTTPException(status_code=500, detail="删除规则失败")
        
        api_logger.info(f"   删除成功")
        return {"message": "删除成功"}

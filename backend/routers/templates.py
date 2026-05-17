"""
消息模板路由
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from schemas.message_template import TemplateCreate, TemplateUpdate, TemplateResponse
from models.message_template import MessageTemplate
from routers.auth import get_current_user_id
from utils.logger import api_logger, LogContext, log_request, log_response

router = APIRouter(prefix="/api/templates", tags=["消息模板"])


@router.get("", response_model=List[TemplateResponse])
async def list_templates(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取模板列表（所有用户可见）"""
    with LogContext(api_logger, "获取模板列表", user_id=user_id):
        templates = db.query(MessageTemplate).order_by(
            MessageTemplate.created_at.desc()
        ).all()
        api_logger.info(f"   模板总数: {len(templates)}")
        return [TemplateResponse.model_validate(t) for t in templates]


@router.get("/{template_id}", response_model=TemplateResponse)
async def get_template(
    template_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取模板详情"""
    with LogContext(api_logger, "获取模板详情", template_id=template_id, user_id=user_id):
        template = db.query(MessageTemplate).filter(
            MessageTemplate.template_id == template_id
        ).first()
        
        if not template:
            api_logger.warning(f"   模板不存在: {template_id}")
            raise HTTPException(status_code=404, detail="模板不存在")
        
        api_logger.info(f"   模板名称: {template.name}")
        return TemplateResponse.model_validate(template)


@router.post("", response_model=TemplateResponse)
async def create_template(
    template_data: TemplateCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """创建模板"""
    with LogContext(api_logger, "创建模板", name=template_data.name, user_id=user_id):
        # 检查名称唯一性
        existing = db.query(MessageTemplate).filter(MessageTemplate.name == template_data.name).first()
        if existing:
            api_logger.warning(f"   模板名称已存在: {template_data.name}")
            raise HTTPException(status_code=400, detail="模板名称已存在")
        
        api_logger.info(f"   模板内容长度: {len(template_data.content)} 字符")
        
        template = MessageTemplate(
            name=template_data.name,
            content=template_data.content,
            description=template_data.description,
            create_by=user_id
        )
        
        try:
            db.add(template)
            db.commit()
            db.refresh(template)
        except Exception as e:
            db.rollback()
            api_logger.error(f"   创建失败: {e}")
            raise HTTPException(status_code=500, detail="创建模板失败")
        
        api_logger.info(f"   创建成功: template_id={template.template_id}")
        return TemplateResponse.model_validate(template)


@router.put("/{template_id}", response_model=TemplateResponse)
async def update_template(
    template_id: int,
    template_data: TemplateUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """更新模板"""
    with LogContext(api_logger, "更新模板", template_id=template_id, user_id=user_id):
        template = db.query(MessageTemplate).filter(
            MessageTemplate.template_id == template_id,
            MessageTemplate.create_by == user_id
        ).first()
        
        if not template:
            api_logger.warning(f"   模板不存在或无权限: {template_id}")
            raise HTTPException(status_code=404, detail="模板不存在")
        
        # 检查名称唯一性（排除自己）
        if template_data.name is not None and template_data.name != template.name:
            existing = db.query(MessageTemplate).filter(
                MessageTemplate.name == template_data.name,
                MessageTemplate.template_id != template_id
            ).first()
            if existing:
                api_logger.warning(f"   新名称已存在: {template_data.name}")
                raise HTTPException(status_code=400, detail="模板名称已存在")
        
        if template_data.name is not None:
            api_logger.info(f"   更新名称: {template.name} -> {template_data.name}")
            template.name = template_data.name
        if template_data.content is not None:
            template.content = template_data.content
        if template_data.description is not None:
            template.description = template_data.description
        
        try:
            db.commit()
            db.refresh(template)
        except Exception as e:
            db.rollback()
            api_logger.error(f"   更新失败: {e}")
            raise HTTPException(status_code=500, detail="更新模板失败")
        
        api_logger.info(f"   更新完成")
        return TemplateResponse.model_validate(template)


@router.delete("/{template_id}")
async def delete_template(
    template_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """删除模板"""
    with LogContext(api_logger, "删除模板", template_id=template_id, user_id=user_id):
        template = db.query(MessageTemplate).filter(
            MessageTemplate.template_id == template_id,
            MessageTemplate.create_by == user_id
        ).first()
        
        if not template:
            api_logger.warning(f"   模板不存在或无权限: {template_id}")
            raise HTTPException(status_code=404, detail="模板不存在")
        
        api_logger.info(f"   删除模板: {template.name}")
        
        try:
            db.delete(template)
            db.commit()
        except Exception as e:
            db.rollback()
            api_logger.error(f"   删除失败: {e}")
            raise HTTPException(status_code=500, detail="删除模板失败")
        
        api_logger.info(f"   删除成功")
        return {"message": "删除成功"}

"""
用例管理路由
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import select, delete
from typing import Optional, List
from pydantic import BaseModel

from database import get_db
from schemas.test_case import (
    TestCaseCreate, TestCaseUpdate, TestCaseResponse,
    TestCaseListResponse, CaseCopyResponse, BatchTestRequest
)
from models.test_case import TestCase, CaseRuleRelation, CaseTemplateRelation
from routers.auth import get_current_user_id
from utils.logger import api_logger, LogContext

router = APIRouter(prefix="/api/test-cases", tags=["用例管理"])


@router.get("", response_model=TestCaseListResponse)
async def list_test_cases(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    module: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取用例分页列表（所有用户可见）"""
    with LogContext(api_logger, "获取用例列表", user_id=user_id, module=module, status=status):
        query = db.query(TestCase)
        
        if module:
            query = query.filter(TestCase.module == module)
        if status:
            query = query.filter(TestCase.status == status)
        
        total = query.count()
        items = query.order_by(TestCase.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
        
        # 性能优化：批量查询所有关联的rule_ids和template_ids（修复N+1查询问题）
        case_ids = [item.case_id for item in items]
        
        if case_ids:
            # 一次性查询所有规则关联
            rule_mappings = db.execute(
                select(CaseRuleRelation.c.case_id, CaseRuleRelation.c.rule_id).where(
                    CaseRuleRelation.c.case_id.in_(case_ids)
                )
            ).fetchall()
            
            # 一次性查询所有模板关联
            template_mappings = db.execute(
                select(CaseTemplateRelation.c.case_id, CaseTemplateRelation.c.template_id).where(
                    CaseTemplateRelation.c.case_id.in_(case_ids)
                )
            ).fetchall()
            
            # 构建映射字典
            rule_map = {}
            for case_id, rule_id in rule_mappings:
                if case_id not in rule_map:
                    rule_map[case_id] = []
                rule_map[case_id].append(rule_id)
            
            template_map = {}
            for case_id, template_id in template_mappings:
                if case_id not in template_map:
                    template_map[case_id] = []
                template_map[case_id].append(template_id)
        else:
            rule_map = {}
            template_map = {}
        
        # 构建结果
        result = []
        for item in items:
            item_config = item.config or {}
            global_variables = item_config.get('global_variables', {})
            
            result.append(TestCaseResponse(
                case_id=item.case_id,
                title=item.title,
                module=item.module,
                status=item.status,
                config=item_config,
                description=item.description,
                create_by=item.create_by,
                created_at=item.created_at,
                rule_ids=rule_map.get(item.case_id, []),
                template_ids=template_map.get(item.case_id, []),
                global_variables=global_variables
            ))
        
        api_logger.info(f"   用例总数: {total}")
        return TestCaseListResponse(
            items=result,
            total=total,
            page=page,
            page_size=page_size
        )


@router.get("/{case_id}", response_model=TestCaseResponse)
async def get_test_case(
    case_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """获取用例详情"""
    with LogContext(api_logger, "获取用例详情", case_id=case_id, user_id=user_id):
        case = db.query(TestCase).filter(
            TestCase.case_id == case_id,
            TestCase.create_by == user_id
        ).first()
        
        if not case:
            api_logger.warning(f"   用例不存在: {case_id}")
            raise HTTPException(status_code=404, detail="用例不存在")
        
        api_logger.info(f"   用例标题: {case.title}")
        
        rule_ids = [r[0] for r in db.execute(
            select(CaseRuleRelation.c.rule_id).where(CaseRuleRelation.c.case_id == case_id)
        ).fetchall()]
        template_ids = [t[0] for t in db.execute(
            select(CaseTemplateRelation.c.template_id).where(CaseTemplateRelation.c.case_id == case_id)
        ).fetchall()]
        
        # 从 config 中提取全局变量
        case_config = case.config or {}
        global_variables = case_config.get('global_variables', {})
        
        return TestCaseResponse(
            case_id=case.case_id,
            title=case.title,
            module=case.module,
            status=case.status,
            config=case_config,
            description=case.description,
            create_by=case.create_by,
            created_at=case.created_at,
            rule_ids=rule_ids,
            template_ids=template_ids,
            global_variables=global_variables
        )


@router.post("", response_model=TestCaseResponse)
async def create_test_case(
    case_data: TestCaseCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """创建用例"""
    with LogContext(api_logger, "创建用例", title=case_data.title, user_id=user_id):
        # 检查名称唯一性
        existing = db.query(TestCase).filter(TestCase.title == case_data.title).first()
        if existing:
            api_logger.warning(f"   用例标题已存在: {case_data.title}")
            raise HTTPException(status_code=400, detail="用例标题已存在")
        
        # 将 global_variables 存入 config
        case_config = case_data.config or {}
        if case_data.global_variables:
            case_config['global_variables'] = case_data.global_variables
        
        api_logger.info(f"   模块: {case_data.module}")
        
        case = TestCase(
            title=case_data.title,
            module=case_data.module,
            status="idle",
            config=case_config,
            description=case_data.description,
            create_by=user_id
        )
        
        try:
            db.add(case)
            db.commit()
            db.refresh(case)
        except Exception as e:
            db.rollback()
            api_logger.error(f"   创建失败: {e}")
            raise HTTPException(status_code=500, detail="创建用例失败")
        
        # 关联规则
        if case_data.rule_ids:
            for rule_id in case_data.rule_ids:
                db.execute(CaseRuleRelation.insert().values(case_id=case.case_id, rule_id=rule_id))
        
        # 关联模板
        if case_data.template_ids:
            for template_id in case_data.template_ids:
                db.execute(CaseTemplateRelation.insert().values(case_id=case.case_id, template_id=template_id))
        
        try:
            db.commit()
        except Exception as e:
            db.rollback()
            api_logger.error(f"   关联失败: {e}")
            raise HTTPException(status_code=500, detail="关联规则/模板失败")
        
        api_logger.info(f"   创建成功: case_id={case.case_id}")
        
        # 从 config 中提取全局变量
        case_config = case.config or {}
        global_variables = case_config.get('global_variables', {})
        
        return TestCaseResponse(
            case_id=case.case_id,
            title=case.title,
            module=case.module,
            status=case.status,
            config=case_config,
            description=case.description,
            create_by=case.create_by,
            created_at=case.created_at,
            rule_ids=case_data.rule_ids or [],
            template_ids=case_data.template_ids or [],
            global_variables=global_variables
        )


@router.put("/{case_id}", response_model=TestCaseResponse)
async def update_test_case(
    case_id: int,
    case_data: TestCaseUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """更新用例"""
    case = db.query(TestCase).filter(
        TestCase.case_id == case_id,
        TestCase.create_by == user_id
    ).first()
    
    if not case:
        raise HTTPException(status_code=404, detail="用例不存在")
    
    # 检查名称唯一性（排除自己）
    if case_data.title is not None and case_data.title != case.title:
        existing = db.query(TestCase).filter(
            TestCase.title == case_data.title,
            TestCase.case_id != case_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="用例标题已存在")
    
    # 更新字段
    if case_data.title is not None:
        case.title = case_data.title
    if case_data.module is not None:
        case.module = case_data.module
    if case_data.status is not None:
        case.status = case_data.status
    if case_data.config is not None:
        case.config = case_data.config
    if case_data.description is not None:
        case.description = case_data.description
    
    # 更新全局变量到 config
    if case_data.global_variables is not None:
        current_config = case.config or {}
        current_config['global_variables'] = case_data.global_variables
        case.config = current_config
    
    # 更新关联规则
    if case_data.rule_ids is not None:
        db.execute(delete(CaseRuleRelation).where(CaseRuleRelation.c.case_id == case_id))
        for rule_id in case_data.rule_ids:
            db.execute(CaseRuleRelation.insert().values(case_id=case_id, rule_id=rule_id))
    
    # 更新关联模板
    if case_data.template_ids is not None:
        db.execute(delete(CaseTemplateRelation).where(CaseTemplateRelation.c.case_id == case_id))
        for template_id in case_data.template_ids:
            db.execute(CaseTemplateRelation.insert().values(case_id=case_id, template_id=template_id))
    
    db.commit()
    db.refresh(case)
    
    # 从 config 中提取全局变量
    case_config = case.config or {}
    global_variables = case_config.get('global_variables', {})
    
    return TestCaseResponse(
        case_id=case.case_id,
        title=case.title,
        module=case.module,
        status=case.status,
        config=case_config,
        description=case.description,
        create_by=case.create_by,
        created_at=case.created_at,
        rule_ids=case_data.rule_ids or [],
        template_ids=case_data.template_ids or [],
        global_variables=global_variables
    )


@router.delete("/{case_id}")
async def delete_test_case(
    case_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """删除用例"""
    case = db.query(TestCase).filter(
        TestCase.case_id == case_id,
        TestCase.create_by == user_id
    ).first()
    
    if not case:
        raise HTTPException(status_code=404, detail="用例不存在")
    
    # 删除关联
    db.execute(delete(CaseRuleRelation).where(CaseRuleRelation.c.case_id == case_id))
    db.execute(delete(CaseTemplateRelation).where(CaseTemplateRelation.c.case_id == case_id))
    
    # 删除用例
    db.delete(case)
    db.commit()
    
    return {"message": "删除成功"}


@router.post("/{case_id}/copy", response_model=CaseCopyResponse)
async def copy_test_case(
    case_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """复制用例"""
    case = db.query(TestCase).filter(
        TestCase.case_id == case_id,
        TestCase.create_by == user_id
    ).first()
    
    if not case:
        raise HTTPException(status_code=404, detail="用例不存在")
    
    # 创建副本（处理名称唯一性）
    base_title = case.title
    new_title = f"{base_title} (副本)"
    counter = 1
    while db.query(TestCase).filter(TestCase.title == new_title).first():
        counter += 1
        new_title = f"{base_title} (副本 {counter})"
    
    new_case = TestCase(
        title=new_title,
        module=case.module,
        status="idle",
        config=case.config,
        description=case.description,
        create_by=user_id
    )
    db.add(new_case)
    db.commit()
    db.refresh(new_case)
    
    # 复制关联规则
    rule_ids = [r[0] for r in db.execute(
        select(CaseRuleRelation.c.rule_id).where(CaseRuleRelation.c.case_id == case_id)
    ).fetchall()]
    for rule_id in rule_ids:
        db.execute(CaseRuleRelation.insert().values(case_id=new_case.case_id, rule_id=rule_id))
    
    # 复制关联模板
    template_ids = [t[0] for t in db.execute(
        select(CaseTemplateRelation.c.template_id).where(CaseTemplateRelation.c.case_id == case_id)
    ).fetchall()]
    for template_id in template_ids:
        db.execute(CaseTemplateRelation.insert().values(case_id=new_case.case_id, template_id=template_id))
    
    db.commit()
    
    return CaseCopyResponse(new_case_id=new_case.case_id, title=new_case.title)


@router.post("/{case_id}/test")
async def test_single_case(
    case_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """一键测试单个用例"""
    case = db.query(TestCase).filter(
        TestCase.case_id == case_id,
        TestCase.create_by == user_id
    ).first()
    
    if not case:
        raise HTTPException(status_code=404, detail="用例不存在")
    
    # 更新状态为运行中
    case.status = "running"
    db.commit()
    
    # TODO: 实现实际的WebSocket测试逻辑
    # 这里返回测试开始的状态
    return {
        "message": "测试开始",
        "case_id": case_id,
        "status": "running"
    }


@router.post("/batch-test")
async def batch_test_cases(
    request: BatchTestRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    """批量测试用例"""
    cases = db.query(TestCase).filter(
        TestCase.case_id.in_(request.case_ids),
        TestCase.create_by == user_id
    ).all()
    
    if not cases:
        raise HTTPException(status_code=404, detail="用例不存在")
    
    # 更新所有用例状态为运行中
    for case in cases:
        case.status = "running"
    
    db.commit()
    
    return {
        "message": "批量测试开始",
        "total": len(cases),
        "case_ids": [case.case_id for case in cases]
    }

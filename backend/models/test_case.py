"""
用例模型
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, JSON, ForeignKey, Table
from sqlalchemy.sql import func
from database import Base


# 用例-规则关联表
CaseRuleRelation = Table(
    'case_rule_relation',
    Base.metadata,
    Column('case_id', Integer, nullable=False, primary_key=True),
    Column('rule_id', Integer, nullable=False)
)

# 用例-模板关联表
CaseTemplateRelation = Table(
    'case_template_relation',
    Base.metadata,
    Column('case_id', Integer, nullable=False, primary_key=True),
    Column('template_id', Integer, nullable=False)
)


class TestCase(Base):
    """用例表"""
    __tablename__ = "test_cases"
    
    case_id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(100), nullable=False, unique=True)
    module = Column(String(50), nullable=False)
    status = Column(String(20), nullable=False, default='idle')
    config = Column(JSON, nullable=False)
    description = Column(Text, nullable=True)
    create_by = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    # 心跳配置已移至 config JSON 字段中
    
    def __repr__(self):
        return f"<TestCase(case_id={self.case_id}, title='{self.title}')>"

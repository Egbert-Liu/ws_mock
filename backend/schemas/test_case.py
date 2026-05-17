"""
用例模式
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List, Dict, Any


class HeartbeatConfig(BaseModel):
    """心跳配置"""
    enabled: bool = False
    interval: int = 30000
    template_id: Optional[int] = None


class TestCaseCreate(BaseModel):
    """用例创建"""
    title: str = Field(..., min_length=1, max_length=100)
    module: str = Field(..., min_length=1, max_length=50)
    status: Optional[str] = Field(default='draft')
    config: Dict[str, Any] = Field(default_factory=dict)
    description: Optional[str] = None
    rule_ids: Optional[List[int]] = []
    template_ids: Optional[List[int]] = []
    global_variables: Optional[Dict[str, Any]] = Field(default_factory=dict)  # 全局变量（会存入 config.global_variables）


class TestCaseUpdate(BaseModel):
    """用例更新"""
    title: Optional[str] = Field(None, max_length=100)
    module: Optional[str] = Field(None, max_length=50)
    status: Optional[str] = None
    config: Optional[Dict[str, Any]] = None
    description: Optional[str] = None
    rule_ids: Optional[List[int]] = None
    template_ids: Optional[List[int]] = []
    global_variables: Optional[Dict[str, Any]] = None  # 全局变量（会存入 config.global_variables）


class TestCaseResponse(BaseModel):
    """用例响应"""
    case_id: int
    title: str
    module: str
    status: str
    config: Dict[str, Any]
    description: Optional[str] = None
    create_by: int
    created_at: Optional[datetime] = None
    rule_ids: Optional[List[int]] = []
    template_ids: Optional[List[int]] = []
    global_variables: Optional[Dict[str, Any]] = Field(default_factory=dict)  # 全局变量配置
    
    def get_heartbeat_config(self) -> HeartbeatConfig:
        """从 config 中获取心跳配置"""
        heartbeat = self.config.get("heartbeat", {})
        return HeartbeatConfig(
            enabled=heartbeat.get("enabled", False),
            interval=heartbeat.get("interval", 30000),
            template_id=heartbeat.get("template_id")
        )
    
    class Config:
        from_attributes = True


class TestCaseListResponse(BaseModel):
    """用例列表响应"""
    items: List[TestCaseResponse]
    total: int
    page: int
    page_size: int


class CaseCopyResponse(BaseModel):
    """用例复制响应"""
    new_case_id: int
    title: str


class CaseTestRequest(BaseModel):
    """用例测试请求"""
    connection_config: Optional[Dict[str, Any]] = None
    message: Optional[str] = None


class BatchTestRequest(BaseModel):
    """批量测试请求"""
    case_ids: List[int]
    connection_config: Optional[Dict[str, Any]] = None

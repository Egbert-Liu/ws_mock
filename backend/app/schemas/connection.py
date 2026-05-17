from pydantic import BaseModel
from typing import Optional, Dict, Any


class ConnectionCreate(BaseModel):
    name: str
    ws_url: str
    headers: Optional[Dict[str, str]] = None
    auth_type: str = "none"
    auth_config: Optional[Dict[str, Any]] = None
    timeout: int = 30
    reconnect: bool = True
    reconnect_interval: int = 5
    max_reconnect: int = 10


class ConnectionUpdate(BaseModel):
    name: Optional[str] = None
    ws_url: Optional[str] = None
    headers: Optional[Dict[str, str]] = None
    auth_type: Optional[str] = None
    auth_config: Optional[Dict[str, Any]] = None
    timeout: Optional[int] = None
    reconnect: Optional[bool] = None
    reconnect_interval: Optional[int] = None
    max_reconnect: Optional[int] = None


class ConnectionResponse(BaseModel):
    id: int
    name: str
    ws_url: str
    headers: Optional[Dict[str, str]]
    auth_type: str
    auth_config: Optional[Dict[str, Any]]
    timeout: int
    reconnect: bool
    reconnect_interval: int
    max_reconnect: int

    class Config:
        from_attributes = True

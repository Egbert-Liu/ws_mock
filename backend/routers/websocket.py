"""
WebSocket路由
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from sqlalchemy.orm import Session
from typing import Dict, Set, Optional
import asyncio
import json
import httpx
from datetime import datetime

from database import get_db, SessionLocal
from models.connection import Connection
from models.connection_log import ConnectionLog
from models.test_case import TestCase
from services.rule_matcher import RuleMatcher
from services.variable_parser import VariableParser
from utils.logger import ws_logger, LogContext, log_ws_message, log_request, log_response

router = APIRouter()


class ConnectionManager:
    """WebSocket连接管理器"""
    
    def __init__(self):
        # 活跃连接: {user_id: {connection_id: WebSocket}}
        self.active_connections: Dict[int, Dict[int, WebSocket]] = {}
        # 用户会话: {websocket: user_id}
        self.user_sessions: Dict[WebSocket, int] = {}
        # 连接配置: {websocket: config}
        self.connection_configs: Dict[WebSocket, dict] = {}
    
    async def connect(self, websocket: WebSocket, user_id: int, connection_id: Optional[int] = None):
        """建立连接"""
        ws_logger.info("=" * 50)
        ws_logger.info("📡 WebSocket 连接建立中...")
        
        await websocket.accept()
        
        if user_id not in self.active_connections:
            self.active_connections[user_id] = {}
        
        conn_id = connection_id or id(websocket)
        self.active_connections[user_id][conn_id] = websocket
        self.user_sessions[websocket] = user_id
        
        ws_logger.info(f"✓ 连接已建立")
        ws_logger.info(f"   连接ID: {conn_id}")
        ws_logger.info(f"   用户ID: {user_id}")
        ws_logger.info(f"   当前用户连接数: {len(self.active_connections[user_id])}")
        
        return conn_id
    
    def disconnect(self, websocket: WebSocket):
        """断开连接"""
        user_id = self.user_sessions.pop(websocket, None)
        if user_id and user_id in self.active_connections:
            to_remove = None
            for conn_id, ws in self.active_connections[user_id].items():
                if ws == websocket:
                    to_remove = conn_id
                    break
            if to_remove:
                del self.active_connections[user_id][to_remove]
                ws_logger.info(f"✓ 连接已断开")
                ws_logger.info(f"   连接ID: {to_remove}")
                ws_logger.info(f"   用户ID: {user_id}")
                if user_id in self.active_connections:
                    ws_logger.info(f"   剩余连接数: {len(self.active_connections[user_id])}")
        
        self.connection_configs.pop(websocket, None)
    
    def set_config(self, websocket: WebSocket, config: dict):
        """设置连接配置"""
        self.connection_configs[websocket] = config
        ws_logger.debug(f"连接配置已更新: {list(config.keys())}")
    
    async def send_to_user(self, user_id: int, message: dict):
        """向用户发送消息"""
        if user_id in self.active_connections:
            for websocket in self.active_connections[user_id].values():
                try:
                    await websocket.send_json(message)
                except Exception:
                    pass


manager = ConnectionManager()


@router.websocket("/ws/connect")
async def websocket_endpoint(
    websocket: WebSocket,
    token: Optional[str] = Query(None),
    connection_id: Optional[int] = Query(None)
):
    """
    WebSocket连接端点
    
    支持双向通信：
    - 接收客户端消息并转发到目标服务
    - 接收目标服务响应并转发回客户端
    - 自动匹配响应规则，触发对应策略/模板
    """
    ws_logger.info("-" * 50)
    ws_logger.info("🔌 新的 WebSocket 连接请求")
    ws_logger.info(f"   token: {token[:20] + '...' if token and len(token) > 20 else token}")
    ws_logger.info(f"   connection_id: {connection_id}")
    
    # 简单验证（实际应解析token获取user_id）
    user_id = 1  # TODO: 从token解析
    ws_logger.info(f"   user_id: {user_id} (从token解析)")
    
    # 获取连接配置
    db = SessionLocal()
    conn_id = None
    target_ws = None
    try:
        with LogContext(ws_logger, "加载连接配置"):
            config = {}
            if connection_id:
                conn = db.query(Connection).filter(
                    Connection.connection_id == connection_id,
                    Connection.user_id == user_id
                ).first()
                if conn:
                    config = conn.config
                    ws_logger.info(f"   找到连接配置: {conn.name}")
                else:
                    ws_logger.warning(f"   未找到连接配置，connection_id={connection_id}")
            else:
                ws_logger.info("   无connection_id，使用默认配置")
        
        manager.set_config(websocket, config)
        
        # 建立连接
        conn_id = await manager.connect(websocket, user_id, connection_id)
        
        # 保存连接日志
        with LogContext(db_logger, "保存连接日志"):
            log = ConnectionLog(
                connection_id=conn_id,
                message_type="system",
                content="WebSocket连接已建立",
                user_id=user_id
            )
            db.add(log)
            db.commit()
        
        # 发送连接成功消息
        ws_logger.info("📤 发送连接成功消息给客户端")
        await websocket.send_json({
            "type": "connected",
            "connection_id": conn_id,
            "timestamp": datetime.now().isoformat()
        })
        
        # 获取目标WebSocket URL
        target_url = config.get("url", "")
        ws_logger.info(f"📡 目标服务地址: {target_url or '未配置'}")
        
        # 异步连接到目标服务
        if target_url:
            try:
                with LogContext(ws_logger, "连接目标服务"):
                    import websockets
                    target_ws = await websockets.connect(target_url)
                    ws_logger.info(f"✓ 目标服务连接成功")
            except Exception as e:
                ws_logger.error(f"✗ 连接目标服务失败: {e}")
                await websocket.send_json({
                    "type": "error",
                    "message": f"连接目标服务失败: {str(e)}"
                })
        
        # 消息循环
        ws_logger.info("-" * 50)
        ws_logger.info("📨 开始消息循环，等待接收消息...")
        message_count = 0
        
        while True:
            try:
                # 接收客户端消息
                ws_logger.info("⏳ 等待接收消息...")
                data = await websocket.receive_text()
                message_count += 1
                
                ws_logger.info("-" * 50)
                ws_logger.info(f"📥 收到消息 #{message_count}")
                log_ws_message(ws_logger, "receive", conn_id, data)
                
                message = json.loads(data)
                
                # 保存发送日志
                with LogContext(db_logger, "保存接收日志"):
                    log = ConnectionLog(
                        connection_id=conn_id,
                        message_type="receive",
                        content=data,
                        user_id=user_id
                    )
                    db.add(log)
                    db.commit()
                
                # 转发到目标服务
                if target_ws:
                    ws_logger.info("")
                    ws_logger.info(f"📤 转发消息到目标服务")
                    await target_ws.send(data)
                    log_ws_message(ws_logger, "send", conn_id, data)
                else:
                    ws_logger.info("")
                    ws_logger.info(f"⚠ 未连接到目标服务，跳过转发")
                
                # 解析消息中的变量
                try:
                    msg_json = json.loads(data)
                    with LogContext(ws_logger, "解析消息变量"):
                        VariableParser.update_global_variables(msg_json)
                        variables = VariableParser.get_global_variables()
                        ws_logger.debug(f"   当前全局变量: {list(variables.keys())}")
                except json.JSONDecodeError as e:
                    ws_logger.warning(f"   消息非JSON格式，跳过变量解析: {e}")
                
                # 触发响应规则匹配
                with LogContext(ws_logger, "匹配响应规则"):
                    ws_logger.info("🔍 开始匹配响应规则...")
                    rule_matcher = RuleMatcher(db, user_id)
                    match_result = rule_matcher.match_rule(message)
                    
                    if match_result:
                        ws_logger.info("")
                        ws_logger.info(f"🎯 规则匹配成功！")
                        ws_logger.info(f"{'─'*60}")
                        ws_logger.info(f"   规则ID: {match_result.get('rule_id', 'N/A')}")
                        ws_logger.info(f"   规则名称: {match_result.get('rule_name', match_result.get('name', 'N/A'))}")
                        ws_logger.info(f"   优先级: {match_result.get('priority', 'N/A')}")
                        if 'description' in match_result:
                            ws_logger.info(f"   描述: {match_result.get('description', '')[:100]}")
                        ws_logger.info(f"{'─'*60}")
                        
                        # 有匹配的规则，发送规则响应
                        ws_logger.info("")
                        ws_logger.info(f"📤 发送规则响应给客户端")
                        await websocket.send_json({
                            "type": "rule_response",
                            "rule_result": match_result,
                            "timestamp": datetime.now().isoformat()
                        })
                        
                        # 如果规则有响应内容，也转发到目标服务
                        if "content" in match_result:
                            response_content = match_result["content"]
                            if isinstance(response_content, dict):
                                response_content = json.dumps(response_content)
                            ws_logger.info("")
                            ws_logger.info(f"📤 转发规则响应到目标服务")
                            if target_ws:
                                await target_ws.send(response_content)
                                log_ws_message(ws_logger, "send", conn_id, response_content)
                            else:
                                ws_logger.info("   ⚠ 未连接到目标服务，仅发送响应给客户端")
                    else:
                        ws_logger.info("")
                        ws_logger.info(f"○ 未匹配到任何规则，继续正常流程...")
                
            except WebSocketDisconnect:
                ws_logger.info("🔌 客户端断开连接")
                break
            except json.JSONDecodeError as e:
                ws_logger.error(f"✗ 消息JSON解析失败: {e}")
                ws_logger.debug(f"   原始数据: {data[:100]}...")
            except Exception as e:
                # 保存错误日志
                ws_logger.error(f"✗ 处理消息时发生异常: {e}")
                log = ConnectionLog(
                    connection_id=conn_id,
                    message_type="error",
                    content=str(e),
                    user_id=user_id
                )
                db.add(log)
                db.commit()
                
                await websocket.send_json({
                    "type": "error",
                    "message": str(e)
                })
                
    except Exception as e:
        ws_logger.error(f"✗ WebSocket处理异常: {e}")
        ws_logger.exception(e)
    finally:
        ws_logger.info("=" * 50)
        ws_logger.info("🧹 清理连接资源...")
        
        manager.disconnect(websocket)
        
        if target_ws:
            ws_logger.info("🔌 关闭目标服务连接")
            await target_ws.close()
        
        # 保存断开日志
        db = SessionLocal()
        try:
            with LogContext(db_logger, "保存断开日志"):
                log = ConnectionLog(
                    connection_id=conn_id,
                    message_type="system",
                    content="WebSocket连接已断开",
                    user_id=user_id
                )
                db.add(log)
                db.commit()
        except Exception as e:
            ws_logger.error(f"✗ 保存断开日志失败: {e}")
        finally:
            db.close()
        
        ws_logger.info(f"✓ 资源清理完成")
        ws_logger.info("=" * 50)

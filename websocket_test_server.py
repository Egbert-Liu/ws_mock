"""
WebSocket 测试服务器
用于测试 WebSocket 测试平台

功能：
1. 支持动态 tag（连接路径如 /ws/{tag}）
2. 每个 tag 可配置 JSON 响应数组，收到消息时轮流返回
3. 支持心跳配置
"""

import asyncio
import json
from typing import Dict, List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse
import uvicorn

app = FastAPI(title="WebSocket 测试服务器")

# 全局配置：tag -> 响应数组
# 可以动态修改这个配置
responses_config: Dict[str, List[dict]] = {}
response_index: Dict[str, int] = {}  # 每个 tag 的当前响应索引


class ConnectionManager:
    """连接管理器"""
    
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, tag: str):
        await websocket.accept()
        if tag not in self.active_connections:
            self.active_connections[tag] = []
        self.active_connections[tag].append(websocket)
        response_index[tag] = 0
        print(f"[{tag}] 客户端连接，当前连接数: {len(self.active_connections[tag])}")
    
    def disconnect(self, websocket: WebSocket, tag: str):
        if tag in self.active_connections:
            if websocket in self.active_connections[tag]:
                self.active_connections[tag].remove(websocket)
            print(f"[{tag}] 客户端断开，当前连接数: {len(self.active_connections[tag])}")
    
    async def send_message(self, message: str, tag: str):
        """向所有连接发送消息"""
        if tag in self.active_connections:
            for connection in self.active_connections[tag]:
                try:
                    await connection.send_text(message)
                except Exception as e:
                    print(f"发送消息失败: {e}")
    
    async def broadcast(self, message: str, exclude_tag: str = None):
        """广播消息到所有连接"""
        for tag, connections in self.active_connections.items():
            if tag == exclude_tag:
                continue
            for connection in connections:
                try:
                    await connection.send_text(message)
                except Exception as e:
                    print(f"广播消息失败: {e}")


manager = ConnectionManager()


@app.get("/")
async def root():
    """主页"""
    return {
        "name": "WebSocket 测试服务器",
        "version": "1.0.0",
        "usage": {
            "connect": "连接 ws://localhost:8000/ws/{tag}",
            "config": "POST /config 设置响应配置",
            "status": "GET /status 查看状态"
        }
    }


@app.get("/status")
async def get_status():
    """查看当前状态"""
    return {
        "tags": list(responses_config.keys()),
        "config": responses_config,
        "connections": {
            tag: len(connections) 
            for tag, connections in manager.active_connections.items()
        }
    }


@app.post("/config")
async def set_config(request: dict):
    """设置 tag 的响应配置"""
    tag = request.get("tag")
    responses = request.get("responses", [])
    
    if not tag:
        return {"error": "tag 不能为空"}
    
    responses_config[tag] = responses
    print(f"[配置更新] tag={tag}, 响应数={len(responses)}")
    print(f"[配置详情] {json.dumps(responses, ensure_ascii=False, indent=2)}")
    
    return {
        "success": True,
        "tag": tag,
        "response_count": len(responses),
        "responses": responses
    }


@app.delete("/config/{tag}")
async def delete_config(tag: str):
    """删除 tag 配置"""
    if tag in responses_config:
        del responses_config[tag]
        return {"success": True, "message": f"已删除 tag={tag} 的配置"}
    return {"error": f"tag={tag} 不存在"}


@app.get("/config/{tag}")
async def get_config(tag: str):
    """获取 tag 的响应配置"""
    if tag in responses_config:
        return {"tag": tag, "responses": responses_config[tag]}
    return {"error": f"tag={tag} 不存在"}


@app.websocket("/ws/{tag}")
async def websocket_endpoint(websocket: WebSocket, tag: str):
    """WebSocket 连接端点"""
    await manager.connect(websocket, tag)
    
    try:
        # 如果有预配置，发送欢迎消息
        if tag in responses_config and len(responses_config[tag]) > 0:
            await websocket.send_json({
                "type": "system",
                "message": f"已连接到 tag={tag}",
                "config": f"当前有 {len(responses_config[tag])} 个响应配置"
            })
        
        while True:
            # 接收客户端消息
            data = await websocket.receive_text()
            print(f"[{tag}] 收到消息: {data}")
            
            # 获取该 tag 的响应配置
            if tag in responses_config and len(responses_config[tag]) > 0:
                # 轮流出响应
                responses = responses_config[tag]
                index = response_index.get(tag, 0)
                response = responses[index]
                response_index[tag] = (index + 1) % len(responses)
                
                # 发送响应
                if isinstance(response, dict):
                    await websocket.send_json(response)
                else:
                    await websocket.send_text(str(response))
                
                print(f"[{tag}] 发送响应 [{index+1}/{len(responses)}]: {response}")
            else:
                # 没有配置，原样返回
                await websocket.send_json({
                    "type": "echo",
                    "received": data,
                    "message": "该 tag 暂无响应配置，请先调用 POST /config 设置"
                })
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, tag)
    except Exception as e:
        print(f"[{tag}] 连接异常: {e}")
        manager.disconnect(websocket, tag)


@app.get("/demo")
async def demo_page():
    """演示页面"""
    html = """
    <!DOCTYPE html>
    <html>
    <head>
        <title>WebSocket 测试客户端</title>
        <style>
            body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
            .config { background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .log { background: #1e1e1e; color: #0f0; padding: 15px; border-radius: 8px; height: 300px; overflow-y: auto; font-family: monospace; }
            input, button, textarea { margin: 5px; padding: 8px; border-radius: 4px; }
            input, textarea { border: 1px solid #ccc; }
            button { background: #4CAF50; color: white; border: none; cursor: pointer; }
            button:hover { background: #45a049; }
            .tag-section { border: 1px solid #ddd; padding: 15px; margin: 10px 0; border-radius: 8px; }
        </style>
    </head>
    <body>
        <h1>WebSocket 测试客户端</h1>
        
        <div class="config">
            <h3>配置响应 (POST /config)</h3>
            <input type="text" id="tag" placeholder="输入 tag" value="test">
            <br>
            <textarea id="responses" rows="6" style="width: 100%" placeholder='输入 JSON 数组，如：
[
  {"type": "response", "content": "响应1"},
  {"type": "response", "content": "响应2"}
]'>[
  {"type": "response", "content": "这是第1个响应"},
  {"type": "response", "content": "这是第2个响应"},
  {"type": "response", "content": "这是第3个响应"}
]</textarea>
            <br>
            <button onclick="setConfig()">设置配置</button>
            <button onclick="clearLog()">清空日志</button>
        </div>
        
        <div class="tag-section">
            <h3>连接设置</h3>
            <input type="text" id="connectTag" placeholder="连接 tag" value="test">
            <button onclick="connect()">连接</button>
            <button onclick="disconnect()">断开</button>
            <span id="status" style="color: gray;">未连接</span>
        </div>
        
        <div class="tag-section">
            <h3>发送消息</h3>
            <input type="text" id="message" placeholder="输入消息" style="width: 70%;">
            <button onclick="sendMessage()">发送</button>
        </div>
        
        <h3>日志</h3>
        <div class="log" id="log"></div>
        
        <script>
            let ws = null;
            
            function log(msg, color = 'lime') {
                const logDiv = document.getElementById('log');
                const time = new Date().toLocaleTimeString();
                logDiv.innerHTML += '<div style=\"color:' + color + '\">[' + time + '] ' + msg + '</div>';
                logDiv.scrollTop = logDiv.scrollHeight;
            }
            
            function clearLog() {
                document.getElementById('log').innerHTML = '';
            }
            
            async function setConfig() {
                const tag = document.getElementById('tag').value;
                const responsesText = document.getElementById('responses').value;
                
                try {
                    const responses = JSON.parse(responsesText);
                    const res = await fetch('/config', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({tag, responses})
                    });
                    const data = await res.json();
                    log('配置成功: ' + JSON.stringify(data), 'yellow');
                } catch (e) {
                    log('配置失败: ' + e.message, 'red');
                }
            }
            
            function connect() {
                if (ws) {
                    ws.close();
                }
                
                const tag = document.getElementById('connectTag').value;
                const wsUrl = 'ws://' + window.location.host + '/ws/' + tag;
                
                log('正在连接: ' + wsUrl, 'cyan');
                ws = new WebSocket(wsUrl);
                
                ws.onopen = () => {
                    log('连接成功', 'green');
                    document.getElementById('status').textContent = '已连接';
                    document.getElementById('status').style.color = 'green';
                };
                
                ws.onmessage = (event) => {
                    log('收到: ' + event.data, 'white');
                };
                
                ws.onerror = (error) => {
                    log('错误: ' + JSON.stringify(error), 'red');
                };
                
                ws.onclose = () => {
                    log('连接关闭', 'orange');
                    document.getElementById('status').textContent = '未连接';
                    document.getElementById('status').style.color = 'gray';
                };
            }
            
            function disconnect() {
                if (ws) {
                    ws.close();
                    ws = null;
                }
            }
            
            function sendMessage() {
                if (ws && ws.readyState === WebSocket.OPEN) {
                    const msg = document.getElementById('message').value;
                    ws.send(msg);
                    log('发送: ' + msg, 'yellow');
                } else {
                    log('未连接，请先连接', 'red');
                }
            }
        </script>
    </body>
    </html>
    """
    return HTMLResponse(content=html)


if __name__ == "__main__":
    print("=" * 50)
    print("WebSocket 测试服务器")
    print("=" * 50)
    print("访问 http://localhost:8005/demo 查看测试页面")
    print("=" * 50)
    uvicorn.run(app, host="0.0.0.0", port=8002)

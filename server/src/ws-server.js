const WebSocket = require('ws');
const express = require('express');

const app = express();
const server = require('http').createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = 8080;

let connectionId = 0;

wss.on('connection', (ws) => {
  const id = ++connectionId;
  console.log(`[WS] 新连接: #${id}`);

  ws.on('message', (message) => {
    const msgStr = message.toString();
    console.log(`[WS #${id}] 收到消息: ${msgStr.substring(0, 100)}${msgStr.length > 100 ? '...' : ''}`);

    try {
      const data = JSON.parse(msgStr);
      
      if (data.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
      } else if (data.type === 'hello') {
        ws.send(JSON.stringify({
          type: 'welcome',
          message: `欢迎连接！您的ID: ${id}`,
          userId: data.userId || 'unknown',
          serverTime: Date.now()
        }));
      } else if (data.type === 'auth') {
        ws.send(JSON.stringify({
          type: 'auth_ok',
          token: data.token,
          expiresIn: 3600
        }));
      } else {
        ws.send(JSON.stringify({
          type: 'response',
          originalType: data.type,
          message: '收到消息',
          data: data
        }));
      }
    } catch (err) {
      ws.send(JSON.stringify({
        type: 'error',
        message: '解析消息失败',
        raw: msgStr
      }));
    }
  });

  ws.on('close', () => {
    console.log(`[WS #${id}] 连接关闭`);
  });

  ws.on('error', (err) => {
    console.error(`[WS #${id}] 错误: ${err.message}`);
  });

  setTimeout(() => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'server_notify',
        message: '这是一条服务端主动推送的消息',
        timestamp: Date.now()
      }));
    }
  }, 3000);
});

server.listen(PORT, () => {
  console.log(`WebSocket测试服务器已启动: ws://localhost:${PORT}`);
});

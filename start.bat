@echo off
echo 正在启动智能助手 WebSocket 长链路模拟工具...
echo.

echo [1/3] 启动 Python 后端 API 服务...
start "Python Backend API" cmd /k "cd /d %~dp0server && python main.py"

timeout /t 3 /nobreak >nul

echo [2/3] 启动 WebSocket 测试服务器...
start "WebSocket Test Server" cmd /k "cd /d %~dp0server && npm run ws-server"

timeout /t 2 /nobreak >nul

echo [3/3] 启动前端开发服务器...
start "Frontend Dev Server" cmd /k "cd /d %~dp0client && npm run dev"

echo.
echo 所有服务启动中，请等待...
echo.
echo 前端地址:      http://localhost:5173
echo 后端API地址:   http://localhost:3001
echo WebSocket地址: ws://localhost:8080
echo.
pause

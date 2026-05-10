import { useEffect, useRef, useState } from 'react';
import { useLogStore } from '@/stores/logStore';
import { useConnectionStore } from '@/stores/connectionStore';
import { formatTimestamp } from '@/utils/formatters';
import { JsonViewer } from './JsonViewer';

export function MessageLog() {
  const {
    logs,
    isPaused,
    autoScroll,
    setPaused,
    setAutoScroll,
    clearLogs,
    exportLogs,
    handleIncomingMessage,
    addLog,
  } = useLogStore();
  const { isConnected, ws, sendMessage, responseRules } = useConnectionStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!ws) return;

    const handleMessage = (event: MessageEvent) => {
      if (isPaused) return;

      let parsedMessage;
      try {
        parsedMessage = JSON.parse(event.data);
      } catch {
        parsedMessage = { raw: event.data };
      }

      addLog({
        direction: 'receive',
        type: 'message',
        content: parsedMessage,
        raw: event.data,
      });

      const eventType = parsedMessage.event || parsedMessage.type;
      for (const rule of responseRules) {
        if (rule.enabled && rule.eventType === eventType) {
          const response = rule.responseTemplate;
          const responseStr = JSON.stringify(response);
          
          addLog({
            direction: 'send',
            type: 'message',
            content: response,
            raw: responseStr,
          });

          sendMessage(response);
          break;
        }
      }
    };

    ws.addEventListener('message', handleMessage);

    return () => {
      ws.removeEventListener('message', handleMessage);
    };
  }, [ws, isPaused, responseRules, sendMessage, addLog]);

  useEffect(() => {
    if (autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const toggleExpanded = (id: string) => {
    const newExpanded = new Set(expandedLogs);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedLogs(newExpanded);
  };

  const handleExport = () => {
    const data = exportLogs();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ws-logs-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'message':
        return 'bg-primary-light/20 text-primary-light';
      case 'heartbeat':
        return 'bg-accent/20 text-accent';
      case 'error':
        return 'bg-error/20 text-error';
      case 'system':
        return 'bg-slate-500/20 text-slate-400';
      default:
        return 'bg-slate-500/20 text-slate-400';
    }
  };

  const sendCount = logs.filter((l) => l.direction === 'send').length;
  const receiveCount = logs.filter((l) => l.direction === 'receive').length;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-slate-100">消息日志</h2>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-success" />
              发送: {sendCount}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-primary-light" />
              接收: {receiveCount}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`px-3 py-1.5 rounded text-xs transition-colors ${
              autoScroll
                ? 'bg-success/20 text-success border border-success/50'
                : 'bg-slate-700 text-slate-400 hover:text-slate-300'
            }`}
          >
            自动滚动
          </button>
          <button
            onClick={() => setPaused(!isPaused)}
            className={`px-3 py-1.5 rounded text-xs transition-colors ${
              isPaused
                ? 'bg-warning/20 text-warning border border-warning/50'
                : 'bg-slate-700 text-slate-400 hover:text-slate-300'
            }`}
          >
            {isPaused ? '继续' : '暂停'}
          </button>
          <button
            onClick={clearLogs}
            className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-400 hover:text-slate-300 rounded text-xs transition-colors"
          >
            清空
          </button>
          <button
            onClick={handleExport}
            disabled={logs.length === 0}
            className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-slate-400 hover:text-slate-300 rounded text-xs transition-colors flex items-center gap-1"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            导出
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-dark-card rounded-lg p-4 space-y-3">
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <svg className="w-12 h-12 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p>暂无消息</p>
            <p className="text-xs mt-1">
              {isConnected ? '等待接收消息...' : '请先建立WebSocket连接'}
            </p>
          </div>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className={`message-enter rounded-lg border overflow-hidden transition-colors ${
                log.direction === 'send'
                  ? 'bg-blue-900/20 border-blue-800/50 ml-8'
                  : 'bg-slate-800/50 border-slate-700 mr-8'
              }`}
            >
              <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700/50">
                <div className="flex items-center gap-3">
                  <span className="text-lg">
                    {log.direction === 'send' ? '📤' : '📥'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${getTypeColor(log.type)}`}
                  >
                    {log.direction === 'send' ? '发送' : '接收'}
                  </span>
                  <span className="text-xs text-slate-500">{formatTimestamp(log.timestamp)}</span>
                </div>
                <button
                  onClick={() => toggleExpanded(log.id)}
                  className="text-slate-400 hover:text-slate-300 transition-colors"
                >
                  <svg
                    className={`w-4 h-4 transition-transform ${
                      expandedLogs.has(log.id) ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>

              <div className="p-4">
                {expandedLogs.has(log.id) ? (
                  <JsonViewer data={log.content} raw={log.raw} />
                ) : (
                  <div className="text-sm text-slate-300 font-mono truncate">
                    {log.raw.length > 100 ? log.raw.substring(0, 100) + '...' : log.raw}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {isPaused && logs.length > 0 && (
        <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 px-4 py-2 bg-warning/20 border border-warning/50 rounded-lg text-warning text-sm">
          日志已暂停，点击"继续"刷新
        </div>
      )}
    </div>
  );
}

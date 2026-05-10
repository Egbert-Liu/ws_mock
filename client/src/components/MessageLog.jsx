import React, { useState, useRef, useEffect } from 'react'
import { useWs } from '../contexts/WsContext'
import { formatJson, formatTimestamp } from '../utils'

function MessageItem({ msg }) {
  const [expanded, setExpanded] = useState(false)

  const colors = {
    sent: 'border-l-blue-500 bg-blue-50',
    received: 'border-l-green-500 bg-green-50',
    heartbeat: 'border-l-gray-400 bg-gray-50',
    system: 'border-l-indigo-400 bg-indigo-50',
    error: 'border-l-red-500 bg-red-50',
  }

  const labels = {
    sent: { text: '发送', color: 'bg-blue-500' },
    received: { text: '接收', color: 'bg-green-500' },
    heartbeat: { text: '心跳', color: 'bg-gray-400' },
    system: { text: '系统', color: 'bg-indigo-400' },
    error: { text: '错误', color: 'bg-red-500' },
  }

  const label = labels[msg.type] || labels.system
  const isJson = msg.type === 'sent' || msg.type === 'received'

  return (
    <div className={`border-l-3 ${colors[msg.type] || colors.system} rounded-r-lg p-3 mx-2 mb-2`}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          {msg.round > 0 && (
            <span className="text-xs text-white px-1.5 py-0.5 rounded bg-purple-500">
              第{msg.round}轮
            </span>
          )}
          <span className={`text-xs text-white px-2 py-0.5 rounded-full ${label.color}`}>{label.text}</span>
          {msg.auto && (
            <span className="text-xs text-white px-1.5 py-0.5 rounded bg-orange-500">
              自动回复
            </span>
          )}
          {msg.rule && (
            <span className="text-xs text-gray-500">({msg.rule})</span>
          )}
          <span className="text-xs text-gray-500">{formatTimestamp(msg.timestamp)}</span>
        </div>
        {isJson && (
          <button onClick={() => setExpanded(!expanded)} className="text-xs text-gray-400 hover:text-indigo-500">
            {expanded ? '收起' : '展开'}
          </button>
        )}
      </div>
      <div className={`text-xs text-gray-700 overflow-hidden ${expanded ? '' : 'max-h-8 overflow-ellipsis'}`}>
        {expanded && isJson ? (
          <pre className="json-viewer whitespace-pre-wrap break-all">{formatJson(msg.content)}</pre>
        ) : (
          <div className="truncate">{msg.content}</div>
        )}
      </div>
    </div>
  )
}

export default function MessageLog() {
  const { messages, clearMessages, paused, togglePause, currentRound, autoVariables, autoReplyEnabled, stopAutoReply, resumeAutoReply } = useWs()
  const bottomRef = useRef(null)

  useEffect(() => {
    if (!paused) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, paused])

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-200 shrink-0">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-gray-700">交互日志</h3>
          {currentRound > 0 && (
            <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded">
              当前轮次: {currentRound}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={togglePause}
            className={`text-xs px-3 py-1 rounded-md transition-colors ${paused ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            {paused ? '已暂停' : '暂停'}
          </button>
          <button
            onClick={autoReplyEnabled ? stopAutoReply : resumeAutoReply}
            className={`text-xs px-3 py-1 rounded-md transition-colors ${!autoReplyEnabled ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700 hover:bg-red-200'}`}
          >
            {autoReplyEnabled ? '终止自动回复' : '恢复自动回复'}
          </button>
          <button
            onClick={clearMessages}
            className="text-xs px-3 py-1 rounded-md bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
          >
            清空
          </button>
          <span className="text-xs text-gray-400">{messages.length} 条消息</span>
        </div>
      </div>

      {(Object.keys(autoVariables).length > 0) && (
        <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-gray-500">已解析变量:</span>
            {Object.entries(autoVariables).map(([key, value]) => (
              <span key={key} className="text-xs bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded">
                {key}={value}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto message-log py-2">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            暂无消息，请先建立连接并发送消息
          </div>
        ) : (
          messages.map((msg) => <MessageItem key={msg.id} msg={msg} />)
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}

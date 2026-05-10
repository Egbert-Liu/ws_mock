import React from 'react'

export default function ConnectionPanel({ config, status, onConfigChange, onConnect, onDisconnect }) {
  const update = (key, value) => {
    onConfigChange({ ...config, [key]: value })
  }

  return (
    <div className="bg-gray-50 rounded-xl p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
        <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
        连接配置
      </h3>

      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">WebSocket 地址</label>
          <input
            type="text"
            value={config.url || ''}
            onChange={(e) => update('url', e.target.value)}
            placeholder="ws://localhost:8080/ws"
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            disabled={status === 'connected' || status === 'connecting'}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">超时时间(秒)</label>
            <input
              type="number"
              value={config.timeout || 30}
              onChange={(e) => update('timeout', Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              disabled={status === 'connected'}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">心跳间隔(秒)</label>
            <input
              type="number"
              value={config.heartbeatInterval || 0}
              onChange={(e) => update('heartbeatInterval', Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              min="0"
              disabled={status === 'connected'}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">心跳消息</label>
          <input
            type="text"
            value={config.heartbeatMessage || ''}
            onChange={(e) => update('heartbeatMessage', e.target.value)}
            placeholder='{"type":"ping"}'
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            disabled={status === 'connected'}
          />
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">认证信息（可选，连接时自动发送）</label>
          <input
            type="text"
            value={config.authMessage || ''}
            onChange={(e) => update('authMessage', e.target.value)}
            placeholder='{"type":"auth","token":"xxx"}'
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
          />
        </div>

        <div className="flex gap-2 pt-1">
          {status === 'connected' ? (
            <button
              onClick={onDisconnect}
              className="flex-1 bg-red-500 text-white py-2 rounded-lg text-sm font-medium hover:bg-red-600 transition-colors"
            >
              断开连接
            </button>
          ) : (
            <button
              onClick={onConnect}
              disabled={status === 'connecting'}
              className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {status === 'connecting' ? '连接中...' : '建立连接'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

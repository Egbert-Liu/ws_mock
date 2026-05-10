import { useConnectionStore } from '@/stores/connectionStore';

export function ConnectionConfig() {
  const { config, setConfig, isConnected, isConnecting, connectionError, connect, disconnect } = useConnectionStore();

  return (
    <div className="bg-dark-card rounded-lg p-4 space-y-4">
      <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
        <svg className="w-4 h-4 text-primary-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
        连接配置
      </h3>

      <div>
        <label className="block text-xs text-slate-400 mb-1">WebSocket地址</label>
        <input
          type="text"
          value={config.wsUrl}
          onChange={(e) => setConfig({ wsUrl: e.target.value })}
          disabled={isConnected}
          placeholder="ws://localhost:8080"
          className="w-full px-3 py-2 bg-dark border border-slate-600 rounded text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-primary-light disabled:opacity-50"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">超时(秒)</label>
          <input
            type="number"
            value={config.timeout}
            onChange={(e) => setConfig({ timeout: Number(e.target.value) })}
            disabled={isConnected}
            min={5}
            max={120}
            className="w-full px-3 py-2 bg-dark border border-slate-600 rounded text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-primary-light disabled:opacity-50"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">认证Token</label>
          <input
            type="password"
            value={config.authToken}
            onChange={(e) => setConfig({ authToken: e.target.value })}
            disabled={isConnected}
            placeholder="可选"
            className="w-full px-3 py-2 bg-dark border border-slate-600 rounded text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-primary-light disabled:opacity-50"
          />
        </div>
      </div>

      {connectionError && (
        <div className="px-3 py-2 bg-error/20 border border-error/50 rounded text-xs text-error">
          {connectionError}
        </div>
      )}

      <button
        onClick={isConnected ? disconnect : connect}
        disabled={isConnecting}
        className={`w-full py-2 px-4 rounded text-sm font-medium transition-all flex items-center justify-center gap-2 ${
          isConnected
            ? 'bg-error/20 hover:bg-error/30 text-error border border-error/50'
            : 'bg-success hover:bg-success/80 text-white'
        } disabled:opacity-50`}
      >
        {isConnecting ? (
          <>
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            连接中...
          </>
        ) : isConnected ? (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
            断开连接
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            连接
          </>
        )}
      </button>

      {isConnected && (
        <div className="flex items-center gap-2 text-xs text-success">
          <span className="w-2 h-2 rounded-full bg-success status-pulse" />
          已连接
        </div>
      )}
    </div>
  );
}

import { useConnectionStore } from '@/stores/connectionStore';
import { useLogStore } from '@/stores/logStore';
import { processTemplate } from '@/utils/variables';

export function SendConfig() {
  const { heartbeat, setHeartbeat, messageTemplate, sendMessage, isConnected } = useConnectionStore();
  const addLog = useLogStore((state) => state.addLog);

  const handleSendMessage = () => {
    if (!isConnected) return;
    
    const messageStr = processTemplate(messageTemplate);
    sendMessage(messageStr);
    addLog({
      direction: 'send',
      type: 'message',
      content: messageTemplate,
      raw: messageStr,
    });
  };

  const handleSendHeartbeat = () => {
    if (!isConnected) return;
    
    sendMessage(heartbeat.content);
    addLog({
      direction: 'send',
      type: 'heartbeat',
      content: { type: 'ping' },
      raw: heartbeat.content,
    });
  };

  return (
    <div className="bg-dark-card rounded-lg p-4 space-y-4">
      <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
        <svg className="w-4 h-4 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
        </svg>
        发送配置
      </h3>

      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400">心跳包</span>
        <button
          onClick={() => setHeartbeat({ enabled: !heartbeat.enabled })}
          disabled={!isConnected}
          className={`relative w-10 h-5 rounded-full transition-colors ${
            heartbeat.enabled ? 'bg-success' : 'bg-slate-600'
          } disabled:opacity-50`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
              heartbeat.enabled ? 'translate-x-5' : ''
            }`}
          />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">间隔(秒)</label>
          <input
            type="number"
            value={heartbeat.interval}
            onChange={(e) => setHeartbeat({ interval: Number(e.target.value) })}
            disabled={!isConnected}
            min={5}
            max={300}
            className="w-full px-3 py-2 bg-dark border border-slate-600 rounded text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-primary-light disabled:opacity-50"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">心跳内容</label>
          <input
            type="text"
            value={heartbeat.content}
            onChange={(e) => setHeartbeat({ content: e.target.value })}
            disabled={!isConnected}
            className="w-full px-3 py-2 bg-dark border border-slate-600 rounded text-sm text-slate-100 font-mono focus:outline-none focus:ring-1 focus:ring-primary-light disabled:opacity-50"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleSendMessage}
          disabled={!isConnected}
          className="flex-1 py-2 px-3 bg-primary-light hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
          发送消息
        </button>
        <button
          onClick={handleSendHeartbeat}
          disabled={!isConnected}
          className="flex-1 py-2 px-3 bg-accent/20 hover:bg-accent/30 text-accent border border-accent/50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium rounded transition-colors"
        >
          发送心跳
        </button>
      </div>
    </div>
  );
}

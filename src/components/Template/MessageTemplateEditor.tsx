import { useState, useEffect } from 'react';
import { useConnectionStore } from '@/stores/connectionStore';
import { MessageTemplate } from '@/types';
import { extractVariables, processTemplate } from '@/utils/variables';

export function MessageTemplateEditor() {
  const { messageTemplate, setMessageTemplate } = useConnectionStore();
  const [jsonString, setJsonString] = useState('');
  const [error, setError] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    setJsonString(JSON.stringify(messageTemplate, null, 2));
  }, [messageTemplate]);

  const handleJsonChange = (value: string) => {
    setJsonString(value);
    setError('');
    
    try {
      const parsed = JSON.parse(value);
      if (typeof parsed === 'object' && parsed !== null) {
        setMessageTemplate(parsed as MessageTemplate);
      } else {
        setError('模板必须是JSON对象');
      }
    } catch (e) {
      setError('JSON格式错误');
    }
  };

  const handleFormat = () => {
    try {
      const parsed = JSON.parse(jsonString);
      const formatted = JSON.stringify(parsed, null, 2);
      setJsonString(formatted);
      setError('');
    } catch {
      setError('无法格式化：JSON格式错误');
    }
  };

  const variables = extractVariables(messageTemplate);
  const preview = processTemplate(messageTemplate);

  return (
    <div className="bg-dark-card rounded-lg p-4 space-y-4">
      <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
        <svg className="w-4 h-4 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        消息模板
      </h3>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs text-slate-400">JSON模板 (支持变量替换)</label>
          <button
            onClick={handleFormat}
            className="text-xs text-primary-light hover:text-primary transition-colors"
          >
            格式化
          </button>
        </div>
        <textarea
          value={jsonString}
          onChange={(e) => handleJsonChange(e.target.value)}
          rows={8}
          className={`w-full px-3 py-2 bg-dark border rounded text-sm font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-primary-light resize-none ${
            error ? 'border-error' : 'border-slate-600'
          }`}
          placeholder='{"type": "user.message", "data": {}}'
        />
        {error && (
          <p className="mt-1 text-xs text-error">{error}</p>
        )}
      </div>

      {Object.keys(variables).length > 0 && (
        <div>
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="text-xs text-slate-400 hover:text-slate-300 transition-colors flex items-center gap-1"
          >
            <svg className={`w-3 h-3 transition-transform ${showPreview ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            检测到的变量 ({Object.keys(variables).length})
          </button>
          
          {showPreview && (
            <div className="mt-2 p-2 bg-dark rounded border border-slate-700">
              <div className="grid grid-cols-2 gap-1 text-xs">
                {Object.entries(variables).map(([variable, path]) => (
                  <div key={variable} className="flex items-center gap-2">
                    <code className="text-primary-light">{variable}</code>
                    <span className="text-slate-500">{path}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <label className="text-xs text-slate-400 mb-1 block">变量预览</label>
        <div className="p-2 bg-dark rounded border border-slate-700">
          <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap break-all">
            {preview}
          </pre>
        </div>
      </div>

      <div className="text-xs text-slate-500 space-y-1">
        <p><code className="text-primary-light">${'{timestamp}'}</code> - 当前时间戳</p>
        <p><code className="text-primary-light">${'{uuid}'}</code> - 随机UUID</p>
        <p><code className="text-primary-light">${'{seq}'}</code> - 递增序号</p>
        <p><code className="text-primary-light">${'{employeeId}'}</code> - 当前工号</p>
      </div>
    </div>
  );
}

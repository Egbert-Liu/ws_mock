import { useState, useEffect, useRef } from 'react';
import { useCaseStore } from '@/stores/caseStore';
import { useConnectionStore } from '@/stores/connectionStore';
import { TestCase } from '@/types';

export function CaseManagement() {
  const { cases, activeCaseId, loadCases, saveCase, deleteCase, setActiveCase, exportCase, exportAllCases, importCases, updateLocalCase } = useCaseStore();
  const { config, heartbeat, messageTemplate, responseRules, setConfig, setHeartbeat, setMessageTemplate } = useConnectionStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editingCase, setEditingCase] = useState<Partial<TestCase> | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importAllInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadCases();
  }, [loadCases]);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const showNotification = (message: string) => {
    setNotification(message);
  };

  const handleNewCase = () => {
    setEditingCase({
      name: '',
      description: '',
      config: {
        wsUrl: 'ws://localhost:8080',
        timeout: 30,
        authToken: '',
        heartbeat: {
          enabled: true,
          interval: 30,
          content: '{"type":"ping"}',
        },
      },
      messageTemplate: {
        type: 'user.message',
        data: { text: 'Hello' },
      },
      responseRules: [],
    });
    setIsEditing(true);
  };

  const handleSaveCase = async () => {
    if (!editingCase || !editingCase.name) return;

    try {
      if (editingCase.id) {
        await saveCase({
          ...editingCase,
          config: editingCase.config || { wsUrl: 'ws://localhost:8080', timeout: 30, authToken: '', heartbeat: { enabled: true, interval: 30, content: '{"type":"ping"}' } },
          messageTemplate: editingCase.messageTemplate || { type: 'user.message', data: {} },
          responseRules: editingCase.responseRules || [],
        } as TestCase);
        showNotification('用例已更新');
      } else {
        const newCase: TestCase = {
          id: '', // Will be assigned by database
          name: editingCase.name,
          description: editingCase.description || '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          config: editingCase.config || { wsUrl: 'ws://localhost:8080', timeout: 30, authToken: '', heartbeat: { enabled: true, interval: 30, content: '{"type":"ping"}' } },
          messageTemplate: editingCase.messageTemplate || { type: 'user.message', data: {} },
          responseRules: editingCase.responseRules || [],
        };
        await saveCase(newCase);
        showNotification('用例已创建');
      }

      setIsEditing(false);
      setEditingCase(null);
    } catch (error) {
      console.error('Failed to save case:', error);
      showNotification('保存失败');
    }
  };

  const handleSelectCase = (testCase: TestCase) => {
    setActiveCase(testCase.id);
    setConfig(testCase.config);
    setHeartbeat(testCase.config.heartbeat);
    setMessageTemplate(testCase.messageTemplate);
  };

  const handleDeleteCase = async (id: string) => {
    await deleteCase(id);
    setDeleteConfirm(null);
    showNotification('用例已删除');
  };

  const handleExportSingle = async (id: string) => {
    try {
      const data = await exportCase(id);
      if (data) {
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `test-case-${id}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showNotification('用例导出成功');
      }
    } catch (error) {
      console.error('Failed to export case:', error);
      showNotification('导出失败');
    }
  };

  const handleExportAll = async () => {
    try {
      const data = await exportAllCases();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `all-test-cases-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showNotification('全部用例导出成功');
    } catch (error) {
      console.error('Failed to export all cases:', error);
      showNotification('导出失败');
    }
  };

  const handleImportSingle = () => {
    fileInputRef.current?.click();
  };

  const handleImportAll = () => {
    importAllInputRef.current?.click();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, isBatch: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      
      if (isBatch) {
        const count = await importCases(text);
        showNotification(`成功导入 ${count} 个用例`);
      } else {
        // Single import - treat as array or single object
        let data = text;
        try {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            data = JSON.stringify(parsed[0]);
            if (parsed.length > 1) {
              showNotification('已导入第一个用例，请分开导入多个用例');
            }
          }
        } catch {
          // Use as-is if not valid JSON
        }
        
        const count = await importCases(data);
        showNotification(`用例导入成功`);
      }
    } catch (error) {
      console.error('Failed to import:', error);
      showNotification('导入失败：无效的JSON文件');
    }

    // Reset input
    e.target.value = '';
  };

  const handleSaveCurrentToCase = async () => {
    const activeCase = cases.find((c) => c.id === activeCaseId);
    
    if (activeCase) {
      const updated = {
        ...activeCase,
        config: { ...config, heartbeat },
        messageTemplate,
        responseRules,
        updatedAt: new Date().toISOString(),
      };
      updateLocalCase(activeCaseId!, updated);
      await saveCase(updated);
      showNotification('当前配置已保存到用例');
    } else {
      handleNewCase();
    }
  };

  const activeCase = cases.find((c) => c.id === activeCaseId);

  return (
    <div className="flex h-full gap-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={(e) => handleFileSelect(e, false)}
        className="hidden"
      />
      <input
        ref={importAllInputRef}
        type="file"
        accept=".json"
        onChange={(e) => handleFileSelect(e, true)}
        className="hidden"
      />

      {/* Notification */}
      {notification && (
        <div className="fixed top-20 right-4 z-50 px-4 py-3 bg-dark-card border border-success/50 rounded-lg shadow-lg animate-slide-in">
          <div className="flex items-center gap-2 text-success">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            {notification}
          </div>
        </div>
      )}

      {/* Case List */}
      <div className="w-72 flex-shrink-0 bg-dark-card rounded-lg p-4 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-200">
            测试用例 ({cases.length})
          </h3>
          <div className="flex gap-1">
            <button
              onClick={handleExportAll}
              disabled={cases.length === 0}
              className="p-1.5 text-slate-400 hover:text-slate-300 hover:bg-slate-700 rounded transition-colors disabled:opacity-50"
              title="导出全部"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex gap-2 mb-4">
          <button
            onClick={handleNewCase}
            className="flex-1 py-2 px-3 bg-primary-light/20 hover:bg-primary-light/30 text-primary-light border border-primary-light/50 rounded text-sm transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            新建
          </button>
          <button
            onClick={handleImportSingle}
            className="flex-1 py-2 px-3 bg-accent/20 hover:bg-accent/30 text-accent border border-accent/50 rounded text-sm transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            导入
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {cases.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-500">
              暂无用例
            </div>
          ) : (
            cases.map((testCase) => (
              <div
                key={testCase.id}
                className={`p-3 rounded cursor-pointer transition-colors group ${
                  activeCaseId === testCase.id
                    ? 'bg-primary-light/20 border border-primary-light/50'
                    : 'bg-dark hover:bg-dark-hover border border-transparent'
                }`}
                onClick={() => handleSelectCase(testCase)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-slate-200 truncate">
                      {testCase.name}
                    </h4>
                    {testCase.description && (
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {testCase.description}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleExportSingle(testCase.id);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-300"
                      title="导出"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirm(testCase.id);
                      }}
                      className="p-1 text-slate-400 hover:text-error"
                      title="删除"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="text-xs text-slate-500 mt-2">
                  更新: {new Date(testCase.updatedAt).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Case Detail */}
      <div className="flex-1 bg-dark-card rounded-lg p-6 overflow-y-auto">
        {isEditing && editingCase ? (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
              <svg className="w-5 h-5 text-primary-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              {editingCase.id ? '编辑用例' : '新建用例'}
            </h3>
            
            <div>
              <label className="block text-sm text-slate-400 mb-2">用例名称 *</label>
              <input
                type="text"
                value={editingCase.name}
                onChange={(e) => setEditingCase({ ...editingCase, name: e.target.value })}
                placeholder="输入用例名称"
                className="w-full px-4 py-3 bg-dark border border-slate-600 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-light focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">描述</label>
              <textarea
                value={editingCase.description}
                onChange={(e) => setEditingCase({ ...editingCase, description: e.target.value })}
                placeholder="用例描述（可选）"
                rows={3}
                className="w-full px-4 py-3 bg-dark border border-slate-600 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-light resize-none transition-all"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={handleSaveCase}
                disabled={!editingCase.name}
                className="px-6 py-3 bg-success hover:bg-success/80 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                保存
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditingCase(null);
                }}
                className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm font-medium rounded-lg transition-colors"
              >
                取消
              </button>
            </div>
          </div>
        ) : activeCase ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-200">
                  {activeCase.name}
                </h3>
                {activeCase.description && (
                  <p className="text-sm text-slate-400 mt-1">{activeCase.description}</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditingCase(activeCase);
                    setIsEditing(true);
                  }}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm rounded-lg transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  编辑
                </button>
                <button
                  onClick={() => handleExportSingle(activeCase.id)}
                  className="px-4 py-2 bg-accent/20 hover:bg-accent/30 text-accent border border-accent/50 text-sm rounded-lg transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  导出
                </button>
              </div>
            </div>

            <div className="bg-dark p-5 rounded-lg border border-slate-700">
              <h4 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
                <svg className="w-4 h-4 text-primary-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                配置摘要
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">WebSocket</span>
                  <span className="text-sm text-slate-300 font-mono">{config.wsUrl}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">超时</span>
                  <span className="text-sm text-slate-300">{config.timeout}秒</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">心跳</span>
                  <span className="text-sm text-slate-300">{heartbeat.enabled ? `${heartbeat.interval}秒` : '关闭'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">规则</span>
                  <span className="text-sm text-slate-300">{responseRules.length}条</span>
                </div>
              </div>
            </div>

            <div className="bg-dark p-5 rounded-lg border border-slate-700">
              <h4 className="text-sm font-medium text-slate-300 mb-3">消息模板预览</h4>
              <pre className="text-xs font-mono text-slate-400 bg-dark-card p-3 rounded overflow-x-auto">
                {JSON.stringify(messageTemplate, null, 2)}
              </pre>
            </div>

            <button
              onClick={handleSaveCurrentToCase}
              className="px-6 py-3 bg-primary-light hover:bg-primary text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
              保存当前配置到用例
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <svg className="w-20 h-20 mb-6 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-lg mb-2">选择或创建测试用例</p>
            <div className="flex gap-3 mt-4">
              <button
                onClick={handleNewCase}
                className="px-4 py-2 bg-primary-light hover:bg-primary text-white text-sm rounded-lg transition-colors"
              >
                新建用例
              </button>
              <button
                onClick={handleImportSingle}
                className="px-4 py-2 bg-accent/20 hover:bg-accent/30 text-accent border border-accent/50 text-sm rounded-lg transition-colors"
              >
                导入用例
              </button>
              <button
                onClick={handleImportAll}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm rounded-lg transition-colors"
              >
                批量导入
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-dark-card rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl border border-slate-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-error/20 flex items-center justify-center">
                <svg className="w-6 h-6 text-error" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-200">确认删除</h3>
                <p className="text-sm text-slate-400">此操作无法撤销</p>
              </div>
            </div>
            <p className="text-slate-300 mb-6">
              确定要删除这个测试用例吗？相关的配置和规则也将被删除。
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                onClick={() => handleDeleteCase(deleteConfirm)}
                className="px-4 py-2 bg-error hover:bg-error/80 text-white text-sm font-medium rounded-lg transition-colors"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { MessageLog } from '@/components/Log/MessageLog';
import { CaseManagement } from '@/components/Case/CaseManagement';

type Tab = 'test' | 'cases';

export function MainContent() {
  const [activeTab, setActiveTab] = useState<Tab>('test');

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="bg-dark-card border-b border-slate-700 px-4 py-2">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('test')}
            className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
              activeTab === 'test'
                ? 'bg-primary-light text-white'
                : 'text-slate-400 hover:text-slate-300 hover:bg-slate-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              测试界面
            </span>
          </button>
          <button
            onClick={() => setActiveTab('cases')}
            className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
              activeTab === 'cases'
                ? 'bg-primary-light text-white'
                : 'text-slate-400 hover:text-slate-300 hover:bg-slate-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              用例管理
            </span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-4">
        {activeTab === 'test' ? (
          <MessageLog />
        ) : (
          <CaseManagement />
        )}
      </div>
    </div>
  );
}

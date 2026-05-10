import React, { useState, useEffect, useRef } from 'react'
import { WsProvider } from '../contexts/WsContext'
import { useAuth } from '../contexts/AuthContext'
import { useWs } from '../contexts/WsContext'
import ConnectionPanel from '../components/ConnectionPanel'
import MessageTemplate from '../components/MessageTemplate'
import ResponseRules from '../components/ResponseRules'
import MessageLog from '../components/MessageLog'
import CaseManager from '../components/CaseManager'
import { caseApi } from '../api'

const DEFAULT_CASE = {
  name: '新建用例',
  config: {
    url: 'ws://localhost:8080',
    timeout: 30,
    heartbeatInterval: 30,
    heartbeatMessage: '{"type":"ping"}',
  },
  templates: [
    { id: '1', name: '初始消息', content: '{"type":"hello","userId":"{{userId}}"}' },
    { id: '2', name: '认证消息', content: '{"type":"auth","token":"test-token-123"}' },
    { id: '3', name: '普通消息', content: '{"type":"message","content":"Hello Server!"}' },
  ],
  variables: { userId: 'test-user-001' },
  responseRules: [
    { 
      id: '1', 
      name: '欢迎消息回复',
      conditions: [{ field: 'type', operator: '==', value: 'welcome' }],
      conditionLogic: 'AND',
      replyTemplate: '{"type":"ack","userId":"{{userId}}"}', 
      extractions: [{ name: 'userId', path: 'userId' }] 
    },
    { 
      id: '2', 
      name: '错误消息处理',
      conditions: [{ field: 'type', operator: '==', value: 'error' }],
      conditionLogic: 'AND',
      replyTemplate: '{"type":"retry"}', 
      extractions: [] 
    },
  ],
}

function TestPageInner() {
  const { user, logout } = useAuth()
  const { status, connect, disconnect, sendMessage, messages, autoVariables, setAutoVariables } = useWs()
  const [currentCase, setCurrentCase] = useState({ ...DEFAULT_CASE })
  const [savedCases, setSavedCases] = useState([])
  const [variables, setVariables] = useState({})
  const allVariables = { ...variables, ...autoVariables }
  const messagesEndRef = useRef(null)

  useEffect(() => {
    loadCases()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadCases = async () => {
    try {
      const cases = await caseApi.list(user.employeeId)
      setSavedCases(cases)
    } catch {}
  }

  const handleConnect = () => {
    connect(currentCase.config, currentCase.responseRules || [])
  }

  const handleDisconnect = () => {
    disconnect()
  }

  const handleSendTemplate = (content) => {
    sendMessage(content)
  }

  const handleSaveCase = async () => {
    try {
      const caseData = {
        ...currentCase,
        employeeId: user.employeeId,
        variables,
        updatedAt: new Date(),
      }
      if (currentCase.id) {
        await caseApi.update(currentCase.id, caseData)
      } else {
        const created = await caseApi.create(caseData)
        setCurrentCase((prev) => ({ ...prev, id: created.id }))
      }
      loadCases()
    } catch (err) {
      console.error('保存用例失败:', err)
    }
  }

  const handleLoadCase = async (id) => {
    try {
      const caseData = await caseApi.get(id)
      setCurrentCase(caseData)
      setVariables(caseData.variables || {})
      setAutoVariables({})
    } catch (err) {
      console.error('加载用例失败:', err)
    }
  }

  const handleDeleteCase = async (id) => {
    try {
      await caseApi.remove(id)
      loadCases()
      if (currentCase.id === id) {
        setCurrentCase({ ...DEFAULT_CASE })
        setVariables({})
        setAutoVariables({})
      }
    } catch (err) {
      console.error('删除用例失败:', err)
    }
  }

  const handleNewCase = () => {
    setCurrentCase({ ...DEFAULT_CASE })
    setVariables({})
    setAutoVariables({})
  }

  const handleExportCase = async (caseIds = []) => {
    try {
      const res = await caseApi.export(user.employeeId, caseIds)
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = caseIds.length === 0 ? 'all-test-cases.json' : `test-cases-${caseIds.length}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      alert(`导出失败: ${err.message}`)
    }
  }

  const handleExportAllCases = () => {
    handleExportCase([])
  }

  const handleImportCase = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        if (Array.isArray(data)) {
          await caseApi.import(user.employeeId, data)
          loadCases()
          alert(`成功导入 ${data.length} 个用例`)
        } else {
          setCurrentCase(data)
          setVariables(data.variables || {})
          setAutoVariables({})
          await caseApi.create({ ...data, employeeId: user.employeeId })
          loadCases()
          alert('用例导入成功')
        }
      } catch (err) {
        alert(`导入失败: ${err.message}`)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const statusColors = {
    disconnected: 'bg-gray-400',
    connecting: 'bg-yellow-400 pulse-dot',
    connected: 'bg-green-500',
    error: 'bg-red-500',
  }
  const statusText = {
    disconnected: '未连接',
    connecting: '连接中...',
    connected: '已连接',
    error: '连接错误',
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-lg font-semibold text-gray-800">WebSocket 长链路模拟工具</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className={`w-2.5 h-2.5 rounded-full ${statusColors[status]}`} />
            <span>{statusText[status]}</span>
          </div>
          <div className="text-sm text-gray-500">
            工号: <span className="font-medium text-gray-700">{user?.employeeId}</span>
          </div>
          <button
            onClick={logout}
            className="text-sm text-gray-500 hover:text-red-500 transition-colors"
          >
            退出
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-72 bg-white border-r border-gray-200 overflow-y-auto shrink-0">
          <CaseManager
            savedCases={savedCases}
            currentCase={currentCase}
            onLoadCase={handleLoadCase}
            onDeleteCase={handleDeleteCase}
            onNewCase={handleNewCase}
            onSaveCase={handleSaveCase}
            onExportCase={handleExportCase}
            onImportCase={handleImportCase}
            onExportAllCases={handleExportAllCases}
            onUpdateCaseName={(name) => setCurrentCase((p) => ({ ...p, name }))}
          />
        </aside>

        <main className="flex-1 flex overflow-hidden">
          <div className="w-[420px] border-r border-gray-200 overflow-y-auto shrink-0 bg-white">
            <div className="p-4 space-y-4">
              <ConnectionPanel
                config={currentCase.config}
                status={status}
                onConfigChange={(config) => setCurrentCase((p) => ({ ...p, config }))}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
              />
              <MessageTemplate
                templates={currentCase.templates || []}
                variables={allVariables}
                onTemplatesChange={(templates) => setCurrentCase((p) => ({ ...p, templates }))}
                onSend={handleSendTemplate}
                variablesConfig={currentCase.variables || {}}
                onVariablesChange={(v) => { setVariables(v); setCurrentCase((p) => ({ ...p, variables: v })) }}
              />
              <ResponseRules
                rules={currentCase.responseRules || []}
                onRulesChange={(rules) => setCurrentCase((p) => ({ ...p, responseRules: rules }))}
                onAutoVariables={setAutoVariables}
              />
            </div>
          </div>

          <div className="flex-1 flex flex-col overflow-hidden">
            <MessageLog messages={messages} />
          </div>
        </main>
      </div>
    </div>
  )
}

export default function TestPage() {
  return (
    <WsProvider>
      <TestPageInner />
    </WsProvider>
  )
}

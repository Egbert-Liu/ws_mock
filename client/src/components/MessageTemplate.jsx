import React, { useState } from 'react'
import { replaceVariables } from '../utils'

export default function MessageTemplate({ templates, variables, onTemplatesChange, onSend, variablesConfig, onVariablesChange }) {
  const [editIdx, setEditIdx] = useState(null)

  const addTemplate = () => {
    const id = String(Date.now())
    onTemplatesChange([...templates, { id, name: '新模板', content: '{}' }])
  }

  const removeTemplate = (idx) => {
    onTemplatesChange(templates.filter((_, i) => i !== idx))
  }

  const updateTemplate = (idx, field, value) => {
    const updated = [...templates]
    updated[idx] = { ...updated[idx], [field]: value }
    onTemplatesChange(updated)
  }

  const handleSend = (template) => {
    const content = replaceVariables(template.content, variables)
    onSend(content)
  }

  return (
    <div className="bg-gray-50 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          消息模板
        </h3>
        <button onClick={addTemplate} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
          + 添加
        </button>
      </div>

      <div className="space-y-3">
        {templates.map((tpl, idx) => (
          <div key={tpl.id} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
              <input
                type="text"
                value={tpl.name}
                onChange={(e) => updateTemplate(idx, 'name', e.target.value)}
                className="text-sm font-medium text-gray-700 bg-transparent outline-none flex-1"
              />
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setEditIdx(editIdx === idx ? null : idx)}
                  className="text-xs text-gray-400 hover:text-indigo-500 px-1"
                >
                  {editIdx === idx ? '收起' : '编辑'}
                </button>
                <button
                  onClick={() => removeTemplate(idx)}
                  className="text-xs text-gray-400 hover:text-red-500 px-1"
                >
                  删除
                </button>
              </div>
            </div>

            {(editIdx === idx) && (
              <div className="p-3">
                <textarea
                  value={tpl.content}
                  onChange={(e) => updateTemplate(idx, 'content', e.target.value)}
                  className="w-full h-28 text-xs font-mono p-2 border border-gray-200 rounded-lg resize-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                  placeholder='{"key":"value","userId":"{{userId}}"}'
                />
                <div className="mt-2 text-xs text-gray-400">
                  使用 {'{{变量名}}'} 格式插入变量
                </div>
              </div>
            )}

            <div className="px-3 py-2 flex justify-between items-center">
              <div className="text-xs text-gray-400 truncate flex-1 mr-2">
                {tpl.content.length > 60 ? tpl.content.substring(0, 60) + '...' : tpl.content}
              </div>
              <button
                onClick={() => handleSend(tpl)}
                className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1 rounded-md hover:bg-indigo-100 transition-colors shrink-0"
              >
                发送
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-gray-200">
        <h4 className="text-xs font-medium text-gray-600 mb-2">变量配置</h4>
        <div className="space-y-2">
          {Object.entries(variablesConfig || {}).map(([key, val]) => (
            <div key={key} className="flex gap-2 items-center">
              <span className="text-xs text-gray-500 w-20 shrink-0 truncate">{key}</span>
              <input
                type="text"
                value={variables?.[key] || ''}
                onChange={(e) => onVariablesChange({ ...variables, [key]: e.target.value })}
                placeholder={`{{${key}}}`}
                className="flex-1 text-xs px-2 py-1.5 border border-gray-200 rounded-md focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>
          ))}
          {(!variablesConfig || Object.keys(variablesConfig).length === 0) && (
            <p className="text-xs text-gray-400">模板中使用 {'{{变量名}}'} 后自动识别</p>
          )}
        </div>
      </div>
    </div>
  )
}

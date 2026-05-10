import React, { useState } from 'react'

export default function CaseManager({
  savedCases,
  currentCase,
  onLoadCase,
  onDeleteCase,
  onNewCase,
  onSaveCase,
  onExportCase,
  onImportCase,
  onUpdateCaseName,
  onExportAllCases,
}) {
  const [selectedCases, setSelectedCases] = useState([])

  const toggleSelect = (id) => {
    setSelectedCases((prev) =>
      prev.includes(id) ? prev.filter((cid) => cid !== id) : [...prev, id]
    )
  }

  const selectAll = () => {
    if (selectedCases.length === savedCases.length) {
      setSelectedCases([])
    } else {
      setSelectedCases(savedCases.map((c) => c._id))
    }
  }

  const exportSelected = () => {
    if (selectedCases.length > 0) {
      onExportCase(selectedCases)
      setSelectedCases([])
    }
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-700">测试用例</h2>
        <button onClick={onNewCase} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
          + 新建
        </button>
      </div>

      <div className="mb-4">
        <input
          type="text"
          value={currentCase.name || ''}
          onChange={(e) => onUpdateCaseName(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
          placeholder="用例名称"
        />
      </div>

      {savedCases.length > 0 && (
        <div className="flex items-center justify-between mb-2">
          <label className="flex items-center gap-1 text-xs text-gray-500 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedCases.length === savedCases.length && savedCases.length > 0}
              onChange={selectAll}
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            全选
          </label>
          {selectedCases.length > 0 && (
            <span className="text-xs text-gray-400">已选择 {selectedCases.length} 个</span>
          )}
        </div>
      )}

      <div className="space-y-1 mb-4">
        {savedCases.map((c) => (
          <div
            key={c.id}
            className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-sm transition-colors ${
              currentCase.id === c.id ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-gray-50 text-gray-600'
            }`}
            onClick={() => onLoadCase(c.id)}
          >
            <div className="flex items-center gap-2 flex-1">
              {savedCases.length > 0 && (
                <input
                  type="checkbox"
                  checked={selectedCases.includes(c.id)}
                  onChange={(e) => { e.stopPropagation(); toggleSelect(c.id) }}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
              )}
              <span className="truncate">{c.name}</span>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onDeleteCase(c.id) }}
              className="text-gray-400 hover:text-red-500 ml-2 shrink-0"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        ))}
        {savedCases.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-3">暂无保存的用例</p>
        )}
      </div>

      <div className="space-y-2 pt-3 border-t border-gray-100">
        <button
          onClick={onSaveCase}
          className="w-full text-sm bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          保存当前用例
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={exportSelected}
            disabled={selectedCases.length === 0}
            className="text-xs bg-gray-100 text-gray-600 py-2 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            导出选中 ({selectedCases.length})
          </button>
          <button
            onClick={onExportAllCases}
            className="text-xs bg-gray-100 text-gray-600 py-2 rounded-lg hover:bg-gray-200 transition-colors"
          >
            导出全部
          </button>
        </div>

        <label className="block text-xs bg-gray-100 text-gray-600 py-2 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer text-center">
          导入用例
          <input type="file" accept=".json" onChange={onImportCase} className="hidden" />
        </label>
      </div>
    </div>
  )
}

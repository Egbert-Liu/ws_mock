import React from 'react'

const OPERATORS = [
  { value: '==', label: '等于 (==)' },
  { value: '!=', label: '不等于 (!=)' },
  { value: '>', label: '大于 (>)' },
  { value: '>=', label: '大于等于 (>=)' },
  { value: '<', label: '小于 (<)' },
  { value: '<=', label: '小于等于 (<=)' },
  { value: 'contains', label: '包含' },
  { value: '!contains', label: '不包含' },
  { value: 'exists', label: '存在' },
  { value: '!exists', label: '不存在' },
]

export default function ResponseRules({ rules, onRulesChange, onAutoVariables }) {
  const addRule = () => {
    onRulesChange([...rules, { 
      id: String(Date.now()), 
      name: '新规则',
      conditions: [{ field: '', operator: '==', value: '' }],
      conditionLogic: 'AND',
      replyTemplate: '', 
      extractions: [] 
    }])
  }

  const removeRule = (idx) => {
    onRulesChange(rules.filter((_, i) => i !== idx))
  }

  const updateRule = (idx, field, value) => {
    const updated = [...rules]
    updated[idx] = { ...updated[idx], [field]: value }
    onRulesChange(updated)
  }

  const addCondition = (ruleIdx) => {
    const updated = [...rules]
    const conditions = [...(updated[ruleIdx].conditions || [])]
    conditions.push({ field: '', operator: '==', value: '' })
    updated[ruleIdx] = { ...updated[ruleIdx], conditions }
    onRulesChange(updated)
  }

  const removeCondition = (ruleIdx, condIdx) => {
    const updated = [...rules]
    const conditions = updated[ruleIdx].conditions.filter((_, i) => i !== condIdx)
    updated[ruleIdx] = { ...updated[ruleIdx], conditions }
    onRulesChange(updated)
  }

  const updateCondition = (ruleIdx, condIdx, field, value) => {
    const updated = [...rules]
    const conditions = [...updated[ruleIdx].conditions]
    conditions[condIdx] = { ...conditions[condIdx], [field]: value }
    updated[ruleIdx] = { ...updated[ruleIdx], conditions }
    onRulesChange(updated)
  }

  const addExtraction = (ruleIdx) => {
    const updated = [...rules]
    const extractions = [...(updated[ruleIdx].extractions || [])]
    extractions.push({ name: '', path: '' })
    updated[ruleIdx] = { ...updated[ruleIdx], extractions }
    onRulesChange(updated)
  }

  const removeExtraction = (ruleIdx, extIdx) => {
    const updated = [...rules]
    const extractions = updated[ruleIdx].extractions.filter((_, i) => i !== extIdx)
    updated[ruleIdx] = { ...updated[ruleIdx], extractions }
    onRulesChange(updated)
  }

  const updateExtraction = (ruleIdx, extIdx, field, value) => {
    const updated = [...rules]
    const extractions = [...updated[ruleIdx].extractions]
    extractions[extIdx] = { ...extractions[extIdx], [field]: value }
    updated[ruleIdx] = { ...updated[ruleIdx], extractions }
    onRulesChange(updated)
  }

  return (
    <div className="bg-gray-50 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          响应规则
        </h3>
        <button onClick={addRule} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
          + 添加
        </button>
      </div>

      <div className="space-y-3">
        {rules.map((rule, idx) => (
          <div key={rule.id} className="bg-white rounded-lg border border-gray-200 p-3">
            <div className="flex items-center justify-between mb-3">
              <input
                type="text"
                value={rule.name || `规则 ${idx + 1}`}
                onChange={(e) => updateRule(idx, 'name', e.target.value)}
                className="text-sm font-medium text-gray-700 bg-transparent outline-none"
                placeholder="规则名称"
              />
              <button onClick={() => removeRule(idx)} className="text-xs text-gray-400 hover:text-red-500">×</button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">条件判断</label>
                {(rule.conditions || []).map((cond, condIdx) => (
                  <div key={condIdx} className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                    <select
                      value={cond.operator}
                      onChange={(e) => updateCondition(idx, condIdx, 'operator', e.target.value)}
                      className="text-xs border border-gray-200 rounded-md px-1.5 py-1 focus:ring-1 focus:ring-indigo-500 outline-none min-w-[80px]"
                    >
                      {OPERATORS.map(op => (
                        <option key={op.value} value={op.value}>{op.label}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={cond.field}
                      onChange={(e) => updateCondition(idx, condIdx, 'field', e.target.value)}
                      placeholder="字段路径"
                      className="flex-1 min-w-[100px] text-xs px-2 py-1 border border-gray-200 rounded-md focus:ring-1 focus:ring-indigo-500 outline-none"
                    />
                    {cond.operator !== 'exists' && cond.operator !== '!exists' && (
                      <>
                        <span className="text-xs text-gray-400">=</span>
                        <input
                          type="text"
                          value={cond.value}
                          onChange={(e) => updateCondition(idx, condIdx, 'value', e.target.value)}
                          placeholder="值"
                          className="min-w-[80px] text-xs px-2 py-1 border border-gray-200 rounded-md focus:ring-1 focus:ring-indigo-500 outline-none"
                        />
                      </>
                    )}
                    {(rule.conditions || []).length > 1 && (
                      <button onClick={() => removeCondition(idx, condIdx)} className="text-xs text-gray-400 hover:text-red-500 w-5 h-5 flex items-center justify-center">×</button>
                    )}
                  </div>
                ))}
                <button 
                  onClick={() => addCondition(idx)} 
                  className="text-xs text-indigo-500 hover:text-indigo-700"
                >
                  + 添加条件
                </button>
              </div>

              {(rule.conditions || []).length > 1 && (
                <div>
                  <label className="block text-xs text-gray-500 mb-1">条件组合</label>
                  <select
                    value={rule.conditionLogic || 'AND'}
                    onChange={(e) => updateRule(idx, 'conditionLogic', e.target.value)}
                    className="text-xs border border-gray-200 rounded-md px-2 py-1.5 focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="AND">所有条件都满足 (AND)</option>
                    <option value="OR">任一条件满足 (OR)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs text-gray-500 mb-1">回复模板</label>
                <textarea
                  value={rule.replyTemplate}
                  onChange={(e) => updateRule(idx, 'replyTemplate', e.target.value)}
                  className="w-full h-20 text-xs font-mono p-2 border border-gray-200 rounded-lg resize-none focus:ring-1 focus:ring-indigo-500 outline-none"
                  placeholder='{"type":"reply","data":"{{extractedVar}}"}'
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-gray-500">变量提取</label>
                  <button onClick={() => addExtraction(idx)} className="text-xs text-indigo-500 hover:text-indigo-700">+ 添加</button>
                </div>
                {(rule.extractions || []).map((ext, extIdx) => (
                  <div key={extIdx} className="flex gap-2 items-center mb-1">
                    <input
                      type="text"
                      value={ext.name}
                      onChange={(e) => updateExtraction(idx, extIdx, 'name', e.target.value)}
                      placeholder="变量名"
                      className="w-20 text-xs px-2 py-1 border border-gray-200 rounded-md outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <input
                      type="text"
                      value={ext.path}
                      onChange={(e) => updateExtraction(idx, extIdx, 'path', e.target.value)}
                      placeholder="JSON路径"
                      className="flex-1 text-xs px-2 py-1 border border-gray-200 rounded-md outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <button onClick={() => removeExtraction(idx, extIdx)} className="text-xs text-gray-400 hover:text-red-500">×</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}

        {rules.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-3">暂无响应规则，点击上方添加</p>
        )}
      </div>
    </div>
  )
}

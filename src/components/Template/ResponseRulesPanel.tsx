import { useState } from 'react';
import { useConnectionStore } from '@/stores/connectionStore';
import { useRoundStore } from '@/stores/roundStore';
import { ResponseRule, ResponseCondition, ResponseConditionGroup, CONDITION_OPERATORS, ConditionOperator } from '@/types';
import { createDefaultCondition, createDefaultConditionGroup, createDefaultResponseRule, getConditionDescription } from '@/utils/conditionMatcher';

// 可用的系统变量列表
const SYSTEM_VARIABLES = [
  { name: '${timestamp}', desc: '当前时间 (ISO格式)', example: '2024-01-15T10:30:00.000Z' },
  { name: '${uuid}', desc: 'UUID v4', example: 'a1b2c3d4-e5f6-...' },
  { name: '${seq}', desc: '序号计数器', example: '1, 2, 3...' },
  { name: '${employeeId}', desc: '当前员工ID', example: 'EMP001' },
];

// 轮次相关变量
const ROUND_VARIABLES = [
  { name: '${round.id}', desc: '当前轮次ID', example: 'uuid-xxx' },
  { name: '${round.count}', desc: '轮次编号 (从1开始)', example: '1, 2, 3...' },
  { name: '${round.timestamp}', desc: '轮次开始时间', example: '2024-01-15T10:30:00.000Z' },
  { name: '${round.total}', desc: '总轮次数量', example: '5' },
];

// 消息变量（动态显示）
const MESSAGE_VARIABLES_HINT = [
  { name: '${type}', desc: '消息类型', example: 'assistant.message' },
  { name: '${data.xxx}', desc: 'data下的字段 (xxx为字段名)', example: '${data.status}' },
  { name: '${xxx}', desc: '消息中的任意字段', example: '${messageId}' },
];

interface VariableHelperProps {
  receivedMessage?: Record<string, unknown>;
}

function VariableHelper({ receivedMessage }: VariableHelperProps) {
  const [expanded, setExpanded] = useState(false);
  const { currentRound, roundHistory } = useRoundStore();
  
  // 从接收到的消息中提取实际可用的变量
  const availableMessageVars: { name: string; value: string }[] = [];
  
  if (receivedMessage) {
    function extractVars(obj: unknown, prefix: string = ''): void {
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
          const varName = prefix ? `${prefix}.${key}` : key;
          if (value !== null && value !== undefined) {
            if (typeof value !== 'object') {
              availableMessageVars.push({ name: `\${${varName}}`, value: String(value) });
            } else {
              extractVars(value, varName);
            }
          }
        }
      }
    }
    extractVars(receivedMessage);
  }

  return (
    <div className="bg-dark/50 rounded-lg border border-slate-700 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-3 py-2 flex items-center justify-between text-xs text-slate-400 hover:text-slate-300 hover:bg-slate-800/30 transition-colors"
      >
        <span className="flex items-center gap-2">
          <svg className="w-3.5 h-3.5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          可用变量参考
        </span>
        <svg className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Content */}
      {expanded && (
        <div className="px-3 pb-3 space-y-3 border-t border-slate-700 pt-2">
          {/* Round Info */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
              <svg className="w-3 h-3 text-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              轮次信息
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <div className="bg-slate-800/50 rounded px-2 py-1">
                <span className="text-primary-light">当前轮次:</span> {currentRound ? `#${currentRound.count}` : '无'}
              </div>
              <div className="bg-slate-800/50 rounded px-2 py-1">
                <span className="text-primary-light">历史轮次:</span> {roundHistory.length}
              </div>
            </div>
          </div>

          {/* System Variables */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-1.5">系统变量</div>
            <div className="space-y-1">
              {SYSTEM_VARIABLES.map(v => (
                <div key={v.name} className="flex items-start gap-2 text-xs">
                  <code className="text-primary-light bg-primary/10 px-1.5 py-0.5 rounded shrink-0">{v.name}</code>
                  <span className="text-slate-500">{v.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Round Variables */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-1.5">轮次变量</div>
            <div className="space-y-1">
              {ROUND_VARIABLES.map(v => (
                <div key={v.name} className="flex items-start gap-2 text-xs">
                  <code className="text-warning bg-warning/10 px-1.5 py-0.5 rounded shrink-0">{v.name}</code>
                  <span className="text-slate-500">{v.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Message Variables */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-1.5">消息变量 (可引用接收到的数据)</div>
            <div className="space-y-1">
              {MESSAGE_VARIABLES_HINT.map(v => (
                <div key={v.name} className="flex items-start gap-2 text-xs">
                  <code className="text-success bg-success/10 px-1.5 py-0.5 rounded shrink-0">{v.name}</code>
                  <span className="text-slate-500">{v.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Message Variables (if available) */}
          {availableMessageVars.length > 0 && (
            <div>
              <div className="text-xs font-medium text-slate-300 mb-1.5">
                当前消息中的实际变量 (从接收消息中解析)
              </div>
              <div className="max-h-32 overflow-y-auto space-y-1 bg-dark rounded p-2">
                {availableMessageVars.slice(0, 20).map((v, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs">
                    <code className="text-success bg-success/10 px-1.5 py-0.5 rounded shrink-0 font-mono">{v.name}</code>
                    <span className="text-slate-400 truncate" title={v.value}>= {v.value}</span>
                  </div>
                ))}
                {availableMessageVars.length > 20 && (
                  <div className="text-xs text-slate-500 text-center">
                    还有 {availableMessageVars.length - 20} 个变量...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Example Template */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-1.5">使用示例</div>
            <pre className="text-xs text-slate-400 bg-dark rounded p-2 font-mono overflow-x-auto">
{`{
  "type": "user.ack",
  "data": {
    "originalType": "\${type}",
    "roundId": "\${round.id}",
    "refId": "\${data.messageId}",
    "timestamp": "\${timestamp}"
  }
}`}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

interface ConditionEditorProps {
  condition: ResponseCondition;
  onChange: (condition: ResponseCondition) => void;
  onRemove: () => void;
  index: number;
}

function ConditionEditor({ condition, onChange, onRemove, index }: ConditionEditorProps) {
  const [expanded, setExpanded] = useState(false);
  
  // 判断当前操作符是否需要值
  const needsValue = !['exists', 'not_exists', 'is_empty', 'is_not_empty'].includes(condition.operator);

  return (
    <div className="bg-dark-card/50 rounded border border-slate-700 p-3">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-slate-700 text-slate-300 text-xs flex items-center justify-center font-medium">
            {index + 1}
          </span>
          <span className="text-xs text-slate-400">条件</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1 text-slate-500 hover:text-slate-300 transition-colors"
            title="展开/收起"
          >
            <svg className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <button
            onClick={onRemove}
            className="p-1 text-slate-500 hover:text-error transition-colors"
            title="删除条件"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Fields Row */}
      <div className="space-y-2">
        {/* Field Path */}
        <div>
          <label className="block text-xs text-slate-500 mb-1 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
            </svg>
            字段路径
          </label>
          <input
            type="text"
            value={condition.field}
            onChange={(e) => onChange({ ...condition, field: e.target.value })}
            placeholder="例如: data.status, type, data.user.name"
            className="w-full px-3 py-2.5 bg-dark border border-slate-600 rounded text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
          />
        </div>

        {/* Operator */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-slate-500 mb-1 flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
              </svg>
              比较方式
            </label>
            <select
              value={condition.operator}
              onChange={(e) => onChange({ ...condition, operator: e.target.value as ConditionOperator })}
              className="w-full px-2 py-2.5 bg-dark border border-slate-600 rounded text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
            >
              <optgroup label="比较操作符">
                {CONDITION_OPERATORS.filter(op => op.category === 'comparison').map(op => (
                  <option key={op.value} value={op.value}>{op.label}</option>
                ))}
              </optgroup>
              <optgroup label="字符串操作符">
                {CONDITION_OPERATORS.filter(op => op.category === 'string').map(op => (
                  <option key={op.value} value={op.value}>{op.label}</option>
                ))}
              </optgroup>
              <optgroup label="存在性操作符">
                {CONDITION_OPERATORS.filter(op => op.category === 'existence').map(op => (
                  <option key={op.value} value={op.value}>{op.label}</option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Value */}
          {needsValue && (
            <div>
              <label className="block text-xs text-slate-500 mb-1 flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                {condition.operator === 'in' || condition.operator === 'not_in' ? '列表值' : '比较值'}
              </label>
              <input
                type="text"
                value={condition.value}
                onChange={(e) => onChange({ ...condition, value: e.target.value })}
                placeholder={condition.operator === 'in' || condition.operator === 'not_in' ? '值1, 值2, 值3' : '输入值'}
                className="w-full px-3 py-2.5 bg-dark border border-slate-600 rounded text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
              />
            </div>
          )}
        </div>
      </div>
      
      {/* Expanded Preview */}
      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-700">
          <div className="text-xs text-slate-400 bg-dark/50 p-2 rounded flex items-center gap-2">
            <svg className="w-3 h-3 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span className="font-medium text-primary-light">预览:</span> {getConditionDescription(condition)}
          </div>
        </div>
      )}
    </div>
  );
}

interface ConditionGroupEditorProps {
  group: ResponseConditionGroup;
  onChange: (group: ResponseConditionGroup) => void;
}

function ConditionGroupEditor({ group, onChange }: ConditionGroupEditorProps) {
  const addCondition = () => {
    onChange({
      ...group,
      conditions: [...group.conditions, createDefaultCondition()],
    });
  };

  const updateCondition = (index: number, condition: ResponseCondition) => {
    const newConditions = [...group.conditions];
    newConditions[index] = condition;
    onChange({ ...group, conditions: newConditions });
  };

  const removeCondition = (index: number) => {
    onChange({
      ...group,
      conditions: group.conditions.filter((_, i) => i !== index),
    });
  };

  const toggleLogic = () => {
    onChange({
      ...group,
      logic: group.logic === 'AND' ? 'OR' : 'AND',
    });
  };

  return (
    <div className="space-y-3">
      {/* Logic Toggle */}
      <div className="flex items-center gap-3 p-2 bg-dark/50 rounded border border-slate-700">
        <span className="text-xs text-slate-400">条件组合:</span>
        <div className="flex gap-1">
          <button
            onClick={toggleLogic}
            className={`px-4 py-1.5 rounded text-xs font-medium transition-all ${
              group.logic === 'AND'
                ? 'bg-primary text-white shadow-lg shadow-primary/30'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            且 (AND)
          </button>
          <button
            onClick={toggleLogic}
            className={`px-4 py-1.5 rounded text-xs font-medium transition-all ${
              group.logic === 'OR'
                ? 'bg-warning text-white shadow-lg shadow-warning/30'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            或 (OR)
          </button>
        </div>
        <span className="text-xs text-slate-500">
          {group.logic === 'AND' ? '所有条件都满足' : '任一条件满足'}
        </span>
      </div>

      {/* Conditions */}
      <div className="space-y-3">
        {group.conditions.map((condition, index) => (
          <ConditionEditor
            key={condition.id}
            condition={condition}
            onChange={(c) => updateCondition(index, c)}
            onRemove={() => removeCondition(index)}
            index={index}
          />
        ))}
      </div>

      {/* Add Condition */}
      <button
        onClick={addCondition}
        className="w-full py-3 border-2 border-dashed border-slate-600 rounded-lg text-sm text-slate-400 hover:text-primary-light hover:border-primary-light transition-colors flex items-center justify-center gap-2"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        添加条件
      </button>
    </div>
  );
}

interface RuleEditorProps {
  rule: ResponseRule;
  onSave: (rule: ResponseRule) => void;
  onCancel: () => void;
  isNew?: boolean;
  receivedMessage?: Record<string, unknown>;
}

function RuleEditor({ rule: initialRule, onSave, onCancel, isNew, receivedMessage }: RuleEditorProps) {
  const [rule, setRule] = useState<ResponseRule>(initialRule);
  const [responseJson, setResponseJson] = useState(JSON.stringify(rule.responseTemplate, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);

  const handleJsonChange = (value: string) => {
    setResponseJson(value);
    try {
      JSON.parse(value);
      setJsonError(null);
    } catch (e) {
      setJsonError('JSON 格式错误');
    }
  };

  const handleSave = () => {
    try {
      const parsedTemplate = JSON.parse(responseJson);
      onSave({ ...rule, responseTemplate: parsedTemplate });
    } catch (e) {
      alert('响应模板JSON格式错误');
    }
  };

  return (
    <div className="p-4 bg-dark rounded-lg border border-primary/30 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-slate-200 flex items-center gap-2">
          <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          {isNew ? '新增规则' : '编辑规则'}
        </h4>
        <button
          onClick={onCancel}
          className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-700 rounded transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Rule Name */}
      <div>
        <label className="block text-xs text-slate-400 mb-1.5 flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
          规则名称
        </label>
        <input
          type="text"
          value={rule.name}
          onChange={(e) => setRule({ ...rule, name: e.target.value })}
          placeholder="例如: 响应成功消息"
          className="w-full px-3 py-2.5 bg-dark-card border border-slate-600 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
        />
      </div>

      {/* Priority */}
      <div>
        <label className="block text-xs text-slate-400 mb-1.5 flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
          </svg>
          优先级 (数字越小优先级越高)
        </label>
        <input
          type="number"
          value={rule.priority}
          onChange={(e) => setRule({ ...rule, priority: parseInt(e.target.value) || 100 })}
          min={1}
          max={9999}
          className="w-full px-3 py-2.5 bg-dark-card border border-slate-600 rounded-lg text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
        />
      </div>

      {/* Condition Group */}
      <div>
        <label className="block text-xs text-slate-400 mb-2 flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          匹配条件
        </label>
        <ConditionGroupEditor
          group={rule.conditionGroup}
          onChange={(group) => setRule({ ...rule, conditionGroup: group })}
        />
      </div>

      {/* Variable Helper */}
      <VariableHelper receivedMessage={receivedMessage} />

      {/* Response Template */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs text-slate-400 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            响应模板 (JSON)
          </label>
          {jsonError && (
            <span className="text-xs text-error flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {jsonError}
            </span>
          )}
        </div>
        <textarea
          value={responseJson}
          onChange={(e) => handleJsonChange(e.target.value)}
          rows={8}
          className={`w-full px-3 py-2.5 bg-dark-card border rounded-lg text-sm font-mono text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none ${
            jsonError ? 'border-error' : 'border-slate-600'
          }`}
          placeholder={`{
  "type": "user.ack",
  "data": {
    "originalType": "\${type}",
    "roundId": "\${round.id}",
    "refId": "\${data.messageId}",
    "timestamp": "\${timestamp}"
  }
}`}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <button
          onClick={onCancel}
          className="flex-1 py-2.5 px-4 border border-slate-600 hover:border-slate-500 text-slate-300 text-sm rounded-lg transition-colors"
        >
          取消
        </button>
        <button
          onClick={handleSave}
          disabled={!!jsonError}
          className="flex-1 py-2.5 px-4 bg-success hover:bg-success/80 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          {isNew ? '添加规则' : '保存修改'}
        </button>
      </div>
    </div>
  );
}

export function ResponseRulesPanel() {
  const { responseRules, addResponseRule, updateResponseRule, removeResponseRule } = useConnectionStore();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleAddRule = (rule: ResponseRule) => {
    addResponseRule(rule);
    setIsAdding(false);
  };

  const handleUpdateRule = (rule: ResponseRule) => {
    updateResponseRule(rule.id, rule);
    setEditingId(null);
  };

  const handleToggleRule = (id: string, enabled: boolean) => {
    updateResponseRule(id, { enabled });
  };

  const handleDuplicateRule = (rule: ResponseRule) => {
    const newRule: ResponseRule = {
      ...rule,
      id: `rule_${Date.now()}`,
      name: `${rule.name} (副本)`,
      conditionGroup: {
        ...rule.conditionGroup,
        id: `group_${Date.now()}`,
        conditions: rule.conditionGroup.conditions.map(c => ({
          ...c,
          id: `cond_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        })),
      },
    };
    addResponseRule(newRule);
  };

  // Sort rules by priority
  const sortedRules = [...responseRules].sort((a, b) => a.priority - b.priority);

  return (
    <div className="bg-dark-card rounded-lg p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <svg className="w-4 h-4 text-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            响应规则
            {responseRules.length > 0 && (
              <span className="px-2 py-0.5 bg-slate-700 rounded-full text-xs text-slate-300">
                {responseRules.length}
              </span>
            )}
          </h3>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="text-xs text-primary-light hover:text-primary transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded hover:bg-primary/10"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isAdding ? "M6 18L18 6M6 6l12 12" : "M12 4v16m8-8H4"} />
          </svg>
          {isAdding ? '取消' : '添加规则'}
        </button>
      </div>

      {/* Add/Edit Form */}
      {isAdding && (
        <RuleEditor
          rule={createDefaultResponseRule()}
          onSave={handleAddRule}
          onCancel={() => setIsAdding(false)}
          isNew
        />
      )}

      {/* Rules List */}
      <div className="space-y-3">
        {sortedRules.length === 0 && !isAdding ? (
          <div className="text-center py-10 text-sm text-slate-500">
            <svg className="w-14 h-14 mx-auto mb-3 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            暂无响应规则
            <p className="mt-2 text-xs">点击上方"添加规则"创建条件触发响应</p>
          </div>
        ) : (
          sortedRules.map((rule) => (
            <div key={rule.id}>
              {editingId === rule.id ? (
                <RuleEditor
                  rule={rule}
                  onSave={handleUpdateRule}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <div
                  className={`p-4 rounded-lg border transition-all ${
                    rule.enabled
                      ? 'bg-dark border-slate-700 hover:border-slate-600'
                      : 'bg-dark/50 border-slate-800 opacity-60'
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between gap-3 mb-3">
                    {/* Left: Toggle + Name */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        onClick={() => handleToggleRule(rule.id, !rule.enabled)}
                        className={`relative w-10 h-5.5 rounded-full transition-colors shrink-0 ${
                          rule.enabled ? 'bg-success' : 'bg-slate-600'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 bg-white rounded-full transition-transform shadow-sm ${
                            rule.enabled ? 'translate-x-5' : ''
                          }`}
                        />
                      </button>
                      
                      <div className="flex items-center gap-2 min-w-0 overflow-hidden">
                        <span 
                          className="text-sm font-medium text-slate-200 whitespace-nowrap overflow-hidden text-ellipsis"
                          title={rule.name || '未命名规则'}
                        >
                          {rule.name || '未命名规则'}
                        </span>
                        <span className="text-xs text-slate-500 shrink-0">
                          优先级 {rule.priority}
                        </span>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleDuplicateRule(rule)}
                        className="p-2 text-slate-500 hover:text-slate-300 hover:bg-slate-700 rounded transition-colors"
                        title="复制规则"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => setEditingId(rule.id)}
                        className="p-2 text-slate-500 hover:text-slate-300 hover:bg-slate-700 rounded transition-colors"
                        title="编辑规则"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => removeResponseRule(rule.id)}
                        className="p-2 text-slate-500 hover:text-error hover:bg-error/10 rounded transition-colors"
                        title="删除规则"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Conditions Preview */}
                  <div className="mb-3 p-2 bg-dark-card/50 rounded">
                    <div className="text-xs text-slate-500 mb-2">匹配条件:</div>
                    <div className="flex flex-wrap items-center gap-2">
                      {rule.conditionGroup.conditions.length === 0 ? (
                        <span className="px-2 py-1 bg-warning/20 text-warning rounded text-xs">
                          无条件匹配 (任意消息)
                        </span>
                      ) : (
                        <>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            rule.conditionGroup.logic === 'AND'
                              ? 'bg-primary/20 text-primary-light'
                              : 'bg-warning/20 text-warning'
                          }`}>
                            {rule.conditionGroup.logic === 'AND' ? '且 AND' : '或 OR'}
                          </span>
                          {rule.conditionGroup.conditions.map((cond) => (
                            <span key={cond.id} className="px-2 py-1 bg-slate-700/50 rounded text-xs text-slate-300 font-mono">
                              {cond.field || '?'} {cond.operator} {cond.value || '?'}
                            </span>
                          ))}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Response Template Preview */}
                  <div>
                    <div className="text-xs text-slate-500 mb-1">响应模板:</div>
                    <pre className="text-xs font-mono text-slate-400 bg-dark-card p-2 rounded overflow-x-auto max-h-24">
                      {JSON.stringify(rule.responseTemplate, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

import { ResponseCondition, ResponseConditionGroup, ResponseRule, WebSocketMessage } from '@/types';

/**
 * 获取嵌套字段值
 */
function getNestedValue(obj: unknown, path: string): unknown {
  const keys = path.split('.');
  let result: unknown = obj;
  
  for (const key of keys) {
    if (result === null || result === undefined) {
      return undefined;
    }
    if (typeof result === 'object') {
      result = (result as Record<string, unknown>)[key];
    } else {
      return undefined;
    }
  }
  
  return result;
}

/**
 * 字符串转数字（如果是数字字符串）
 */
function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const num = Number(value);
    return isNaN(num) ? null : num;
  }
  return null;
}

/**
 * 单个条件匹配
 */
function matchCondition(condition: ResponseCondition, message: WebSocketMessage): boolean {
  const { field, operator, value } = condition;
  const fieldValue = getNestedValue(message, field);
  
  switch (operator) {
    case 'exists':
      return fieldValue !== undefined;
    
    case 'not_exists':
      return fieldValue === undefined;
    
    case 'is_empty':
      if (fieldValue === undefined || fieldValue === null) return true;
      if (typeof fieldValue === 'string') return fieldValue === '';
      if (Array.isArray(fieldValue)) return fieldValue.length === 0;
      if (typeof fieldValue === 'object') return Object.keys(fieldValue as object).length === 0;
      return false;
    
    case 'is_not_empty':
      if (fieldValue === undefined || fieldValue === null) return false;
      if (typeof fieldValue === 'string') return fieldValue !== '';
      if (Array.isArray(fieldValue)) return fieldValue.length > 0;
      if (typeof fieldValue === 'object') return Object.keys(fieldValue as object).length > 0;
      return true;
    
    case 'equals':
      return String(fieldValue) === value;
    
    case 'not_equals':
      return String(fieldValue) !== value;
    
    case 'contains':
      return String(fieldValue).includes(value);
    
    case 'not_contains':
      return !String(fieldValue).includes(value);
    
    case 'starts_with':
      return String(fieldValue).startsWith(value);
    
    case 'ends_with':
      return String(fieldValue).endsWith(value);
    
    case 'regex':
      try {
        const regex = new RegExp(value);
        return regex.test(String(fieldValue));
      } catch {
        return false;
      }
    
    case 'in': {
      const values = value.split(',').map(v => v.trim());
      return values.includes(String(fieldValue));
    }
    
    case 'not_in': {
      const values = value.split(',').map(v => v.trim());
      return !values.includes(String(fieldValue));
    }
    
    case 'greater_than': {
      const numValue = toNumber(fieldValue);
      const compareValue = toNumber(value);
      if (numValue === null || compareValue === null) return false;
      return numValue > compareValue;
    }
    
    case 'less_than': {
      const numValue = toNumber(fieldValue);
      const compareValue = toNumber(value);
      if (numValue === null || compareValue === null) return false;
      return numValue < compareValue;
    }
    
    case 'greater_or_equal': {
      const numValue = toNumber(fieldValue);
      const compareValue = toNumber(value);
      if (numValue === null || compareValue === null) return false;
      return numValue >= compareValue;
    }
    
    case 'less_or_equal': {
      const numValue = toNumber(fieldValue);
      const compareValue = toNumber(value);
      if (numValue === null || compareValue === null) return false;
      return numValue <= compareValue;
    }
    
    default:
      return false;
  }
}

/**
 * 条件组匹配
 */
function matchConditionGroup(group: ResponseConditionGroup, message: WebSocketMessage): boolean {
  if (group.conditions.length === 0) return true;
  
  const results = group.conditions.map(cond => matchCondition(cond, message));
  
  if (group.logic === 'AND') {
    return results.every(r => r);
  } else {
    return results.some(r => r);
  }
}

/**
 * 匹配消息并返回匹配的规则
 */
export function findMatchingRule(
  message: WebSocketMessage,
  rules: ResponseRule[]
): ResponseRule | null {
  // 按优先级排序（数字越小优先级越高）
  const sortedRules = [...rules]
    .filter(r => r.enabled)
    .sort((a, b) => a.priority - b.priority);
  
  for (const rule of sortedRules) {
    if (matchConditionGroup(rule.conditionGroup, message)) {
      return rule;
    }
  }
  
  return null;
}

/**
 * 测试条件匹配（用于预览）
 */
export function testCondition(
  condition: ResponseCondition,
  testValue: unknown
): boolean {
  const mockMessage = { _test: testValue };
  return matchCondition({ ...condition, field: '_test' }, mockMessage as WebSocketMessage);
}

/**
 * 获取条件的友好描述
 */
export function getConditionDescription(condition: ResponseCondition): string {
  const { field, operator, value } = condition;
  
  const operatorLabels: Record<string, string> = {
    'equals': '=',
    'not_equals': '≠',
    'contains': '包含',
    'not_contains': '不包含',
    'starts_with': '开头是',
    'ends_with': '结尾是',
    'greater_than': '>',
    'less_than': '<',
    'greater_or_equal': '≥',
    'less_or_equal': '≤',
    'regex': '正则匹配',
    'in': '在列表',
    'not_in': '不在列表',
    'exists': '存在',
    'not_exists': '不存在',
    'is_empty': '为空',
    'is_not_empty': '不为空',
  };
  
  const label = operatorLabels[operator] || operator;
  const needsValue = !['exists', 'not_exists', 'is_empty', 'is_not_empty'].includes(operator);
  
  if (!needsValue) {
    return `${field || '(未设置字段)'} ${label}`;
  }
  
  return `${field || '(未设置字段)'} ${label} "${value || '(未设置值)'}"`;
}

/**
 * 获取条件组的描述
 */
export function getConditionGroupDescription(group: ResponseConditionGroup): string {
  if (group.conditions.length === 0) {
    return '无条件';
  }
  
  const descriptions = group.conditions.map(c => getConditionDescription(c));
  const logic = group.logic === 'AND' ? ' 且 ' : ' 或 ';
  
  return descriptions.join(logic);
}

/**
 * 创建默认条件
 */
export function createDefaultCondition(): ResponseCondition {
  return {
    id: `cond_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    field: '',
    operator: 'equals',
    value: '',
  };
}

/**
 * 创建默认条件组
 */
export function createDefaultConditionGroup(): ResponseConditionGroup {
  return {
    id: `group_${Date.now()}`,
    logic: 'AND',
    conditions: [createDefaultCondition()],
  };
}

/**
 * 创建默认响应规则
 */
export function createDefaultResponseRule(): ResponseRule {
  return {
    id: `rule_${Date.now()}`,
    name: '',
    enabled: true,
    priority: 100,
    conditionGroup: createDefaultConditionGroup(),
    responseTemplate: { type: '', data: {} },
  };
}

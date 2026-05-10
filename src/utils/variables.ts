import { MessageTemplate, WebSocketMessage } from '@/types';
import { useAuthStore } from '@/stores/authStore';

let seqCounter = 0;

// 轮次上下文接口
export interface RoundContext {
  id: string;              // 轮次ID
  count: number;           // 轮次编号（从1开始）
  timestamp: string;       // 轮次开始时间
  startMessage: WebSocketMessage | null;  // 触发轮次的原始消息
  parsedVariables: Record<string, unknown>;  // 从消息中解析的变量
}

// 生成UUID
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// 获取变量上下文
function buildVariableContext(
  context?: {
    receivedMessage?: Record<string, unknown>;
    parsedVariables?: Record<string, unknown>;
    round?: RoundContext;
    roundHistory?: RoundContext[];
  }
): Record<string, unknown> {
  const employeeId = useAuthStore.getState().employeeId;
  const variableContext: Record<string, unknown> = {};

  // 系统变量
  variableContext['timestamp'] = new Date().toISOString();
  variableContext['uuid'] = generateUUID();
  variableContext['seq'] = ++seqCounter;
  variableContext['employeeId'] = employeeId || '';

  // 轮次相关变量
  if (context?.round) {
    variableContext['round.id'] = context.round.id;
    variableContext['round.count'] = context.round.count;
    variableContext['round.timestamp'] = context.round.timestamp;
  }

  // 轮次计数
  if (context?.roundHistory) {
    variableContext['round.total'] = context.roundHistory.length;
  }

  // 从消息中解析的变量
  if (context?.parsedVariables) {
    for (const [key, value] of Object.entries(context.parsedVariables)) {
      variableContext[key] = value;
    }
  }

  // 完整消息引用
  if (context?.receivedMessage) {
    const msg = context.receivedMessage;
    
    for (const [key, value] of Object.entries(msg)) {
      if (typeof value !== 'object' && value !== undefined) {
        variableContext[key] = value;
      }
    }
    
    function flattenObject(obj: Record<string, unknown>, prefix: string = ''): void {
      for (const [key, value] of Object.entries(obj)) {
        const newKey = prefix ? `${prefix}.${key}` : key;
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          flattenObject(value as Record<string, unknown>, newKey);
        } else {
          variableContext[newKey] = value ?? null;
        }
      }
    }
    
    flattenObject(msg);
  }

  return variableContext;
}

// 解析 JSON 字符串并替换变量（核心逻辑）
export function replaceVariables(
  templateString: string,
  context?: {
    receivedMessage?: Record<string, unknown>;
    parsedVariables?: Record<string, unknown>;
    round?: RoundContext;
    roundHistory?: RoundContext[];  
  }
): unknown {
  const variableContext = buildVariableContext(context);

  // 存储占位符，使用特殊格式确保不会被再次匹配
  // 使用零宽空格和特殊标记组合
  const placeholders: Record<string, unknown> = {};
  let placeholderIndex = 0;

  // 第一步：先扫描所有带引号的变量 "${var}" 和不带引号的变量 ${var}
  // 收集所有变量引用，不实际替换
  const variableRefs: Array<{ match: string; varName: string; quoted: boolean }> = [];
  
  // 匹配带引号的变量
  const quotedRegex = /"\$\{([^}]+)\}"/g;
  let match;
  while ((match = quotedRegex.exec(templateString)) !== null) {
    variableRefs.push({ match: match[0], varName: match[1], quoted: true });
  }
  
  // 匹配不带引号的变量（在引号外）
  // 需要更智能的解析，这里用简化的方式
  const unquotedRegex = /(?<!"[^"]*)\$\{([^}]+)\}(?![^"]*")/g;
  while ((match = unquotedRegex.exec(templateString)) !== null) {
    // 检查这个位置是否已经被带引号的变量覆盖
    const alreadyCovered = variableRefs.some(
      ref => ref.match.includes(match![0]) && match!.index >= templateString.indexOf(ref.match)
    );
    if (!alreadyCovered) {
      variableRefs.push({ match: match[0], varName: match[1], quoted: false });
    }
  }

  // 第二步：按位置从后往前替换（避免位置变化问题）
  // 使用特殊占位符格式：\x00 占位符内容 \x00
  let result = templateString;
  for (const ref of variableRefs) {
    const varName = ref.varName;
    let value: unknown;
    
    // 获取变量值
    if (varName.includes('.')) {
      const parts = varName.split('.');
      value = variableContext;
      for (const part of parts) {
        if (value && typeof value === 'object') {
          value = (value as Record<string, unknown>)[part];
        } else {
          value = undefined;
          break;
        }
      }
    } else {
      value = variableContext[varName];
    }

    if (value === undefined || value === null) {
      continue;
    }

    // 生成占位符
    const ph = `\x00PH${placeholderIndex}\x00`;
    placeholders[ph] = { value, quoted: ref.quoted };
    
    // 替换（从后往前，确保位置正确）
    result = result.replace(ref.match, ph);
    placeholderIndex++;
  }

  // 第三步：恢复占位符
  for (const [ph, data] of Object.entries(placeholders)) {
    const { value, quoted } = data as { value: unknown; quoted: boolean };
    
    if (quoted) {
      // 带引号的变量：需要是字符串形式
      const escaped = String(value)
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t');
      result = result.replace(ph, `"${escaped}"`);
    } else {
      // 不带引号的变量：保持原始类型（数字、布尔等），字符串需要加引号
      if (typeof value === 'string') {
        const escaped = String(value)
          .replace(/\\/g, '\\\\')
          .replace(/"/g, '\\"')
          .replace(/\n/g, '\\n')
          .replace(/\r/g, '\\r')
          .replace(/\t/g, '\\t');
        result = result.replace(ph, `"${escaped}"`);
      } else {
        result = result.replace(ph, JSON.stringify(value));
      }
    }
  }

  // 第四步：解析最终的 JSON
  try {
    return JSON.parse(result);
  } catch (e) {
    console.error('Failed to parse JSON after variable replacement:', result);
    throw e;
  }
}

// 处理模板对象
export function replaceVariablesInObject(
  template: unknown,
  context?: {
    receivedMessage?: Record<string, unknown>;
    parsedVariables?: Record<string, unknown>;
    round?: RoundContext;
    roundHistory?: RoundContext[];
  }
): unknown {
  // 先转成 JSON 字符串，再替换变量，最后解析
  const templateString = JSON.stringify(template);
  return replaceVariables(templateString, context);
}

// 处理模板
export function processTemplate(
  template: MessageTemplate,
  context?: {
    receivedMessage?: Record<string, unknown>;
    parsedVariables?: Record<string, unknown>;
    round?: RoundContext;
    roundHistory?: RoundContext[];
  }
): string {
  const processed = replaceVariablesInObject(template, context);
  return JSON.stringify(processed);
}

// 从模板中提取可用的变量列表（用于模板编辑器显示）
export function extractVariables(content: unknown): Record<string, string> {
  const variables: Record<string, string> = {};

  function extract(obj: unknown, path: string = ''): void {
    if (typeof obj === 'string') {
      const matches = obj.matchAll(/\$\{(\w+)\}/g);
      for (const match of matches) {
        variables[match[0]] = `${path}${match[0]} (路径: ${path || '根'})`;
      }
    } else if (Array.isArray(obj)) {
      obj.forEach((item, index) => extract(item, `${path}[${index}]`));
    } else if (obj && typeof obj === 'object') {
      for (const [key, value] of Object.entries(obj)) {
        extract(value, path ? `${path}.${key}` : key);
      }
    }
  }

  extract(content);
  return variables;
}

// 从消息中提取可用的变量列表（用于响应规则）
export function extractAvailableVariables(message: Record<string, unknown>): Record<string, string> {
  const variables: Record<string, string> = {};
  
  function flattenAndCollect(obj: unknown, path: string = ''): void {
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
        const currentPath = path ? `${path}.${key}` : key;
        
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          flattenAndCollect(value, currentPath);
        } else {
          variables[currentPath] = String(value ?? '');
        }
      }
    }
  }
  
  flattenAndCollect(message);
  
  // 添加常用快捷变量
  if (message.type !== undefined) {
    variables['type'] = String(message.type);
  }
  
  return variables;
}

// 重置序列计数器
export function resetSequence(): void {
  seqCounter = 0;
}

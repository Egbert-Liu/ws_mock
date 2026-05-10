export interface AuthData {
  employeeId: string;
  loginTime: string;
}

export interface ConnectionConfig {
  wsUrl: string;
  timeout: number;
  authToken: string;
}

export interface HeartbeatConfig {
  enabled: boolean;
  interval: number;
  content: string;
}

export interface MessageTemplate {
  type: string;
  data: Record<string, unknown>;
}

// ==================== 响应规则 - 条件判断 ====================

// 条件操作符
export type ConditionOperator =
  | 'equals'           // 等于
  | 'not_equals'       // 不等于
  | 'contains'         // 包含
  | 'not_contains'     // 不包含
  | 'starts_with'      // 开头是
  | 'ends_with'        // 结尾是
  | 'greater_than'     // 大于
  | 'less_than'        // 小于
  | 'greater_or_equal' // 大于等于
  | 'less_or_equal'    // 小于等于
  | 'regex'            // 正则匹配
  | 'in'               // 在列表中
  | 'not_in'           // 不在列表中
  | 'exists'           // 字段存在
  | 'not_exists'       // 字段不存在
  | 'is_empty'         // 为空
  | 'is_not_empty';    // 不为空

// 条件组合逻辑
export type ConditionLogic = 'AND' | 'OR';

// 单个条件
export interface ResponseCondition {
  id: string;
  field: string;           // 要检查的字段路径，如 "data.status" 或 "type"
  operator: ConditionOperator;
  value: string;            // 比较值（多个值用逗号分隔）
}

// 条件组
export interface ResponseConditionGroup {
  id: string;
  logic: ConditionLogic;
  conditions: ResponseCondition[];
}

// 响应规则
export interface ResponseRule {
  id: string;
  name: string;             // 规则名称
  enabled: boolean;
  priority: number;         // 优先级（数字越小优先级越高）
  conditionGroup: ResponseConditionGroup;
  responseTemplate: MessageTemplate;
}

// =========================================================

export interface TestCase {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  config: ConnectionConfig & {
    heartbeat: HeartbeatConfig;
  };
  messageTemplate: MessageTemplate;
  responseRules: ResponseRule[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  direction: 'send' | 'receive';
  type: 'message' | 'heartbeat' | 'error' | 'system';
  content: unknown;
  raw: string;
}

export interface WebSocketMessage {
  type?: string;
  event?: string;
  data?: unknown;
  [key: string]: unknown;
}

// 轮次上下文 - 用于追踪对话轮次和解析变量
export interface RoundContext {
  id: string;              // 轮次ID
  count: number;           // 轮次编号（从1开始）
  timestamp: string;       // 轮次开始时间
  startMessage: WebSocketMessage | null;  // 触发轮次的原始消息
  parsedVariables: Record<string, unknown>;  // 从消息中解析的变量
}

// 操作符配置
export interface OperatorConfig {
  value: ConditionOperator;
  label: string;
  labelEn: string;
  hasValue: boolean;
  category: 'comparison' | 'string' | 'existence';
}

export const CONDITION_OPERATORS: OperatorConfig[] = [
  // 比较操作符
  { value: 'equals', label: '等于', labelEn: 'equals', hasValue: true, category: 'comparison' },
  { value: 'not_equals', label: '不等于', labelEn: 'not equals', hasValue: true, category: 'comparison' },
  { value: 'greater_than', label: '大于', labelEn: 'greater than', hasValue: true, category: 'comparison' },
  { value: 'less_than', label: '小于', labelEn: 'less than', hasValue: true, category: 'comparison' },
  { value: 'greater_or_equal', label: '大于等于', labelEn: '>=', hasValue: true, category: 'comparison' },
  { value: 'less_or_equal', label: '小于等于', labelEn: '<=', hasValue: true, category: 'comparison' },
  
  // 字符串操作符
  { value: 'contains', label: '包含', labelEn: 'contains', hasValue: true, category: 'string' },
  { value: 'not_contains', label: '不包含', labelEn: 'not contains', hasValue: true, category: 'string' },
  { value: 'starts_with', label: '开头是', labelEn: 'starts with', hasValue: true, category: 'string' },
  { value: 'ends_with', label: '结尾是', labelEn: 'ends with', hasValue: true, category: 'string' },
  { value: 'regex', label: '正则匹配', labelEn: 'regex', hasValue: true, category: 'string' },
  { value: 'in', label: '在列表中', labelEn: 'in', hasValue: true, category: 'string' },
  { value: 'not_in', label: '不在列表中', labelEn: 'not in', hasValue: true, category: 'string' },
  
  // 存在性操作符
  { value: 'exists', label: '存在', labelEn: 'exists', hasValue: false, category: 'existence' },
  { value: 'not_exists', label: '不存在', labelEn: 'not exists', hasValue: false, category: 'existence' },
  { value: 'is_empty', label: '为空', labelEn: 'is empty', hasValue: false, category: 'existence' },
  { value: 'is_not_empty', label: '不为空', labelEn: 'is not empty', hasValue: false, category: 'existence' },
];

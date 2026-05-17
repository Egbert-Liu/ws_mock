export interface ApiResponse<T> {
  code: number;
  msg: string;
  data: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserInfo {
  id: number;
  username: string;
  email: string | null;
  role_id: number;
  is_active: boolean;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface ConnectionInfo {
  id: number;
  name: string;
  ws_url: string;
  headers: Record<string, string> | null;
  auth_type: string;
  auth_config: Record<string, unknown> | null;
  timeout: number;
  reconnect: boolean;
  reconnect_interval: number;
  max_reconnect: number;
}

export interface ConnectionCreate {
  name: string;
  ws_url: string;
  headers?: Record<string, string>;
  auth_type?: string;
  auth_config?: Record<string, unknown>;
  timeout?: number;
  reconnect?: boolean;
  reconnect_interval?: number;
  max_reconnect?: number;
}

export interface TemplateInfo {
  id: number;
  name: string;
  content: string;
  category: string;
  description: string | null;
  variables: string[] | null;
}

export interface TemplateCreate {
  name: string;
  content: string;
  category?: string;
  description?: string;
  variables?: string[];
}

export interface RuleInfo {
  id: number;
  name: string;
  match_type: string;
  match_pattern: string;
  response_type: string;
  response_ref_id: number | null;
  priority: number;
  enabled: boolean;
  connection_id: number | null;
}

export interface RuleCreate {
  name: string;
  match_type: string;
  match_pattern: string;
  response_type?: string;
  response_ref_id?: number | null;
  priority?: number;
  enabled?: boolean;
  connection_id?: number | null;
}

export interface TestStep {
  type: string;
  template_id?: number | null;
  content?: string | null;
  wait_ms?: number | null;
  assert_rule?: string | null;
  assert_value?: string | null;
}

export interface CaseInfo {
  id: number;
  name: string;
  description: string | null;
  connection_id: number | null;
  steps: TestStep[];
  variables: Record<string, unknown> | null;
}

export interface CaseCreate {
  name: string;
  description?: string;
  connection_id?: number | null;
  steps: TestStep[];
  variables?: Record<string, unknown>;
}

export interface StrategyInfo {
  id: number;
  name: string;
  script: string;
  description: string | null;
}

export interface StrategyCreate {
  name: string;
  script: string;
  description?: string;
}

export interface VariableInfo {
  id: number;
  name: string;
  value: string;
  description: string | null;
}

export interface VariableCreate {
  name: string;
  value: string;
  description?: string;
}

export type WsStatus = 'connected' | 'disconnected' | 'connecting';

export interface MessageLog {
  id: string;
  type: 'send' | 'receive' | 'system' | 'error';
  content: string;
  timestamp: number;
  connection_id?: number;
}

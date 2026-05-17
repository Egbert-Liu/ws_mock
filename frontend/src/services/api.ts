import axios from 'axios';
import type {
  ApiResponse,
  LoginRequest,
  TokenResponse,
  UserInfo,
  ConnectionInfo,
  ConnectionCreate,
  TemplateInfo,
  TemplateCreate,
  RuleInfo,
  RuleCreate,
  CaseInfo,
  CaseCreate,
  StrategyInfo,
  StrategyCreate,
  VariableInfo,
  VariableCreate,
} from '../types';

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken && !error.config._retry) {
        error.config._retry = true;
        try {
          const res = await axios.post('/api/v1/auth/refresh', {
            refresh_token: refreshToken,
          });
          const { access_token, refresh_token } = res.data.data || res.data;
          localStorage.setItem('access_token', access_token);
          localStorage.setItem('refresh_token', refresh_token);
          error.config.headers.Authorization = `Bearer ${access_token}`;
          return api(error.config);
        } catch {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          window.location.href = '/login';
        }
      } else {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (data: LoginRequest) =>
    api.post<ApiResponse<TokenResponse>>('/auth/login', data),
  refresh: (refresh_token: string) =>
    api.post<ApiResponse<TokenResponse>>('/auth/refresh', { refresh_token }),
};

export const userApi = {
  getMe: () => api.get<ApiResponse<UserInfo>>('/users/me'),
  list: () => api.get<ApiResponse<UserInfo[]>>('/users'),
  create: (data: { username: string; password: string; email?: string; role_id?: number }) =>
    api.post<ApiResponse<UserInfo>>('/users', data),
  update: (id: number, data: { email?: string; role_id?: number; is_active?: boolean }) =>
    api.put<ApiResponse<UserInfo>>(`/users/${id}`, data),
  delete: (id: number) => api.delete(`/users/${id}`),
};

export const connectionApi = {
  list: () => api.get<ApiResponse<ConnectionInfo[]>>('/connections'),
  get: (id: number) => api.get<ApiResponse<ConnectionInfo>>(`/connections/${id}`),
  create: (data: ConnectionCreate) =>
    api.post<ApiResponse<ConnectionInfo>>('/connections', data),
  update: (id: number, data: Partial<ConnectionCreate>) =>
    api.put<ApiResponse<ConnectionInfo>>(`/connections/${id}`, data),
  delete: (id: number) => api.delete(`/connections/${id}`),
};

export const templateApi = {
  list: () => api.get<ApiResponse<TemplateInfo[]>>('/templates'),
  get: (id: number) => api.get<ApiResponse<TemplateInfo>>(`/templates/${id}`),
  create: (data: TemplateCreate) =>
    api.post<ApiResponse<TemplateInfo>>('/templates', data),
  update: (id: number, data: Partial<TemplateCreate>) =>
    api.put<ApiResponse<TemplateInfo>>(`/templates/${id}`, data),
  delete: (id: number) => api.delete(`/templates/${id}`),
};

export const ruleApi = {
  list: () => api.get<ApiResponse<RuleInfo[]>>('/rules'),
  get: (id: number) => api.get<ApiResponse<RuleInfo>>(`/rules/${id}`),
  create: (data: RuleCreate) =>
    api.post<ApiResponse<RuleInfo>>('/rules', data),
  update: (id: number, data: Partial<RuleCreate>) =>
    api.put<ApiResponse<RuleInfo>>(`/rules/${id}`, data),
  delete: (id: number) => api.delete(`/rules/${id}`),
};

export const caseApi = {
  list: () => api.get<ApiResponse<CaseInfo[]>>('/cases'),
  get: (id: number) => api.get<ApiResponse<CaseInfo>>(`/cases/${id}`),
  create: (data: CaseCreate) =>
    api.post<ApiResponse<CaseInfo>>('/cases', data),
  update: (id: number, data: Partial<CaseCreate>) =>
    api.put<ApiResponse<CaseInfo>>(`/cases/${id}`, data),
  delete: (id: number) => api.delete(`/cases/${id}`),
  execute: (id: number) => api.post(`/cases/${id}/execute`),
};

export const strategyApi = {
  list: () => api.get<ApiResponse<StrategyInfo[]>>('/strategies'),
  get: (id: number) => api.get<ApiResponse<StrategyInfo>>(`/strategies/${id}`),
  create: (data: StrategyCreate) =>
    api.post<ApiResponse<StrategyInfo>>('/strategies', data),
  update: (id: number, data: Partial<StrategyCreate>) =>
    api.put<ApiResponse<StrategyInfo>>(`/strategies/${id}`, data),
  delete: (id: number) => api.delete(`/strategies/${id}`),
};

export const variableApi = {
  list: () => api.get<ApiResponse<VariableInfo[]>>('/variables'),
  create: (data: VariableCreate) =>
    api.post<ApiResponse<VariableInfo>>('/variables', data),
  update: (id: number, data: { value?: string; description?: string }) =>
    api.put<ApiResponse<VariableInfo>>(`/variables/${id}`, data),
  delete: (id: number) => api.delete(`/variables/${id}`),
};

export default api;

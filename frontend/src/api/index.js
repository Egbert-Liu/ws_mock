import axios from 'axios'
import { getToken } from '../utils/storage'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30000,
})

// 请求日志拦截器
api.interceptors.request.use(
  (config) => {
    console.log(`[API Request] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`)
    console.log('[API Request] Headers:', config.headers)
    console.log('[API Request] Data:', config.data)
    const token = getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    console.error('[API Request Error]', error)
    return Promise.reject(error)
  }
)

// 响应日志拦截器
api.interceptors.response.use(
  (response) => {
    console.log(`[API Response] ${response.status} ${response.config.url}`)
    console.log('[API Response] Data:', response.data)
    // 如果响应是数组，包装成标准分页格式
    if (Array.isArray(response.data)) {
      return { data: response.data, total: response.data.length }
    }
    return response.data
  },
  (error) => {
    console.error('[API Response Error]', {
      url: error.config?.url,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message
    })
    // 处理 Pydantic 验证错误数组
    const detail = error.response?.data?.detail
    if (Array.isArray(detail)) {
      const messages = detail.map(err => err.msg || JSON.stringify(err)).join('; ')
      return Promise.reject(new Error(messages))
    }
    const message = detail || error.response?.data?.message || error.message || '请求失败'
    return Promise.reject(new Error(message))
  }
)

export default api

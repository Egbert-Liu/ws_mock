import api from './index'

export const getLogs = (params) => api.get('/logs', { params })

export const clearLogs = (connectionId) => api.delete(`/logs/clear`, { data: { connection_id: connectionId } })

export const exportLogs = (params) => api.get('/logs/export', { params, responseType: 'blob' })

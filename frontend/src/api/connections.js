import api from './index'

export const getConnections = (params) => api.get('/connections', { params })

export const getConnection = (id) => api.get(`/connections/${id}`)

export const createConnection = (data) => api.post('/connections', data)

export const updateConnection = (id, data) => api.put(`/connections/${id}`, data)

export const deleteConnection = (id) => api.delete(`/connections/${id}`)

export const getLogs = (params) => api.get('/connections/logs', { params })

export const exportLogs = (params) => api.get('/connections/logs/export', { params, responseType: 'blob' })

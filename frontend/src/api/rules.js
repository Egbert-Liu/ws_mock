import api from './index'

export const getRules = (params) => api.get('/rules', { params })

export const getRule = (id) => api.get(`/rules/${id}`)

export const createRule = (data) => api.post('/rules', data)

export const updateRule = (id, data) => api.put(`/rules/${id}`, data)

export const deleteRule = (id) => api.delete(`/rules/${id}`)

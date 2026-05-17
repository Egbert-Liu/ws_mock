import api from './index'

export const getToolResponses = (params) => api.get('/tool-responses', { params })

export const getToolResponse = (id) => api.get(`/tool-responses/${id}`)

export const createToolResponse = (data) => api.post('/tool-responses', data)

export const updateToolResponse = (id, data) => api.put(`/tool-responses/${id}`, data)

export const deleteToolResponse = (id) => api.delete(`/tool-responses/${id}`)

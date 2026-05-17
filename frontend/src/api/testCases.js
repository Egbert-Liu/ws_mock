import api from './index'

export const getTestCases = (params) => api.get('/test-cases', { params })

export const getTestCase = (id) => api.get(`/test-cases/${id}`)

export const createTestCase = (data) => api.post('/test-cases', data)

export const updateTestCase = (id, data) => api.put(`/test-cases/${id}`, data)

export const deleteTestCase = (id) => api.delete(`/test-cases/${id}`)

export const runTestCase = (id) => api.post(`/test-cases/${id}/test`)

export const batchRunTestCases = (ids) => api.post('/test-cases/batch-test', { ids })

export const getModules = () => api.get('/test-cases/modules')

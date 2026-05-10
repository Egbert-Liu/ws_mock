const API_BASE = '/api'

async function request(url, options = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: '请求失败' }))
    throw new Error(err.message || '请求失败')
  }
  return res.json()
}

export const caseApi = {
  list: (employeeId) => request(`/cases?employeeId=${employeeId}`),
  get: (id) => request(`/cases/${id}`),
  create: (data) => request('/cases', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/cases/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/cases/${id}`, { method: 'DELETE' }),
  import: (employeeId, cases) => request('/cases/import', { method: 'POST', body: JSON.stringify({ employeeId, cases }) }),
  export: (employeeId, caseIds = []) => request('/cases/export', { method: 'POST', body: JSON.stringify({ employeeId, caseIds }) }),
}

export const logApi = {
  list: (employeeId) => request(`/logs?employeeId=${employeeId}`),
  save: (data) => request('/logs', { method: 'POST', body: JSON.stringify(data) }),
  clear: (employeeId) => request(`/logs?employeeId=${employeeId}`, { method: 'DELETE' }),
}

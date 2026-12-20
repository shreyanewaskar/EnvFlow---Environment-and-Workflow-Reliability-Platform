import api from './api.js'

export async function listAlertProjects(ownerId) {
  const { data } = await api.get('/projects', { params: { ownerId, page: 1, limit: 100 } })
  return data.data || []
}

export async function listAlerts(projectId) {
  const { data } = await api.get(`/projects/${projectId}/alerts`, { params: { page: 1, limit: 100 } })
  return data.data || []
}

export async function resolveAlert(alertId) {
  const { data } = await api.patch(`/alerts/${alertId}/resolve`)
  return data.data
}
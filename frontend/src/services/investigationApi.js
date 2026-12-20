import api from './api.js'

export async function analyzeProject(projectId) {
  const { data } = await api.post(`/projects/${projectId}/investigations/analyze`)
  return data.data
}

export async function listInvestigations(projectId) {
  const { data } = await api.get(`/projects/${projectId}/investigations`, { params: { page: 1, limit: 100 } })
  return data.data || []
}

export async function listInvestigationProjects(ownerId) {
  const { data } = await api.get('/projects', { params: { ownerId, page: 1, limit: 100 } })
  return data.data || []
}
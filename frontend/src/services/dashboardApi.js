import api from './api.js'

export async function fetchProjects(ownerId) {
  const { data } = await api.get('/projects', {
    params: { ownerId, page: 1, limit: 100 },
  })
  return data
}

export async function fetchProjectDashboard(projectId) {
  const { data } = await api.get(`/projects/${projectId}/dashboard`)
  return data.data
}
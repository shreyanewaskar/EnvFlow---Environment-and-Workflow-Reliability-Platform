import api from './api.js'

export async function listProjects(ownerId) {
  const { data } = await api.get('/projects', { params: { ownerId, page: 1, limit: 100 } })
  return data
}

export async function createProject(project) {
  const { data } = await api.post('/projects', project)
  return data.data
}

export async function updateProject(projectId, changes) {
  const { data } = await api.put(`/projects/${projectId}`, changes)
  return data.data
}

export async function deleteProject(projectId) {
  const { data } = await api.delete(`/projects/${projectId}`)
  return data.data
}

export async function getProject(projectId) {
  const { data } = await api.get(`/projects/${projectId}`)
  return data.data
}
import api from './api.js'

export async function listWorkspaceProjects(ownerId) {
  const { data } = await api.get('/projects', { params: { ownerId, page: 1, limit: 100 } })
  return data.data || []
}

export async function listEnvironments(projectId) {
  const { data } = await api.get(`/projects/${projectId}/environments`, { params: { page: 1, limit: 100 } })
  return data.data || []
}

export async function createEnvironment(projectId, environment) {
  const { data } = await api.post(`/projects/${projectId}/environments`, environment)
  return data.data
}

export async function uploadSnapshot(environmentId, file) {
  const body = new FormData()
  body.append('file', file)
  const { data } = await api.post(`/environments/${environmentId}/config-snapshots`, body)
  return data.data
}

export async function createComparison(projectId, sourceEnvironmentId, targetEnvironmentId) {
  const { data } = await api.post(`/projects/${projectId}/config-comparisons`, { sourceEnvironmentId, targetEnvironmentId })
  return data.data
}

export async function listComparisons(projectId) {
  const { data } = await api.get(`/projects/${projectId}/config-comparisons`, { params: { page: 1, limit: 100 } })
  return data.data || []
}

export async function listSnapshots(environmentId) {
  const { data } = await api.get(`/environments/${environmentId}/config-snapshots`, { params: { page: 1, limit: 100 } })
  return data.data || []
}
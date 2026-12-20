import api from './api.js'

export async function listExecutionProjects(ownerId) {
  const { data } = await api.get('/projects', { params: { ownerId, page: 1, limit: 100 } })
  return data.data || []
}

export async function listExecutions(projectId) {
  const { data } = await api.get(`/projects/${projectId}/executions`, { params: { page: 1, limit: 100 } })
  return data.data || []
}

export async function getExecution(executionId) {
  const { data } = await api.get(`/executions/${executionId}`)
  return data.data
}
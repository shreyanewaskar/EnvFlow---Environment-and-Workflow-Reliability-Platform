import api from './api.js'

export async function listWorkflowProjects(ownerId) {
  const { data } = await api.get('/projects', { params: { ownerId, page: 1, limit: 100 } })
  return data.data || []
}

export async function listWorkflows(projectId, latestOnly = true) {
  const { data } = await api.get(`/projects/${projectId}/workflows`, { params: { page: 1, limit: 100, latestOnly } })
  return data.data || []
}

export async function createWorkflow(projectId, workflow) {
  const { data } = await api.post(`/projects/${projectId}/workflows`, workflow)
  return data.data
}

export async function updateWorkflow(workflowId, workflow) {
  const { data } = await api.put(`/workflows/${workflowId}`, workflow)
  return data.data
}

export async function deleteWorkflow(workflowId) {
  const { data } = await api.delete(`/workflows/${workflowId}`)
  return data.data
}

export async function startExecution(workflowId) {
  const { data } = await api.post(`/workflows/${workflowId}/executions`)
  return data.data
}
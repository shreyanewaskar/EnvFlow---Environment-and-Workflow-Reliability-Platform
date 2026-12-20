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

export async function fetchWorkspaceEnvironmentCount(projectIds) {
  const results = await Promise.all(projectIds.map(async (projectId) => {
    const { data } = await api.get(`/projects/${projectId}/environments`, {
      params: { page: 1, limit: 100 },
    })
    return data.pagination?.total ?? data.data?.length ?? 0
  }))
  return results.reduce((total, count) => total + count, 0)
}
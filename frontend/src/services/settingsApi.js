import api from './api.js'

export async function listSettingsProjects(ownerId) {
  const { data } = await api.get('/projects', { params: { ownerId, page: 1, limit: 100 } })
  return data.data || []
}

export function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
}
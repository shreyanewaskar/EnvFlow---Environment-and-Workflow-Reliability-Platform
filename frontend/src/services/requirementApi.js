import api from './api.js'

const result = (response) => response.data.data

export async function listRequirementProjects(ownerId) {
  const { data } = await api.get('/projects', { params: { ownerId, page: 1, limit: 100 } })
  return data.data || []
}

export async function fetchRequirementAnalysis(projectId) {
  return result(await api.get(`/projects/${projectId}/requirements/analysis`))
}

export async function listRequirements(projectId, params = {}) {
  const { data } = await api.get(`/projects/${projectId}/requirements`, { params: { page: 1, limit: 100, ...params } })
  return data.data || []
}

export async function createRequirement(projectId, values) { return result(await api.post(`/projects/${projectId}/requirements`, values)) }
export async function updateRequirement(id, values) { return result(await api.put(`/requirements/${id}`, values)) }
export async function deleteRequirement(id) { return result(await api.delete(`/requirements/${id}`)) }

export async function listFeatures(projectId) {
  const { data } = await api.get(`/projects/${projectId}/features`, { params: { page: 1, limit: 100 } })
  return data.data || []
}
export async function createFeature(projectId, values) { return result(await api.post(`/projects/${projectId}/features`, values)) }
export async function updateFeature(id, values) { return result(await api.put(`/features/${id}`, values)) }
export async function deleteFeature(id) { return result(await api.delete(`/features/${id}`)) }
export async function mapRequirementFeatures(id, featureIds) { return result(await api.put(`/requirements/${id}/features`, { featureIds })) }

export async function listTestCases(projectId) {
  const { data } = await api.get(`/projects/${projectId}/test-cases`, { params: { page: 1, limit: 100 } })
  return data.data || []
}
export async function createTestCase(projectId, values) { return result(await api.post(`/projects/${projectId}/test-cases`, values)) }
export async function updateTestCase(id, values) { return result(await api.put(`/test-cases/${id}`, values)) }
export async function deleteTestCase(id) { return result(await api.delete(`/test-cases/${id}`)) }
export async function mapRequirementTestCases(id, testCaseIds) { return result(await api.put(`/requirements/${id}/test-cases`, { testCaseIds })) }
export async function recordTestExecution(id, values) { return result(await api.post(`/test-cases/${id}/executions`, values)) }
export async function listTestExecutions(id) {
  const { data } = await api.get(`/test-cases/${id}/executions`, { params: { page: 1, limit: 100 } })
  return data.data || []
}
export async function verifyRequirement(id, values) { return result(await api.post(`/requirements/${id}/verify`, values)) }
export async function downloadRequirementReport(projectId) {
  const response = await api.get(`/projects/${projectId}/requirements/report.csv`, { responseType: 'blob' })
  return response.data
}

import * as requirements from '../services/requirementService.js'
import { buildRequirementReport, requirementReportToCsv } from '../services/requirementReportService.js'

export const createRequirement = async (request, response) => response.status(201).json({ data: await requirements.createRequirement(request.params.projectId, request.body) })
export const listRequirements = async (request, response) => response.json(await requirements.listRequirements(request.params.projectId, request.validated.query))
export const getRequirement = async (request, response) => response.json({ data: await requirements.getRequirementById(request.params.requirementId) })
export const updateRequirement = async (request, response) => response.json({ data: await requirements.updateRequirement(request.params.requirementId, request.body) })
export const deleteRequirement = async (request, response) => {
  await requirements.deleteRequirement(request.params.requirementId)
  response.json({ data: { message: 'Requirement deleted.' } })
}

export const createFeature = async (request, response) => response.status(201).json({ data: await requirements.createFeature(request.params.projectId, request.body) })
export const listFeatures = async (request, response) => response.json(await requirements.listFeatures(request.params.projectId, request.validated.query))
export const getFeature = async (request, response) => response.json({ data: await requirements.getFeatureById(request.params.featureId) })
export const updateFeature = async (request, response) => response.json({ data: await requirements.updateFeature(request.params.featureId, request.body) })
export const deleteFeature = async (request, response) => {
  await requirements.deleteFeature(request.params.featureId)
  response.json({ data: { message: 'Feature deleted.' } })
}

export const mapFeatures = async (request, response) => response.json({ data: await requirements.mapRequirementFeatures(request.params.requirementId, request.body.featureIds) })
export const listRequirementFeatures = async (request, response) => response.json({ data: await requirements.listRequirementFeatures(request.params.requirementId) })
export const mapTestCases = async (request, response) => response.json({ data: await requirements.mapRequirementTestCases(request.params.requirementId, request.body.testCaseIds) })
export const listRequirementTestCases = async (request, response) => response.json({ data: await requirements.listRequirementTestCases(request.params.requirementId) })

export const createTestCase = async (request, response) => response.status(201).json({ data: await requirements.createTestCase(request.params.projectId, request.body) })
export const listTestCases = async (request, response) => response.json(await requirements.listTestCases(request.params.projectId, request.validated.query))
export const getTestCase = async (request, response) => response.json({ data: await requirements.getTestCaseById(request.params.testCaseId) })
export const updateTestCase = async (request, response) => response.json({ data: await requirements.updateTestCase(request.params.testCaseId, request.body) })
export const deleteTestCase = async (request, response) => {
  await requirements.deleteTestCase(request.params.testCaseId)
  response.json({ data: { message: 'Test case deleted.' } })
}
export const recordTestExecution = async (request, response) => response.status(201).json({ data: await requirements.recordTestExecution(request.params.testCaseId, request.body, request.user.id) })
export const listTestExecutions = async (request, response) => response.json(await requirements.listTestExecutions(request.params.testCaseId, request.validated.query))
export const verifyRequirement = async (request, response) => response.json({ data: await requirements.verifyRequirement(request.params.requirementId, request.body, request.user.id) })
export const getProjectRequirementAnalysis = async (request, response) => response.json({ data: await requirements.getProjectRequirementAnalysis(request.params.projectId) })
export const getProjectRequirementReport = async (request, response) => response.json({ data: await buildRequirementReport(request.params.projectId) })
export const downloadProjectRequirementReport = async (request, response) => {
  const report = await buildRequirementReport(request.params.projectId)
  response
    .type('text/csv')
    .attachment('envflow-requirement-coverage.csv')
    .send(requirementReportToCsv(report))
}

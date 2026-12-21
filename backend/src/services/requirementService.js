import Feature from '../models/Feature.js'
import Project from '../models/Project.js'
import Requirement from '../models/Requirement.js'
import TestCase from '../models/TestCase.js'
import TestExecution from '../models/TestExecution.js'
import { analyzeRequirements } from './requirementAnalysisService.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'

const missing = (resource) => new ApiError(404, `${resource.toUpperCase()}_NOT_FOUND`, `${resource} was not found.`)

async function requireProject(projectId) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
}

async function getRequirement(requirementId) {
  const requirement = await Requirement.findById(requirementId)
  if (!requirement) throw missing('Requirement')
  return requirement
}

async function getFeature(featureId) {
  const feature = await Feature.findById(featureId)
  if (!feature) throw missing('Feature')
  return feature
}

async function getTestCase(testCaseId) {
  const testCase = await TestCase.findById(testCaseId)
  if (!testCase) throw missing('Test case')
  return testCase
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function sameIds(left, right) {
  return left.length === right.length && left.every((id, index) => String(id) === String(right[index]))
}

async function invalidateRequirements(requirements) {
  for (const requirement of requirements) {
    if (requirement.verificationEvidence) {
      requirement.verificationEvidence = null
      if (requirement.implementationStatus === 'VERIFIED') requirement.implementationStatus = 'IMPLEMENTED'
    }
    await requirement.save()
  }
}

export async function createRequirement(projectId, data) {
  await requireProject(projectId)
  return Requirement.create({ ...data, projectId })
}

export async function listRequirements(projectId, query) {
  await requireProject(projectId)
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  if (query.status) filter.implementationStatus = query.status
  if (query.priority) filter.priority = query.priority
  if (query.search) {
    const term = new RegExp(escapeRegex(query.search), 'i')
    filter.$or = [{ requirementCode: term }, { title: term }, { description: term }]
  }
  if (query.finding) {
    const analysis = await getProjectRequirementAnalysis(projectId)
    const target = query.finding === 'partial'
      ? analysis.groups.partiallyCovered
      : query.finding === 'covered' || query.finding === 'uncovered'
        ? analysis.groups[query.finding]
        : analysis.findings[query.finding]
    filter._id = { $in: (target || []).map(({ requirementId }) => requirementId) }
  }
  const [data, total] = await Promise.all([
    Requirement.find(filter).populate('featureIds').populate('testCaseIds').sort({ requirementCode: 1 }).skip(skip).limit(limit),
    Requirement.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

export async function getRequirementById(requirementId) {
  const requirement = await Requirement.findById(requirementId).populate('featureIds').populate('testCaseIds')
  if (!requirement) throw missing('Requirement')
  return requirement
}

export async function updateRequirement(requirementId, changes) {
  const requirement = await getRequirement(requirementId)
  const contentChanged = ['requirementCode', 'title', 'description'].some((field) => changes[field] !== undefined && changes[field] !== requirement[field])
  Object.assign(requirement, changes)
  if ((changes.implementationStatus && changes.implementationStatus !== 'VERIFIED') || contentChanged) {
    requirement.verificationEvidence = null
    if (requirement.implementationStatus === 'VERIFIED') requirement.implementationStatus = 'IMPLEMENTED'
  }
  await requirement.save()
  return requirement
}

export async function deleteRequirement(requirementId) {
  const requirement = await getRequirement(requirementId)
  await requirement.deleteOne()
}

export async function createFeature(projectId, data) {
  await requireProject(projectId)
  return Feature.create({ ...data, projectId })
}

export async function listFeatures(projectId, query) {
  await requireProject(projectId)
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  if (query.search) {
    const term = new RegExp(escapeRegex(query.search), 'i')
    filter.$or = [{ name: term }, { module: term }, { description: term }]
  }
  const [data, total] = await Promise.all([
    Feature.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Feature.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

export async function getFeatureById(featureId) {
  const feature = await getFeature(featureId)
  const requirements = await Requirement.find({ projectId: feature.projectId, featureIds: feature._id }).select('_id requirementCode title implementationStatus')
  return { ...feature.toObject(), requirements }
}

export async function updateFeature(featureId, changes) {
  const feature = await getFeature(featureId)
  Object.assign(feature, changes)
  await feature.save()
  const affected = await Requirement.find({ projectId: feature.projectId, featureIds: feature._id })
  await invalidateRequirements(affected)
  return feature
}

export async function deleteFeature(featureId) {
  const feature = await getFeature(featureId)
  const affected = await Requirement.find({ projectId: feature.projectId, featureIds: feature._id })
  for (const requirement of affected) {
    requirement.featureIds = requirement.featureIds.filter((id) => String(id) !== String(feature._id))
  }
  await invalidateRequirements(affected)
  await feature.deleteOne()
}

async function validateProjectReferences(model, ids, projectId, kind) {
  if (!ids.length) return
  const found = await model.countDocuments({ _id: { $in: ids }, projectId })
  if (found !== ids.length) {
    throw new ApiError(400, 'CROSS_PROJECT_REFERENCE', `Every linked ${kind} must belong to this project.`)
  }
}

export async function mapRequirementFeatures(requirementId, featureIds) {
  const requirement = await getRequirement(requirementId)
  await validateProjectReferences(Feature, featureIds, requirement.projectId, 'feature')
  if (!sameIds(requirement.featureIds, featureIds)) {
    requirement.featureIds = featureIds
    requirement.verificationEvidence = null
    if (requirement.implementationStatus === 'VERIFIED') requirement.implementationStatus = 'IMPLEMENTED'
    await requirement.save()
  }
  return getRequirementById(requirementId)
}

export async function listRequirementFeatures(requirementId) {
  const requirement = await getRequirement(requirementId)
  return Feature.find({ _id: { $in: requirement.featureIds }, projectId: requirement.projectId }).sort({ name: 1 })
}

export async function mapRequirementTestCases(requirementId, testCaseIds) {
  const requirement = await getRequirement(requirementId)
  await validateProjectReferences(TestCase, testCaseIds, requirement.projectId, 'test case')
  if (!sameIds(requirement.testCaseIds, testCaseIds)) {
    requirement.testCaseIds = testCaseIds
    requirement.verificationEvidence = null
    if (requirement.implementationStatus === 'VERIFIED') requirement.implementationStatus = 'IMPLEMENTED'
    await requirement.save()
  }
  return getRequirementById(requirementId)
}

export async function listRequirementTestCases(requirementId) {
  const requirement = await getRequirement(requirementId)
  return TestCase.find({ _id: { $in: requirement.testCaseIds }, projectId: requirement.projectId }).sort({ testCaseCode: 1 })
}

export async function createTestCase(projectId, data) {
  await requireProject(projectId)
  return TestCase.create({ ...data, projectId })
}

export async function listTestCases(projectId, query) {
  await requireProject(projectId)
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  if (query.executionStatus) filter.executionStatus = query.executionStatus
  if (query.search) {
    const term = new RegExp(escapeRegex(query.search), 'i')
    filter.$or = [{ testCaseCode: term }, { title: term }, { description: term }]
  }
  const [data, total] = await Promise.all([
    TestCase.find(filter).sort({ testCaseCode: 1 }).skip(skip).limit(limit),
    TestCase.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

export async function getTestCaseById(testCaseId) {
  const testCase = await getTestCase(testCaseId)
  const requirements = await Requirement.find({ projectId: testCase.projectId, testCaseIds: testCase._id }).select('_id requirementCode title implementationStatus')
  return { ...testCase.toObject(), requirements }
}

export async function updateTestCase(testCaseId, changes) {
  const testCase = await getTestCase(testCaseId)
  Object.assign(testCase, changes)
  await testCase.save()
  const affected = await Requirement.find({ projectId: testCase.projectId, testCaseIds: testCase._id })
  await invalidateRequirements(affected)
  return testCase
}

export async function deleteTestCase(testCaseId) {
  const testCase = await getTestCase(testCaseId)
  if (await TestExecution.exists({ projectId: testCase.projectId, testCaseId: testCase._id })) {
    throw new ApiError(409, 'TEST_CASE_HAS_EXECUTIONS', 'A test case with execution history cannot be deleted.')
  }
  const affected = await Requirement.find({ projectId: testCase.projectId, testCaseIds: testCase._id })
  for (const requirement of affected) {
    requirement.testCaseIds = requirement.testCaseIds.filter((id) => String(id) !== String(testCase._id))
  }
  await invalidateRequirements(affected)
  await testCase.deleteOne()
}

export async function recordTestExecution(testCaseId, data, recordedBy) {
  const testCase = await getTestCase(testCaseId)
  const executedAt = new Date()
  const execution = await TestExecution.create({
    projectId: testCase.projectId,
    testCaseId: testCase._id,
    executionStatus: data.executionStatus,
    notes: data.notes,
    executedAt,
    recordedBy,
  })
  testCase.executionStatus = data.executionStatus
  testCase.lastExecutedAt = executedAt
  await testCase.save()
  const affected = await Requirement.find({ projectId: testCase.projectId, testCaseIds: testCase._id })
  await invalidateRequirements(affected)
  return execution
}

export async function listTestExecutions(testCaseId, query) {
  const testCase = await getTestCase(testCaseId)
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId: testCase.projectId, testCaseId }
  const [data, total] = await Promise.all([
    TestExecution.find(filter).sort({ executedAt: -1 }).skip(skip).limit(limit),
    TestExecution.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

export async function verifyRequirement(requirementId, data, recordedBy) {
  const requirement = await getRequirement(requirementId)
  if (!['IMPLEMENTED', 'VERIFIED'].includes(requirement.implementationStatus)) {
    throw new ApiError(409, 'REQUIREMENT_NOT_IMPLEMENTED', 'A requirement must be implemented before it can be verified.')
  }
  let testExecutionIds = []
  if (data.method === 'test_review') {
    const executions = await TestExecution.find({
      _id: { $in: data.testExecutionIds },
      projectId: requirement.projectId,
      executionStatus: 'PASSED',
      testCaseId: { $in: requirement.testCaseIds },
    })
    if (executions.length !== data.testExecutionIds.length) {
      throw new ApiError(400, 'INVALID_VERIFICATION_EVIDENCE', 'Verification executions must be passing results for test cases linked to this requirement and project.')
    }
    testExecutionIds = executions.map(({ _id }) => _id)
  }
  requirement.verificationEvidence = {
    method: data.method,
    note: data.note,
    recordedBy,
    recordedAt: new Date(),
    testExecutionIds,
  }
  requirement.implementationStatus = 'VERIFIED'
  await requirement.save()
  return requirement
}

export async function getProjectRequirementAnalysis(projectId) {
  await requireProject(projectId)
  const [requirements, testCases, executions] = await Promise.all([
    Requirement.find({ projectId }).populate('featureIds').populate('testCaseIds').lean(),
    TestCase.find({ projectId }).select('_id testCaseCode title executionStatus lastExecutedAt').lean(),
    TestExecution.find({ projectId }).select('_id testCaseId executionStatus executedAt').lean(),
  ])
  return analyzeRequirements(requirements, testCases, executions)
}

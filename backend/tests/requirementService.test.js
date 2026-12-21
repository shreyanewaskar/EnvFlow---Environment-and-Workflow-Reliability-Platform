import { jest } from '@jest/globals'

const Project = { exists: jest.fn() }
const Requirement = { findById: jest.fn(), find: jest.fn(), create: jest.fn() }
const Feature = { countDocuments: jest.fn(), findById: jest.fn() }
const TestCase = { findById: jest.fn(), find: jest.fn() }
const TestExecution = { find: jest.fn(), create: jest.fn() }

jest.unstable_mockModule('../src/models/Project.js', () => ({ default: Project }))
jest.unstable_mockModule('../src/models/Requirement.js', () => ({ default: Requirement }))
jest.unstable_mockModule('../src/models/Feature.js', () => ({ default: Feature }))
jest.unstable_mockModule('../src/models/TestCase.js', () => ({ default: TestCase }))
jest.unstable_mockModule('../src/models/TestExecution.js', () => ({ default: TestExecution }))
const { mapRequirementFeatures, mapRequirementTestCases, verifyRequirement, recordTestExecution, updateRequirement } = await import('../src/services/requirementService.js')

const projectId = '665000000000000000000001'
const featureId = '665000000000000000000002'
const testCaseId = '665000000000000000000003'
const executionId = '665000000000000000000004'
const userId = '665000000000000000000005'

function mockRequirement(requirement) {
  Requirement.findById.mockImplementation(() => {
    const query = Promise.resolve(requirement)
    query.populate = jest.fn(() => query)
    return query
  })
}

beforeEach(() => jest.clearAllMocks())

describe('Requirement Reality Checker project integrity and evidence', () => {
  it('rejects feature mappings that cross project boundaries', async () => {
    mockRequirement({ _id: 'req-1', projectId, featureIds: [], testCaseIds: [] })
    Feature.countDocuments.mockResolvedValue(0)

    await expect(mapRequirementFeatures('req-1', [featureId]))
      .rejects.toMatchObject({ statusCode: 400, code: 'CROSS_PROJECT_REFERENCE' })
    expect(Feature.countDocuments).toHaveBeenCalledWith({ _id: { $in: [featureId] }, projectId })
  })

  it('rejects test-case mappings that cross project boundaries', async () => {
    mockRequirement({ _id: 'req-1', projectId, featureIds: [], testCaseIds: [] })
    TestCase.countDocuments = jest.fn().mockResolvedValue(0)

    await expect(mapRequirementTestCases('req-1', [testCaseId]))
      .rejects.toMatchObject({ statusCode: 400, code: 'CROSS_PROJECT_REFERENCE' })
    expect(TestCase.countDocuments).toHaveBeenCalledWith({ _id: { $in: [testCaseId] }, projectId })
  })

  it('requires test-review evidence to reference a linked passing test execution', async () => {
    mockRequirement({
      _id: 'req-1', projectId, implementationStatus: 'IMPLEMENTED',
      testCaseIds: [testCaseId], verificationEvidence: null, save: jest.fn(),
    })
    TestExecution.find.mockResolvedValue([])

    await expect(verifyRequirement('req-1', {
      method: 'test_review', note: 'Reviewed test evidence', testExecutionIds: [executionId],
    }, userId)).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_VERIFICATION_EVIDENCE' })
  })

  it('records verified status when passing linked test evidence is explicitly reviewed', async () => {
    const requirement = {
      _id: 'req-1', projectId, implementationStatus: 'IMPLEMENTED',
      testCaseIds: [testCaseId], verificationEvidence: null, save: jest.fn().mockResolvedValue(undefined),
    }
    const execution = { _id: executionId, testCaseId, projectId, executionStatus: 'PASSED' }
    mockRequirement(requirement)
    TestExecution.find.mockResolvedValue([execution])

    const result = await verifyRequirement('req-1', {
      method: 'test_review', note: 'Acceptance criteria reviewed', testExecutionIds: [executionId],
    }, userId)

    expect(result.implementationStatus).toBe('VERIFIED')
    expect(result.verificationEvidence).toMatchObject({ method: 'test_review', recordedBy: userId, testExecutionIds: [executionId] })
    expect(requirement.save).toHaveBeenCalledTimes(1)
  })

  it('records execution history and invalidates stale verification evidence', async () => {
    const requirement = {
      projectId,
      implementationStatus: 'VERIFIED',
      verificationEvidence: { method: 'manual', note: 'Approved' },
      save: jest.fn().mockResolvedValue(undefined),
    }
    const testCase = {
      _id: testCaseId, projectId, executionStatus: 'NOT_RUN', lastExecutedAt: null,
      save: jest.fn().mockResolvedValue(undefined),
    }
    TestCase.findById.mockResolvedValue(testCase)
    TestExecution.create.mockResolvedValue({ _id: executionId, executionStatus: 'FAILED' })
    Requirement.find.mockResolvedValue([requirement])

    const result = await recordTestExecution(testCaseId, { executionStatus: 'FAILED', notes: 'Assertion failed' }, userId)

    expect(result).toMatchObject({ executionStatus: 'FAILED' })
    expect(testCase.executionStatus).toBe('FAILED')
    expect(testCase.lastExecutedAt).toBeInstanceOf(Date)
    expect(requirement.implementationStatus).toBe('IMPLEMENTED')
    expect(requirement.verificationEvidence).toBeNull()
    expect(requirement.save).toHaveBeenCalledTimes(1)
  })

  it('invalidates verification when requirement acceptance content changes', async () => {
    const requirement = {
      title: 'Original behavior', projectId, implementationStatus: 'VERIFIED',
      verificationEvidence: { method: 'manual', note: 'Reviewed' }, save: jest.fn().mockResolvedValue(undefined),
    }
    mockRequirement(requirement)

    await updateRequirement('req-1', { title: 'Changed behavior' })

    expect(requirement.implementationStatus).toBe('IMPLEMENTED')
    expect(requirement.verificationEvidence).toBeNull()
  })
})

import { jest } from '@jest/globals'

const Project = { exists: jest.fn() }
const Requirement = { findById: jest.fn(), create: jest.fn(), find: jest.fn() }
const Feature = { findById: jest.fn(), create: jest.fn() }
const TestCase = { findById: jest.fn(), create: jest.fn() }
const TestExecution = { exists: jest.fn() }

jest.unstable_mockModule('../src/models/Project.js', () => ({ default: Project }))
jest.unstable_mockModule('../src/models/Requirement.js', () => ({ default: Requirement }))
jest.unstable_mockModule('../src/models/Feature.js', () => ({ default: Feature }))
jest.unstable_mockModule('../src/models/TestCase.js', () => ({ default: TestCase }))
jest.unstable_mockModule('../src/models/TestExecution.js', () => ({ default: TestExecution }))
const {
  createFeature, createRequirement, createTestCase, deleteFeature, deleteRequirement, deleteTestCase,
  updateFeature, updateRequirement, updateTestCase,
} = await import('../src/services/requirementService.js')

const projectId = '665000000000000000000001'
const featureId = '665000000000000000000002'
const caseId = '665000000000000000000003'

beforeEach(() => jest.clearAllMocks())

describe('Requirement Reality Checker CRUD services', () => {
  it('creates project-scoped requirements, features, and test cases', async () => {
    Project.exists.mockResolvedValue(true)
    Requirement.create.mockResolvedValue({ requirementCode: 'REQ-1', projectId })
    Feature.create.mockResolvedValue({ name: 'Checkout', projectId })
    TestCase.create.mockResolvedValue({ testCaseCode: 'TC-1', projectId })

    await expect(createRequirement(projectId, { requirementCode: 'REQ-1' })).resolves.toMatchObject({ projectId })
    await expect(createFeature(projectId, { name: 'Checkout' })).resolves.toMatchObject({ projectId })
    await expect(createTestCase(projectId, { testCaseCode: 'TC-1' })).resolves.toMatchObject({ projectId })
    expect(Requirement.create).toHaveBeenCalledWith({ requirementCode: 'REQ-1', projectId })
    expect(Feature.create).toHaveBeenCalledWith({ name: 'Checkout', projectId })
    expect(TestCase.create).toHaveBeenCalledWith({ testCaseCode: 'TC-1', projectId })
  })

  it('updates and deletes a requirement', async () => {
    const requirement = { title: 'Before', save: jest.fn().mockResolvedValue(undefined), deleteOne: jest.fn() }
    Requirement.findById.mockResolvedValue(requirement)

    await updateRequirement('req-id', { title: 'After' })
    expect(requirement.title).toBe('After')
    expect(requirement.save).toHaveBeenCalledTimes(1)
    await deleteRequirement('req-id')
    expect(requirement.deleteOne).toHaveBeenCalledTimes(1)
  })

  it('updates and deletes an unreferenced feature', async () => {
    const feature = { _id: featureId, projectId, name: 'Before', save: jest.fn(), deleteOne: jest.fn() }
    Feature.findById.mockResolvedValue(feature)
    Requirement.find.mockResolvedValue([])

    await updateFeature(featureId, { name: 'After' })
    expect(feature.name).toBe('After')
    expect(feature.save).toHaveBeenCalledTimes(1)
    await deleteFeature(featureId)
    expect(feature.deleteOne).toHaveBeenCalledTimes(1)
  })

  it('updates and deletes a test case without execution history', async () => {
    const testCase = { _id: caseId, projectId, title: 'Before', save: jest.fn(), deleteOne: jest.fn() }
    TestCase.findById.mockResolvedValue(testCase)
    Requirement.find.mockResolvedValue([])
    TestExecution.exists.mockResolvedValue(false)

    await updateTestCase(caseId, { title: 'After' })
    expect(testCase.title).toBe('After')
    expect(testCase.save).toHaveBeenCalledTimes(1)
    await deleteTestCase(caseId)
    expect(testCase.deleteOne).toHaveBeenCalledTimes(1)
  })

  it('prevents deleting a test case once it has execution history', async () => {
    TestCase.findById.mockResolvedValue({ _id: caseId, projectId })
    TestExecution.exists.mockResolvedValue(true)

    await expect(deleteTestCase(caseId)).rejects.toMatchObject({ statusCode: 409, code: 'TEST_CASE_HAS_EXECUTIONS' })
  })
})

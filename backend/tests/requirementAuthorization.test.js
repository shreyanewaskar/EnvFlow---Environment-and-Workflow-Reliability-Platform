import { jest } from '@jest/globals'

const Project = { exists: jest.fn() }
const Requirement = { findById: jest.fn() }
const Feature = { findById: jest.fn() }
const TestCase = { findById: jest.fn() }
const TestExecution = { findById: jest.fn() }
const User = { exists: jest.fn() }

jest.unstable_mockModule('../src/models/Project.js', () => ({ default: Project }))
jest.unstable_mockModule('../src/models/Requirement.js', () => ({ default: Requirement }))
jest.unstable_mockModule('../src/models/Feature.js', () => ({ default: Feature }))
jest.unstable_mockModule('../src/models/TestCase.js', () => ({ default: TestCase }))
jest.unstable_mockModule('../src/models/TestExecution.js', () => ({ default: TestExecution }))
jest.unstable_mockModule('../src/models/User.js', () => ({ default: User }))
const { authorizeRequirement } = await import('../src/middleware/authorizeResource.js')

const ownerId = '665000000000000000000001'
const requirementId = '665000000000000000000002'
const projectId = '665000000000000000000003'

function findByIdMock(model, resource) {
  const query = { select: jest.fn().mockResolvedValue(resource) }
  model.findById.mockReturnValue(query)
}

beforeEach(() => jest.clearAllMocks())

describe('RRC project resource authorization', () => {
  it('allows the owner to access a requirement', async () => {
    findByIdMock(Requirement, { _id: requirementId, projectId })
    Project.exists.mockResolvedValue(true)
    const next = jest.fn()

    await authorizeRequirement({ params: { requirementId }, user: { id: ownerId } }, {}, next)

    expect(Project.exists).toHaveBeenCalledWith({ _id: projectId, ownerId })
    expect(next).toHaveBeenCalledWith()
  })

  it('hides a requirement from users who do not own its project', async () => {
    findByIdMock(Requirement, { _id: requirementId, projectId })
    Project.exists.mockResolvedValue(false)
    const next = jest.fn()

    await authorizeRequirement({ params: { requirementId }, user: { id: ownerId } }, {}, next)

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404, code: 'RESOURCE_NOT_FOUND' }))
  })
})

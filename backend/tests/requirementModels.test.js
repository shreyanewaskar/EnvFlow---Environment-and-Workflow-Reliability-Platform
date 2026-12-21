import mongoose from 'mongoose'
import Feature from '../src/models/Feature.js'
import Requirement from '../src/models/Requirement.js'
import TestCase from '../src/models/TestCase.js'
import TestExecution from '../src/models/TestExecution.js'

const objectId = () => new mongoose.Types.ObjectId()
const validRequirement = () => ({ projectId: objectId(), requirementCode: 'req-1', title: 'Requirement title' })

describe('Requirement Reality Checker models', () => {
  it('applies requirement defaults and normalizes its project-scoped code', async () => {
    const requirement = new Requirement(validRequirement())
    await expect(requirement.validate()).resolves.toBeUndefined()
    expect(requirement.requirementCode).toBe('REQ-1')
    expect(requirement.implementationStatus).toBe('NOT_STARTED')
    expect(requirement.priority).toBe('medium')
    expect(requirement.featureIds).toEqual([])
    expect(requirement.testCaseIds).toEqual([])
  })

  it('rejects invalid requirement statuses and duplicate relationship IDs', async () => {
    const duplicateFeatureId = objectId()
    const requirement = new Requirement({
      ...validRequirement(),
      implementationStatus: 'DONE',
      featureIds: [duplicateFeatureId, duplicateFeatureId],
    })

    await expect(requirement.validate()).rejects.toMatchObject({
      name: 'ValidationError',
      errors: { implementationStatus: expect.any(Object), featureIds: expect.any(Object) },
    })
  })

  it('requires explicit verification evidence fields', async () => {
    const requirement = new Requirement({
      ...validRequirement(),
      implementationStatus: 'VERIFIED',
      verificationEvidence: { method: 'manual', note: '', recordedBy: objectId() },
    })

    await expect(requirement.validate()).rejects.toMatchObject({ name: 'ValidationError' })
  })

  it('validates feature, test case, and execution project references and result enums', async () => {
    const projectId = objectId()
    const feature = new Feature({ projectId, name: 'Checkout', module: 'payments' })
    const testCase = new TestCase({
      projectId,
      testCaseCode: 'tc-1',
      title: 'Checkout succeeds',
      expectedResult: 'Order is created',
    })
    const execution = new TestExecution({
      projectId,
      testCaseId: objectId(),
      executionStatus: 'PASSED',
      recordedBy: objectId(),
    })

    await expect(feature.validate()).resolves.toBeUndefined()
    await expect(testCase.validate()).resolves.toBeUndefined()
    await expect(execution.validate()).resolves.toBeUndefined()
    expect(testCase.testCaseCode).toBe('TC-1')
    expect(testCase.executionStatus).toBe('NOT_RUN')
    expect(testCase.lastExecutedAt).toBeNull()
  })

  it('rejects invalid test execution results and missing project references', async () => {
    const execution = new TestExecution({ testCaseId: objectId(), executionStatus: 'INVALID' })
    await expect(execution.validate()).rejects.toMatchObject({
      name: 'ValidationError',
      errors: {
        projectId: expect.any(Object),
        executionStatus: expect.any(Object),
        recordedBy: expect.any(Object),
      },
    })
  })
})

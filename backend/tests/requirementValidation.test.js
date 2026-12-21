import {
  createRequirementSchema,
  mapFeaturesSchema,
  mapTestCasesSchema,
  recordTestExecutionSchema,
  verifyRequirementSchema,
} from '../src/validators/requirementValidators.js'

const objectId = '665000000000000000000001'

describe('Requirement Reality Checker request validation', () => {
  it('accepts supported implementation states but does not permit direct VERIFIED status assignment', () => {
    expect(createRequirementSchema.safeParse({ requirementCode: 'req-1', title: 'Requirement', implementationStatus: 'IMPLEMENTED' }).success).toBe(true)
    expect(createRequirementSchema.safeParse({ requirementCode: 'req-2', title: 'Requirement', implementationStatus: 'VERIFIED' }).success).toBe(false)
  })

  it('requires unique valid ObjectIds for feature and test mappings', () => {
    expect(mapFeaturesSchema.safeParse({ featureIds: [objectId] }).success).toBe(true)
    expect(mapFeaturesSchema.safeParse({ featureIds: [objectId, objectId] }).success).toBe(false)
    expect(mapTestCasesSchema.safeParse({ testCaseIds: ['invalid'] }).success).toBe(false)
  })

  it('validates NOT_RUN and executed test results', () => {
    expect(recordTestExecutionSchema.safeParse({ executionStatus: 'NOT_RUN' }).success).toBe(true)
    expect(recordTestExecutionSchema.safeParse({ executionStatus: 'PASSED' }).success).toBe(true)
    expect(recordTestExecutionSchema.safeParse({ executionStatus: 'UNKNOWN' }).success).toBe(false)
  })

  it('requires passing execution references for test-review evidence', () => {
    expect(verifyRequirementSchema.safeParse({ method: 'test_review', note: 'Reviewed', testExecutionIds: [objectId] }).success).toBe(true)
    expect(verifyRequirementSchema.safeParse({ method: 'test_review', note: 'Reviewed', testExecutionIds: [] }).success).toBe(false)
    expect(verifyRequirementSchema.safeParse({ method: 'manual', note: 'Manual review', testExecutionIds: [] }).success).toBe(true)
  })
})

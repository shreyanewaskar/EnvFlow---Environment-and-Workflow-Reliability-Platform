import { analyzeRequirements } from '../src/services/requirementAnalysisService.js'

const feature = { _id: 'feature-1', name: 'Checkout', module: 'orders' }
const passedCase = { _id: 'case-1', testCaseCode: 'TC-1', title: 'Checkout passes', executionStatus: 'PASSED' }
const failedCase = { _id: 'case-2', testCaseCode: 'TC-2', title: 'Checkout failure', executionStatus: 'FAILED' }
const notRunCase = { _id: 'case-3', testCaseCode: 'TC-3', title: 'Checkout not run', executionStatus: 'NOT_RUN' }
const evidence = { method: 'manual', note: 'Reviewed implementation and acceptance criteria', recordedBy: 'user-1', recordedAt: new Date('2026-01-01') }

const requirements = [
  { _id: 'req-1', requirementCode: 'R-1', title: 'Verified requirement', implementationStatus: 'VERIFIED', featureIds: [feature], testCaseIds: [passedCase], verificationEvidence: evidence },
  { _id: 'req-2', requirementCode: 'R-2', title: 'Failed test requirement', implementationStatus: 'IMPLEMENTED', featureIds: [feature], testCaseIds: [failedCase], verificationEvidence: null },
  { _id: 'req-3', requirementCode: 'R-3', title: 'Uncovered requirement', implementationStatus: 'NOT_STARTED', featureIds: [], testCaseIds: [], verificationEvidence: null },
  { _id: 'req-4', requirementCode: 'R-4', title: 'In progress requirement', implementationStatus: 'IN_PROGRESS', featureIds: [feature], testCaseIds: [], verificationEvidence: null },
  { _id: 'req-5', requirementCode: 'R-5', title: 'Not tested requirement', implementationStatus: 'IMPLEMENTED', featureIds: [], testCaseIds: [notRunCase], verificationEvidence: null },
]
const executions = [
  { _id: 'run-1', testCaseId: 'case-1', executionStatus: 'PASSED' },
  { _id: 'run-2', testCaseId: 'case-2', executionStatus: 'FAILED' },
]

describe('rule-based requirement analysis', () => {
  it('calculates coverage metrics with numerators and denominators', () => {
    const result = analyzeRequirements(requirements, [passedCase, failedCase, notRunCase], executions)

    expect(result.metrics).toMatchObject({
      totalRequirements: 5,
      implementedRequirements: 3,
      verifiedRequirements: 1,
      requirementsWithoutFeatures: 2,
      requirementsWithoutTestCases: 2,
      requirementsWithUntestedCases: 1,
      failedTestCases: 1,
      implementationCoverage: { numerator: 3, denominator: 5, percentage: 60 },
      testCoverage: { numerator: 3, denominator: 5, percentage: 60 },
      verifiedCoverage: { numerator: 1, denominator: 5, percentage: 20 },
      testPassRate: { numerator: 1, denominator: 2, percentage: 50 },
    })
  })

  it('detects findings independently and assigns covered/partial/uncovered groups', () => {
    const result = analyzeRequirements(requirements, [passedCase, failedCase, notRunCase], executions)

    expect(result.groups.covered.map(({ requirementCode }) => requirementCode)).toEqual(['R-1'])
    expect(result.groups.uncovered.map(({ requirementCode }) => requirementCode)).toEqual(['R-3'])
    expect(result.groups.partiallyCovered).toHaveLength(3)
    expect(result.findings.failed_verification.map(({ requirementCode }) => requirementCode)).toEqual(['R-2'])
    expect(result.findings.unmapped.map(({ requirementCode }) => requirementCode)).toEqual(['R-3', 'R-5'])
    expect(result.findings.missing_test.map(({ requirementCode }) => requirementCode)).toEqual(['R-3', 'R-4'])
    expect(result.findings.not_tested.map(({ requirementCode }) => requirementCode)).toEqual(['R-5'])
  })

  it('does not count missing or invalid evidence as verified', () => {
    const unverified = [{
      _id: 'req-6', requirementCode: 'R-6', title: 'No evidence', implementationStatus: 'VERIFIED',
      featureIds: [feature], testCaseIds: [passedCase], verificationEvidence: null,
    }]
    const result = analyzeRequirements(unverified, [passedCase], executions)

    expect(result.metrics.verifiedCoverage).toEqual({ numerator: 0, denominator: 1, percentage: 0 })
    expect(result.findings.verification_pending).toHaveLength(1)
    expect(result.groups.covered).toHaveLength(0)
  })

  it('returns zero percentages for an empty project', () => {
    const result = analyzeRequirements([], [], [])

    expect(result.metrics.implementationCoverage).toEqual({ numerator: 0, denominator: 0, percentage: 0 })
    expect(result.metrics.testCoverage).toEqual({ numerator: 0, denominator: 0, percentage: 0 })
    expect(result.metrics.verifiedCoverage).toEqual({ numerator: 0, denominator: 0, percentage: 0 })
    expect(result.metrics.testPassRate).toEqual({ numerator: 0, denominator: 0, percentage: 0 })
  })
})

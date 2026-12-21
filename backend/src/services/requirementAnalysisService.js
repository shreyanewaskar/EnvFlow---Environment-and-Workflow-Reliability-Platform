const percent = (numerator, denominator) => ({
  numerator,
  denominator,
  percentage: denominator === 0 ? 0 : Math.round((numerator / denominator) * 10000) / 100,
})

function isPresentEvidence(evidence) {
  return Boolean(evidence && evidence.note?.trim() && evidence.recordedAt && evidence.recordedBy)
}

function getExecutionId(execution) {
  return String(execution?._id ?? execution?.id ?? '')
}

function getTestCaseId(testCase) {
  return String(testCase?._id ?? testCase?.id ?? testCase)
}

function analyzeOne(requirement, executionsById) {
  const features = requirement.featureIds || []
  const testCases = requirement.testCaseIds || []
  const hasFeatures = features.length > 0
  const hasTests = testCases.length > 0
  const latestFailed = testCases.some((testCase) => typeof testCase === 'object' && testCase.executionStatus === 'FAILED')
  const tested = testCases.some((testCase) => typeof testCase === 'object' && testCase.executionStatus !== 'NOT_RUN')
  const evidence = requirement.verificationEvidence
  const evidenceExecutions = (evidence?.testExecutionIds || []).map((id) => executionsById.get(String(id)))
  const evidenceValid = isPresentEvidence(evidence) && (
    evidence.method === 'manual'
      ? evidenceExecutions.length === 0
      : evidence.method === 'test_review'
        && evidenceExecutions.length > 0
        && evidenceExecutions.every((execution) => execution?.executionStatus === 'PASSED'
          && testCases.some((testCase) => typeof testCase === 'object' && getTestCaseId(testCase) === String(execution.testCaseId)))
  )
  const verified = requirement.implementationStatus === 'VERIFIED' && evidenceValid
  const findings = []

  if (!hasFeatures) findings.push('unmapped')
  if (!hasTests) findings.push('missing_test')
  if (requirement.implementationStatus === 'NOT_STARTED') findings.push('not_started')
  if (requirement.implementationStatus === 'IN_PROGRESS') findings.push('in_progress')
  if (requirement.implementationStatus === 'IMPLEMENTED' && !evidenceValid) findings.push('verification_pending')
  if (requirement.implementationStatus === 'VERIFIED' && !evidenceValid) findings.push('verification_pending')
  if (hasTests && !tested) findings.push('not_tested')
  if (latestFailed) findings.push('failed_verification')

  let classification = 'partially_covered'
  if (verified && hasFeatures && hasTests && !latestFailed) classification = 'covered'
  else if (requirement.implementationStatus === 'NOT_STARTED' && !hasFeatures && !hasTests) classification = 'uncovered'

  return {
    requirementId: String(requirement._id ?? requirement.id),
    requirementCode: requirement.requirementCode,
    title: requirement.title,
    description: requirement.description || '',
    priority: requirement.priority,
    implementationStatus: requirement.implementationStatus,
    classification,
    findings,
    features: features.map((feature) => typeof feature === 'object'
      ? { id: getTestCaseId(feature), name: feature.name, module: feature.module }
      : { id: String(feature) }),
    testCases: testCases.map((testCase) => typeof testCase === 'object'
      ? { id: getTestCaseId(testCase), testCaseCode: testCase.testCaseCode, title: testCase.title, executionStatus: testCase.executionStatus }
      : { id: String(testCase) }),
    verificationEvidence: evidenceValid ? evidence : null,
  }
}

export function analyzeRequirements(requirements, testCases = [], executions = []) {
  const executionsById = new Map(executions.map((execution) => [getExecutionId(execution), execution]))
  const analyzed = requirements.map((requirement) => analyzeOne(requirement, executionsById))
  const total = requirements.length
  const implemented = requirements.filter(({ implementationStatus }) => ['IMPLEMENTED', 'VERIFIED'].includes(implementationStatus)).length
  const verified = analyzed.filter(({ implementationStatus, verificationEvidence }) => implementationStatus === 'VERIFIED' && verificationEvidence).length
  const withTests = requirements.filter(({ testCaseIds = [] }) => testCaseIds.length > 0).length
  const passedExecutions = executions.filter(({ executionStatus }) => executionStatus === 'PASSED').length
  const executedCount = executions.filter(({ executionStatus }) => ['PASSED', 'FAILED'].includes(executionStatus)).length
  const failedCases = testCases.filter(({ executionStatus }) => executionStatus === 'FAILED')
  const groups = {
    covered: analyzed.filter(({ classification }) => classification === 'covered'),
    partiallyCovered: analyzed.filter(({ classification }) => classification === 'partially_covered'),
    uncovered: analyzed.filter(({ classification }) => classification === 'uncovered'),
  }
  const byFinding = Object.fromEntries([
    'unmapped', 'missing_test', 'not_started', 'in_progress', 'verification_pending', 'not_tested', 'failed_verification',
  ].map((finding) => [finding, analyzed.filter(({ findings }) => findings.includes(finding))]))

  return {
    metrics: {
      totalRequirements: total,
      implementedRequirements: implemented,
      verifiedRequirements: verified,
      requirementsWithoutFeatures: byFinding.unmapped.length,
      requirementsWithoutTestCases: byFinding.missing_test.length,
      requirementsWithUntestedCases: byFinding.not_tested.length,
      failedTestCases: failedCases.length,
      failedTestCaseList: failedCases.map(({ _id, testCaseCode, title }) => ({ id: String(_id), testCaseCode, title })),
      implementationCoverage: percent(implemented, total),
      testCoverage: percent(withTests, total),
      verifiedCoverage: percent(verified, total),
      testPassRate: percent(passedExecutions, executedCount),
    },
    groups,
    findings: byFinding,
    requirements: analyzed,
  }
}

import { getProjectRequirementAnalysis } from './requirementService.js'
import { ApiError } from '../utils/ApiError.js'
import Project from '../models/Project.js'

function csvCell(value) {
  const text = String(value ?? '')
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

export async function buildRequirementReport(projectId) {
  const [project, analysis] = await Promise.all([
    Project.findById(projectId).select('name'),
    getProjectRequirementAnalysis(projectId),
  ])
  if (!project) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  return { project: { id: String(project._id), name: project.name }, generatedAt: new Date().toISOString(), ...analysis }
}

export function requirementReportToCsv(report) {
  const headers = [
    'Requirement ID', 'Title', 'Description', 'Priority', 'Implementation Status',
    'Coverage Classification', 'Features', 'Test Cases', 'Findings', 'Verification Evidence',
  ]
  const lines = [
    [csvCell('Project'), csvCell(report.project.name)].join(','),
    [csvCell('Generated at'), csvCell(report.generatedAt)].join(','),
    '',
    ['Metric', 'Numerator', 'Denominator', 'Percentage'].map(csvCell).join(','),
    ...[
      ['Implementation coverage', report.metrics.implementationCoverage],
      ['Test coverage', report.metrics.testCoverage],
      ['Verified coverage', report.metrics.verifiedCoverage],
      ['Test pass rate', report.metrics.testPassRate],
    ].map(([label, metric]) => [label, metric.numerator, metric.denominator, `${metric.percentage}%`].map(csvCell).join(',')),
    '',
    headers.map(csvCell).join(','),
  ]
  for (const requirement of report.requirements) {
    lines.push([
      requirement.requirementCode,
      requirement.title,
      requirement.description,
      requirement.priority,
      requirement.implementationStatus,
      requirement.classification,
      requirement.features.map((feature) => feature.name || feature.id).join('; '),
      requirement.testCases.map((testCase) => `${testCase.testCaseCode || testCase.id} (${testCase.executionStatus || 'unknown'})`).join('; '),
      requirement.findings.join('; '),
      requirement.verificationEvidence?.note || '',
    ].map(csvCell).join(','))
  }
  return `${lines.join('\r\n')}\r\n`
}

export function requirementReportToJson(report) {
  return JSON.stringify(report, null, 2)
}

import { requirementReportToCsv } from '../src/services/requirementReportService.js'

const report = {
  project: { name: 'Checkout service' },
  generatedAt: '2026-12-21T12:00:00.000Z',
  metrics: {
    implementationCoverage: { numerator: 1, denominator: 2, percentage: 50 },
    testCoverage: { numerator: 1, denominator: 2, percentage: 50 },
    verifiedCoverage: { numerator: 0, denominator: 2, percentage: 0 },
    testPassRate: { numerator: 1, denominator: 2, percentage: 50 },
  },
  requirements: [{
    requirementCode: 'REQ-1',
    title: '=HYPERLINK("https://example.test")',
    description: 'Line one, line two\nwith newline',
    priority: 'high',
    implementationStatus: 'IMPLEMENTED',
    classification: 'partially_covered',
    features: [{ name: 'Checkout, payments' }],
    testCases: [{ testCaseCode: 'TC-1', executionStatus: 'FAILED' }],
    findings: ['failed_verification', 'verification_pending'],
    verificationEvidence: null,
  }],
}

describe('Requirement Reality Checker CSV report', () => {
  it('quotes CSV cells, escapes embedded quotes, and prevents spreadsheet formula execution', () => {
    const csv = requirementReportToCsv(report)
    const lines = csv.split('\r\n')

    expect(lines[0]).toContain('"Project"')
    expect(lines[4]).toContain('"Implementation coverage"')
    expect(lines[9]).toContain('"Requirement ID"')
    expect(lines[10]).toContain('"\'=HYPERLINK(""https://example.test"")"')
    expect(lines[10]).toContain('"Line one, line two\nwith newline"')
    expect(lines[10]).toContain('"Checkout, payments"')
  })
})

import { componentMatchesConfigKey, findCorrelatedConfigurationDifferences } from '../src/services/correlationEngine.js'

const comparison = { comparisonStatus: 'completed', mismatchedKeys: ['INVENTORY_SYNC_ENABLED', 'PAYMENT_API_VERSION'] }
const sourceEnvironment = { _id: 'env-prod', name: 'Production' }
const targetEnvironment = { _id: 'env-stage', name: 'Staging' }
const sourceSnapshot = { configurationKeys: [
  { keyName: 'INVENTORY_SYNC_ENABLED', isPresent: true, isSensitive: false, safeValue: 'false' },
  { keyName: 'PAYMENT_API_VERSION', isPresent: true, isSensitive: false, safeValue: 'v1' },
] }
const targetSnapshot = { configurationKeys: [
  { keyName: 'INVENTORY_SYNC_ENABLED', isPresent: true, isSensitive: false, safeValue: 'true' },
  { keyName: 'PAYMENT_API_VERSION', isPresent: true, isSensitive: false, safeValue: 'v2' },
] }

describe('cross-environment correlation rules', () => {
  it('correlates a failed inventory component with its mismatched config key', () => {
    const findings = findCorrelatedConfigurationDifferences({
      failedEvent: { status: 'failed', component: 'Inventory' },
      comparison,
      sourceEnvironment,
      targetEnvironment,
      sourceSnapshot,
      targetSnapshot,
    })

    expect(findings).toEqual([{ keyName: 'INVENTORY_SYNC_ENABLED', environmentNames: ['Production', 'Staging'], differenceType: 'mismatched' }])
  })

  it('does not correlate an unrelated component with config differences', () => {
    const findings = findCorrelatedConfigurationDifferences({
      failedEvent: { status: 'failed', component: 'Shipping' },
      comparison,
      sourceEnvironment,
      targetEnvironment,
      sourceSnapshot,
      targetSnapshot,
    })

    expect(findings).toEqual([])
    expect(componentMatchesConfigKey('payment', 'INVENTORY_SYNC_ENABLED')).toBe(false)
  })

  it('does not correlate sensitive values or non-failed workflow events', () => {
    const sensitiveSnapshot = {
      configurationKeys: [
        { keyName: 'INVENTORY_SYNC_ENABLED', isPresent: true, isSensitive: true, safeValue: 'must-not-be-read' },
      ],
    }
    const result = findCorrelatedConfigurationDifferences({
      failedEvent: { status: 'failed', component: 'Inventory' },
      comparison: { ...comparison, mismatchedKeys: ['INVENTORY_SYNC_ENABLED'] },
      sourceEnvironment,
      targetEnvironment,
      sourceSnapshot: sensitiveSnapshot,
      targetSnapshot,
    })
    expect(result).toEqual([])
    expect(findCorrelatedConfigurationDifferences({ failedEvent: { status: 'succeeded', component: 'Inventory' }, comparison, sourceEnvironment, targetEnvironment, sourceSnapshot, targetSnapshot })).toEqual([])
  })

  it('uses presence-only evidence for a sensitive key and missing safe inventory setting', () => {
    const source = { configurationKeys: [
      { keyName: 'INVENTORY_SYNC_ENABLED', isPresent: true, isSensitive: false, safeValue: 'true' },
      { keyName: 'PAYMENT_WEBHOOK_SECRET', isPresent: true, isSensitive: true },
    ] }
    const target = { configurationKeys: [] }
    const findings = findCorrelatedConfigurationDifferences({
      failedEvent: { status: 'failed', component: 'Inventory' },
      comparison: { comparisonStatus: 'completed', missingKeys: ['INVENTORY_SYNC_ENABLED', 'PAYMENT_WEBHOOK_SECRET'] },
      sourceEnvironment,
      targetEnvironment,
      sourceSnapshot: source,
      targetSnapshot: target,
    })

    expect(findings).toEqual([{ keyName: 'INVENTORY_SYNC_ENABLED', environmentNames: ['Production'], differenceType: 'missing' }])
    expect(JSON.stringify(findings)).not.toContain('true')

    const paymentFinding = findCorrelatedConfigurationDifferences({
      failedEvent: { status: 'failed', component: 'Payment' },
      comparison: { comparisonStatus: 'completed', extraKeys: ['PAYMENT_WEBHOOK_SECRET'] },
      sourceEnvironment,
      targetEnvironment,
      sourceSnapshot: { configurationKeys: [] },
      targetSnapshot: { configurationKeys: [{ keyName: 'PAYMENT_WEBHOOK_SECRET', isPresent: true, isSensitive: true }] },
    })
    expect(paymentFinding).toEqual([{ keyName: 'PAYMENT_WEBHOOK_SECRET', environmentNames: ['Staging'], differenceType: 'extra' }])
  })
})
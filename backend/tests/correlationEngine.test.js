import { componentMatchesConfigKey, findCorrelatedConfigurationDifferences } from '../src/services/correlationEngine.js'

const comparison = { comparisonStatus: 'completed', mismatchedKeys: ['INVENTORY_API_URL', 'PAYMENT_API_URL'] }
const sourceEnvironment = { _id: 'env-prod', name: 'Production' }
const targetEnvironment = { _id: 'env-stage', name: 'Staging' }
const sourceSnapshot = { configurationKeys: [
  { keyName: 'INVENTORY_API_URL', isPresent: true, isSensitive: false, safeValue: 'https://old-inventory.example.com' },
  { keyName: 'PAYMENT_API_URL', isPresent: true, isSensitive: false, safeValue: 'https://old-payments.example.com' },
] }
const targetSnapshot = { configurationKeys: [
  { keyName: 'INVENTORY_API_URL', isPresent: true, isSensitive: false, safeValue: 'https://inventory.example.com' },
  { keyName: 'PAYMENT_API_URL', isPresent: true, isSensitive: false, safeValue: 'https://payments.example.com' },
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

    expect(findings).toEqual([{ keyName: 'INVENTORY_API_URL', environmentNames: ['Production', 'Staging'] }])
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
    expect(componentMatchesConfigKey('payment', 'INVENTORY_API_URL')).toBe(false)
  })

  it('does not correlate sensitive values or non-failed workflow events', () => {
    const sensitiveSnapshot = {
      configurationKeys: [
        { keyName: 'INVENTORY_API_URL', isPresent: true, isSensitive: true, safeValue: 'must-not-be-read' },
      ],
    }
    const result = findCorrelatedConfigurationDifferences({
      failedEvent: { status: 'failed', component: 'Inventory' },
      comparison: { ...comparison, mismatchedKeys: ['INVENTORY_API_URL'] },
      sourceEnvironment,
      targetEnvironment,
      sourceSnapshot: sensitiveSnapshot,
      targetSnapshot,
    })
    expect(result).toEqual([])
    expect(findCorrelatedConfigurationDifferences({ failedEvent: { status: 'succeeded', component: 'Inventory' }, comparison, sourceEnvironment, targetEnvironment, sourceSnapshot, targetSnapshot })).toEqual([])
  })
})
const genericComponentTokens = new Set(['api', 'service', 'worker', 'server', 'component', 'process', 'app', 'application'])

function tokens(value) {
  return String(value || '').match(/[a-z\d]+/gi)?.map((token) => token.toLowerCase()) || []
}

export function componentMatchesConfigKey(component, keyName) {
  const componentTokens = tokens(component).filter((token) => !genericComponentTokens.has(token))
  const keyTokens = new Set(tokens(keyName))
  return componentTokens.length > 0 && componentTokens.some((token) => keyTokens.has(token))
}

export function findCorrelatedConfigurationDifferences({ failedEvent, executionStatus = 'failed', comparison, sourceEnvironment, targetEnvironment, sourceSnapshot, targetSnapshot }) {
  const relevantEvent = executionStatus === 'failed'
    ? failedEvent?.status === 'failed'
    : executionStatus === 'stuck' && failedEvent?.status === 'running'
  if (!relevantEvent || !failedEvent.component) return []
  if (!comparison || comparison.comparisonStatus !== 'completed') return []

  const differences = [
    ...(comparison.mismatchedKeys || []).map((keyName) => [keyName, 'mismatched']),
    ...(comparison.missingKeys || []).map((keyName) => [keyName, 'missing']),
    ...(comparison.extraKeys || []).map((keyName) => [keyName, 'extra']),
  ]
  const sourceKeys = new Map((sourceSnapshot?.configurationKeys || []).map((key) => [key.keyName, key]))
  const targetKeys = new Map((targetSnapshot?.configurationKeys || []).map((key) => [key.keyName, key]))

  return differences.flatMap(([keyName, differenceType]) => {
    const sourceKey = sourceKeys.get(keyName)
    const targetKey = targetKeys.get(keyName)
    if (differenceType === 'mismatched') {
      if (!sourceKey || !targetKey || sourceKey.isSensitive || targetKey.isSensitive) return []
      if (sourceKey.safeValue === undefined || targetKey.safeValue === undefined || sourceKey.safeValue === targetKey.safeValue) return []
    } else if (sourceKey?.isPresent === targetKey?.isPresent) {
      return []
    }
    if (!componentMatchesConfigKey(failedEvent.component, keyName)) return []

    const environmentNames = []
    if (sourceKey?.isPresent) environmentNames.push(sourceEnvironment.name)
    if (targetKey?.isPresent) environmentNames.push(targetEnvironment.name)
    return [{ keyName, environmentNames, differenceType }]
  })
}
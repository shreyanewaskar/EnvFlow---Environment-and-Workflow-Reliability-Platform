const genericComponentTokens = new Set(['api', 'service', 'worker', 'server', 'component', 'process', 'app', 'application'])

function tokens(value) {
  return String(value || '').match(/[a-z\d]+/gi)?.map((token) => token.toLowerCase()) || []
}

export function componentMatchesConfigKey(component, keyName) {
  const componentTokens = tokens(component).filter((token) => !genericComponentTokens.has(token))
  const keyTokens = new Set(tokens(keyName))
  return componentTokens.length > 0 && componentTokens.some((token) => keyTokens.has(token))
}

export function findCorrelatedConfigurationDifferences({ failedEvent, comparison, sourceEnvironment, targetEnvironment, sourceSnapshot, targetSnapshot }) {
  if (!failedEvent || failedEvent.status !== 'failed' || !failedEvent.component) return []
  if (!comparison || comparison.comparisonStatus !== 'completed') return []

  const mismatchedKeys = new Set(comparison.mismatchedKeys || [])
  const sourceKeys = new Map((sourceSnapshot?.configurationKeys || []).map((key) => [key.keyName, key]))
  const targetKeys = new Map((targetSnapshot?.configurationKeys || []).map((key) => [key.keyName, key]))

  return [...mismatchedKeys].flatMap((keyName) => {
    const sourceKey = sourceKeys.get(keyName)
    const targetKey = targetKeys.get(keyName)
    if (!sourceKey || !targetKey || sourceKey.isSensitive || targetKey.isSensitive) return []
    if (sourceKey.safeValue === undefined || targetKey.safeValue === undefined || sourceKey.safeValue === targetKey.safeValue) return []
    if (!componentMatchesConfigKey(failedEvent.component, keyName)) return []

    const environmentNames = []
    if (sourceKey.isPresent) environmentNames.push(sourceEnvironment.name)
    if (targetKey.isPresent) environmentNames.push(targetEnvironment.name)
    return [{ keyName, environmentNames }]
  })
}
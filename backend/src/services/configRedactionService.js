import { isApprovedSafeValue, isSensitiveKey, valueLooksSensitive } from './configPolicy.js'

/**
 * Redacts parser entries into persistable metadata. The input values are deliberately
 * not copied into the result unless the key is allowlisted and the value looks safe.
 */
export function redactConfigurationEntries(entries) {
  return entries.map((entry) => {
    const { keyName } = entry
    const value = entry.value
    const sensitiveByName = isSensitiveKey(keyName)
    const suspiciousValue = valueLooksSensitive(value)
    const safeToCompare = isApprovedSafeValue(keyName, value)

    const metadata = {
      keyName,
      isPresent: true,
      isSensitive: sensitiveByName || suspiciousValue,
      ...(safeToCompare ? { safeValue: value } : {}),
    }
    entry.value = undefined
    return metadata
  })
}

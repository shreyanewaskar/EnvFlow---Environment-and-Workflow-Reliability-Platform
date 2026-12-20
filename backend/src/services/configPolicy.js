export const APPROVED_SAFE_KEYS = new Set([
  'NODE_ENV',
  'LOG_LEVEL',
  'PORT',
  'TIMEOUT_MINUTES',
  'FEATURE_FLAG',
  'PAYMENT_API_URL',
  'INVENTORY_API_URL',
])

const SENSITIVE_KEY_PATTERN = /(PASSWORD|PASSWD|SECRET|TOKEN|API[_-]?KEY|PRIVATE[_-]?KEY|CREDENTIAL)/i
const SENSITIVE_VALUE_PATTERN = /(\bBearer\s+\S+|-----BEGIN [A-Z ]*PRIVATE KEY-----|mongodb(?:\+srv)?:\/\/[^\s]+@|https?:\/\/[^\s/@:]+:[^\s/@]+@)/i
const SENSITIVE_QUERY_PARAMETER_PATTERN = /(?:^|[_-])(token|secret|password|api[_-]?key|credential)(?:$|[_-])/i

export function isSensitiveKey(keyName) {
  return SENSITIVE_KEY_PATTERN.test(keyName)
}

export function valueLooksSensitive(value) {
  if (SENSITIVE_VALUE_PATTERN.test(value)) return true
  try {
    const parsedUrl = new URL(value)
    return [...parsedUrl.searchParams.keys()].some((key) => SENSITIVE_QUERY_PARAMETER_PATTERN.test(key))
  } catch {
    return false
  }
}

export function isApprovedSafeValue(keyName, value) {
  return APPROVED_SAFE_KEYS.has(keyName)
    && !isSensitiveKey(keyName)
    && !valueLooksSensitive(value)
}

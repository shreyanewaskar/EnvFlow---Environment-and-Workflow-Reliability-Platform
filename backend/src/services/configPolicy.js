export const APPROVED_SAFE_KEYS = new Set([
  'LOG_LEVEL',
  'PAYMENT_API_VERSION',
  'PAYMENT_TIMEOUT_MS',
  'INVENTORY_SYNC_ENABLED',
  'FEATURE_NEW_CHECKOUT',
])

const SENSITIVE_KEY_PATTERN = /(PASSWORD|PASSWD|SECRET|TOKEN|API[_-]?KEY|PRIVATE[_-]?KEY|CREDENTIAL|CONNECTION[_-]?STRING|(?:^|[_-])(?:DATABASE|DB|MONGO|REDIS|BROKER|QUEUE|SERVICE)[_-]?(?:URL|URI|DSN|CONNECTION(?:[_-]?STRING)?)(?:$|[_-])|(?:^|[_-])(?:URL|URI|DSN)$)/i
const SENSITIVE_VALUE_PATTERN = /(\bBearer\s+\S+|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|mariadb|redis|rediss|amqp|amqps):\/\/\S+|https?:\/\/[^\s/@:]+:[^\s/@]+@)/i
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

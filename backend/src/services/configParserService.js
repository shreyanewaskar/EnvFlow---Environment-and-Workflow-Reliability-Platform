import { ApiError } from '../utils/ApiError.js'

const MAX_CONFIGURATION_KEYS = 1000
const MAX_VALUE_LENGTH = 2000

export function parseEnvFile(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new ApiError(400, 'INVALID_CONFIG_FILE', 'Configuration file could not be read.')
  }
  if (buffer.length === 0) {
    throw new ApiError(400, 'EMPTY_CONFIG_FILE', 'Configuration file is empty.')
  }

  const text = buffer.toString('utf8')
  if (text.includes('\u0000') || text.includes('\uFFFD')) {
    throw new ApiError(400, 'INVALID_CONFIG_FILE', 'Configuration file must be valid UTF-8 text.')
  }

  const entries = []
  const seenKeys = new Set()
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue

    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
    if (!match) {
      throw new ApiError(400, 'INVALID_CONFIG_FILE', 'Configuration file contains a malformed entry.')
    }

    const [, keyName, rawValue] = match
    if (seenKeys.has(keyName)) {
      throw new ApiError(400, 'INVALID_CONFIG_FILE', 'Configuration file contains duplicate keys.')
    }
    if (entries.length >= MAX_CONFIGURATION_KEYS) {
      throw new ApiError(400, 'CONFIG_TOO_LARGE', 'Configuration file contains too many keys.')
    }

    seenKeys.add(keyName)
    entries.push({
      keyName,
      // This value exists only during the request and is passed immediately to redaction.
      value: normalizeValue(rawValue),
    })
  }

  if (entries.length === 0) {
    throw new ApiError(400, 'EMPTY_CONFIG_FILE', 'Configuration file contains no configuration entries.')
  }

  return entries
}

function normalizeValue(rawValue) {
  const value = rawValue.trim()
  if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
    return value.slice(1, -1).slice(0, MAX_VALUE_LENGTH)
  }
  return value.slice(0, MAX_VALUE_LENGTH)
}

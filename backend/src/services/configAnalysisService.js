import { parseEnvFile } from './configParserService.js'
import { redactConfigurationEntries } from './configRedactionService.js'

/** Parse and redact one upload, then clear both parsed values and original bytes. */
export function analyzeConfigBuffer(buffer) {
  let entries = []
  try {
    entries = parseEnvFile(buffer)
    return redactConfigurationEntries(entries)
  } finally {
    for (const entry of entries) entry.value = undefined
    if (Buffer.isBuffer(buffer)) buffer.fill(0)
  }
}

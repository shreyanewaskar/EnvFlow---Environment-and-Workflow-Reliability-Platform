import { analyzeConfigBuffer } from './configAnalysisService.js'
import { createConfigSnapshot, listConfigSnapshots } from './configSnapshotService.js'
import { createConfigComparison, listConfigComparisons } from './configComparisonService.js'

// Keep existing controller imports stable while the domain logic stays separated.
export const createSnapshot = createConfigSnapshot
export const listSnapshots = listConfigSnapshots
export const createComparison = createConfigComparison
export const listComparisons = listConfigComparisons

// Unit callers receive metadata only; parsed values are redacted before returning.
export function sanitizeSnapshot(file) {
  return analyzeConfigBuffer(file.buffer)
}

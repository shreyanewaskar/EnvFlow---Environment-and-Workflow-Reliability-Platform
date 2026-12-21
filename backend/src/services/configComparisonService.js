import ConfigComparison from '../models/ConfigComparison.js'
import ConfigSnapshot from '../models/ConfigSnapshot.js'
import Environment from '../models/Environment.js'
import Project from '../models/Project.js'
import { isApprovedSafeValue } from './configPolicy.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'

function toPublicComparison(comparison, detailedResult) {
  const value = comparison.toObject ? comparison.toObject({ getters: false }) : comparison
  const result = detailedResult || value
  return {
    _id: value._id,
    projectId: value.projectId,
    sourceEnvironmentId: value.sourceEnvironmentId,
    targetEnvironmentId: value.targetEnvironmentId,
    sourceSnapshotId: value.sourceSnapshotId,
    targetSnapshotId: value.targetSnapshotId,
    comparisonStatus: value.comparisonStatus,
    createdAt: value.createdAt,
    missingKeys: result.missingKeys || [],
    extraKeys: result.extraKeys || [],
    matchingKeys: result.matchingKeys || [],
    mismatchedKeys: result.mismatchedKeys || [],
    uncomparedKeys: result.uncomparedKeys || [],
    uncomparedSensitiveKeys: result.uncomparedSensitiveKeys || [],
    summary: result.summary || { matching: 0, different: 0, missing: 0, notCompared: 0 },
    comparisonRows: (result.comparisonRows || []).map((row) => {
      const safe = !row.isSensitive && isApprovedSafeValue(row.keyName, row.sourceValue)
      const safeTarget = !row.isSensitive && isApprovedSafeValue(row.keyName, row.targetValue)
      return {
        keyName: row.keyName,
        sourcePresent: row.sourcePresent,
        targetPresent: row.targetPresent,
        isSensitive: row.isSensitive,
        status: row.status,
        ...(safe ? { sourceValue: row.sourceValue } : {}),
        ...(safeTarget ? { targetValue: row.targetValue } : {}),
      }
    }),
  }
}

export function compareConfigurationKeys(sourceKeys, targetKeys) {
  const source = new Map(sourceKeys.map((key) => [key.keyName, key]))
  const target = new Map(targetKeys.map((key) => [key.keyName, key]))

  const keyNames = [...new Set([...source.keys(), ...target.keys()])].sort()
  const summary = { matching: 0, different: 0, missing: 0, notCompared: 0 }
  const result = {
    missingKeys: [],
    extraKeys: [],
    matchingKeys: [],
    mismatchedKeys: [],
    uncomparedKeys: [],
    uncomparedSensitiveKeys: [],
    comparisonRows: [],
  }

  for (const keyName of keyNames) {
    const sourceKey = source.get(keyName)
    const targetKey = target.get(keyName)
    const sourcePresent = Boolean(sourceKey?.isPresent)
    const targetPresent = Boolean(targetKey?.isPresent)
    const sensitive = Boolean(sourceKey?.isSensitive || targetKey?.isSensitive)
    const sourceValue = !sensitive && sourceKey?.safeValue !== undefined && isApprovedSafeValue(keyName, sourceKey.safeValue) ? sourceKey.safeValue : undefined
    const targetValue = !sensitive && targetKey?.safeValue !== undefined && isApprovedSafeValue(keyName, targetKey.safeValue) ? targetKey.safeValue : undefined

    let status
    if (!sourcePresent || !targetPresent) {
      status = 'missing'
      summary.missing += 1
      if (sourcePresent) result.missingKeys.push(keyName)
      if (targetPresent) result.extraKeys.push(keyName)
    } else if (sensitive) {
      status = 'not-compared'
      summary.notCompared += 1
      result.uncomparedSensitiveKeys.push(keyName)
    } else if (sourceValue === undefined || targetValue === undefined) {
      status = 'not-compared'
      summary.notCompared += 1
      result.uncomparedKeys.push(keyName)
    } else if (sourceValue === targetValue) {
      status = 'matching'
      summary.matching += 1
      result.matchingKeys.push(keyName)
    } else {
      status = 'different'
      summary.different += 1
      result.mismatchedKeys.push(keyName)
    }

    result.comparisonRows.push({
      keyName,
      sourcePresent,
      targetPresent,
      isSensitive: sensitive,
      status,
      ...(sourceValue === undefined ? {} : { sourceValue }),
      ...(targetValue === undefined ? {} : { targetValue }),
    })
  }

  return { ...result, summary }
}

export async function createConfigComparison(projectId, { sourceEnvironmentId, targetEnvironmentId }) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  const environments = await Environment.find({
    _id: { $in: [sourceEnvironmentId, targetEnvironmentId] },
    projectId,
  }).select('_id')
  if (environments.length !== 2) throw new ApiError(404, 'ENVIRONMENT_NOT_FOUND', 'Both environments must belong to this project.')

  const [sourceSnapshot, targetSnapshot] = await Promise.all([
    ConfigSnapshot.findOne({ projectId, environmentId: sourceEnvironmentId }).sort({ createdAt: -1 }).select('+configurationKeys.safeValue'),
    ConfigSnapshot.findOne({ projectId, environmentId: targetEnvironmentId }).sort({ createdAt: -1 }).select('+configurationKeys.safeValue'),
  ])
  if (!sourceSnapshot || !targetSnapshot) {
    throw new ApiError(409, 'SNAPSHOT_REQUIRED', 'Both environments need a configuration snapshot before comparison.')
  }

  const result = compareConfigurationKeys(sourceSnapshot.configurationKeys, targetSnapshot.configurationKeys)
  const comparison = await ConfigComparison.create({
    projectId,
    sourceEnvironmentId,
    targetEnvironmentId,
    sourceSnapshotId: sourceSnapshot._id,
    targetSnapshotId: targetSnapshot._id,
    ...result,
    comparisonStatus: 'completed',
  })
  return toPublicComparison(comparison, result)
}

export async function listConfigComparisons(projectId, query) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  const [data, total] = await Promise.all([
    ConfigComparison.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ConfigComparison.countDocuments(filter),
  ])
  const detailedData = await Promise.all(data.map(async (comparison) => {
    const [sourceSnapshot, targetSnapshot] = await Promise.all([
      ConfigSnapshot.findOne({ _id: comparison.sourceSnapshotId, projectId }).select('+configurationKeys.safeValue'),
      ConfigSnapshot.findOne({ _id: comparison.targetSnapshotId, projectId }).select('+configurationKeys.safeValue'),
    ])
    if (!sourceSnapshot || !targetSnapshot) return toPublicComparison(comparison)
    return toPublicComparison(comparison, compareConfigurationKeys(sourceSnapshot.configurationKeys, targetSnapshot.configurationKeys))
  }))
  return { data: detailedData, pagination: paginationResult(page, limit, total) }
}

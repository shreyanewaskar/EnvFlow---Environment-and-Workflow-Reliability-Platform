import ConfigComparison from '../models/ConfigComparison.js'
import ConfigSnapshot from '../models/ConfigSnapshot.js'
import Environment from '../models/Environment.js'
import Project from '../models/Project.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'

export function compareConfigurationKeys(sourceKeys, targetKeys) {
  const source = new Map(sourceKeys.map((key) => [key.keyName, key]))
  const target = new Map(targetKeys.map((key) => [key.keyName, key]))

  const missingKeys = [...source.keys()].filter((keyName) => !target.has(keyName))
  const extraKeys = [...target.keys()].filter((keyName) => !source.has(keyName))
  const sharedKeys = [...source.keys()].filter((keyName) => target.has(keyName))
  const uncomparedSensitiveKeys = sharedKeys.filter((keyName) => (
    source.get(keyName).isSensitive || target.get(keyName).isSensitive
  ))
  const uncomparedKeys = sharedKeys.filter((keyName) => (
    !source.get(keyName).isSensitive
    && !target.get(keyName).isSensitive
    && (source.get(keyName).safeValue === undefined || target.get(keyName).safeValue === undefined)
  ))
  const mismatchedKeys = [...source.keys()].filter((keyName) => {
    const sourceKey = source.get(keyName)
    const targetKey = target.get(keyName)
    return targetKey
      && !sourceKey.isSensitive
      && !targetKey.isSensitive
      && sourceKey.safeValue !== undefined
      && targetKey.safeValue !== undefined
      && sourceKey.safeValue !== targetKey.safeValue
  })

  const matchingKeys = sharedKeys.filter((keyName) => (
    !source.get(keyName).isSensitive
    && !target.get(keyName).isSensitive
    && source.get(keyName).safeValue !== undefined
    && target.get(keyName).safeValue !== undefined
    && source.get(keyName).safeValue === target.get(keyName).safeValue
  ))

  return { missingKeys, extraKeys, matchingKeys, mismatchedKeys, uncomparedKeys, uncomparedSensitiveKeys }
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
  return ConfigComparison.create({
    projectId,
    sourceEnvironmentId,
    targetEnvironmentId,
    sourceSnapshotId: sourceSnapshot._id,
    targetSnapshotId: targetSnapshot._id,
    ...result,
    comparisonStatus: 'completed',
  })
}

export async function listConfigComparisons(projectId, query) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  const [data, total] = await Promise.all([
    ConfigComparison.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ConfigComparison.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

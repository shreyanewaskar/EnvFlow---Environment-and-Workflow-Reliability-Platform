import ConfigComparison from '../models/ConfigComparison.js'
import ConfigSnapshot from '../models/ConfigSnapshot.js'
import Environment from '../models/Environment.js'
import Project from '../models/Project.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'

const approvedSafeKeys = new Set(['NODE_ENV', 'LOG_LEVEL', 'PORT', 'TIMEOUT_MINUTES', 'FEATURE_FLAG'])
const sensitiveKeyPattern = /(secret|password|passwd|token|api[_-]?key|private|credential|connection[_-]?string|auth)/i
const sensitiveValuePattern = /(bearer\s+\S+|-----BEGIN [A-Z ]*PRIVATE KEY-----|mongodb(?:\+srv)?:\/\/[^\s]+@)/i

export function sanitizeSnapshot(file) {
  const text = file.buffer.toString('utf8')
  if (text.includes('\u0000')) throw new ApiError(400, 'INVALID_CONFIG_FILE', 'Configuration file must be text.')
  const entries = new Map()
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
    if (!match) throw new ApiError(400, 'INVALID_CONFIG_FILE', 'Configuration file contains an invalid entry.')
    const [, keyName, rawValue] = match
    if (entries.has(keyName)) throw new ApiError(400, 'INVALID_CONFIG_FILE', 'Configuration file contains duplicate keys.')
    const value = rawValue.replace(/^(['"])(.*)\1$/, '$2').trim()
    const sensitiveByName = sensitiveKeyPattern.test(keyName)
    const approved = approvedSafeKeys.has(keyName)
    const safeValue = !sensitiveByName && approved && !sensitiveValuePattern.test(value) ? value.slice(0, 2000) : undefined
    entries.set(keyName, {
      keyName,
      isPresent: true,
      isSensitive: sensitiveByName || (approved && sensitiveValuePattern.test(value)),
      ...(safeValue === undefined ? {} : { safeValue }),
    })
  }
  if (entries.size > 1000) throw new ApiError(400, 'CONFIG_TOO_LARGE', 'Configuration file may contain at most 1000 keys.')
  return [...entries.values()]
}

function publicSnapshot(snapshot) {
  const value = snapshot.toObject ? snapshot.toObject() : snapshot
  return {
    _id: value._id,
    projectId: value.projectId,
    environmentId: value.environmentId,
    uploadedFileName: value.uploadedFileName,
    configurationKeys: value.configurationKeys.map(({ keyName, isPresent, isSensitive }) => ({ keyName, isPresent, isSensitive })),
    createdAt: value.createdAt,
  }
}

export async function createSnapshot(environmentId, file) {
  if (!file) throw new ApiError(400, 'FILE_REQUIRED', 'A .env file is required in the "file" field.')
  const environment = await Environment.findById(environmentId)
  if (!environment) throw new ApiError(404, 'ENVIRONMENT_NOT_FOUND', 'Environment was not found.')
  const configurationKeys = sanitizeSnapshot(file)
  const snapshot = await ConfigSnapshot.create({
    projectId: environment.projectId,
    environmentId,
    uploadedFileName: file.originalname.split(/[\\/]/).pop().slice(0, 255),
    configurationKeys,
  })
  return publicSnapshot(snapshot)
}

export async function listSnapshots(environmentId, query) {
  if (!await Environment.exists({ _id: environmentId })) throw new ApiError(404, 'ENVIRONMENT_NOT_FOUND', 'Environment was not found.')
  const { page, limit, skip } = getPagination(query)
  const filter = { environmentId }
  const [snapshots, total] = await Promise.all([
    ConfigSnapshot.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ConfigSnapshot.countDocuments(filter),
  ])
  return { data: snapshots.map(publicSnapshot), pagination: paginationResult(page, limit, total) }
}

export async function createComparison(projectId, { sourceEnvironmentId, targetEnvironmentId }) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  const environments = await Environment.find({ _id: { $in: [sourceEnvironmentId, targetEnvironmentId] }, projectId })
  if (environments.length !== 2) throw new ApiError(404, 'ENVIRONMENT_NOT_FOUND', 'Both environments must belong to this project.')
  const [source, target] = await Promise.all([
    ConfigSnapshot.findOne({ projectId, environmentId: sourceEnvironmentId }).sort({ createdAt: -1 }).select('+configurationKeys.safeValue'),
    ConfigSnapshot.findOne({ projectId, environmentId: targetEnvironmentId }).sort({ createdAt: -1 }).select('+configurationKeys.safeValue'),
  ])
  if (!source || !target) throw new ApiError(409, 'SNAPSHOT_REQUIRED', 'Both environments need a configuration snapshot before comparison.')
  const sourceKeys = new Map(source.configurationKeys.map((key) => [key.keyName, key]))
  const targetKeys = new Map(target.configurationKeys.map((key) => [key.keyName, key]))
  const missingKeys = [...sourceKeys.keys()].filter((key) => !targetKeys.has(key))
  const extraKeys = [...targetKeys.keys()].filter((key) => !sourceKeys.has(key))
  const mismatchedKeys = [...sourceKeys.keys()].filter((key) => {
    const left = sourceKeys.get(key)
    const right = targetKeys.get(key)
    return right && left.safeValue !== undefined && right.safeValue !== undefined && left.safeValue !== right.safeValue
  })
  return ConfigComparison.create({
    projectId,
    sourceEnvironmentId,
    targetEnvironmentId,
    sourceSnapshotId: source._id,
    targetSnapshotId: target._id,
    missingKeys,
    extraKeys,
    mismatchedKeys,
    comparisonStatus: 'completed',
  })
}

export async function listComparisons(projectId, query) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  const [data, total] = await Promise.all([
    ConfigComparison.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ConfigComparison.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}
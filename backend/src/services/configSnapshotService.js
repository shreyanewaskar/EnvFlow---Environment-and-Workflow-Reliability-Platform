import ConfigSnapshot from '../models/ConfigSnapshot.js'
import Environment from '../models/Environment.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'
import { isApprovedSafeValue, isSensitiveKey, valueLooksSensitive } from './configPolicy.js'
import { analyzeConfigBuffer } from './configAnalysisService.js'

export function toPublicSnapshot(snapshot) {
  const value = snapshot.toObject ? snapshot.toObject() : snapshot
  return {
    _id: value._id,
    projectId: value.projectId,
    environmentId: value.environmentId,
    uploadedFileName: value.uploadedFileName,
    configurationKeys: value.configurationKeys.map(({ keyName, isPresent, isSensitive, safeValue }) => ({
      keyName,
      isPresent,
      isSensitive: isSensitive || isSensitiveKey(keyName) || (safeValue !== undefined && valueLooksSensitive(safeValue)),
      ...(!isSensitive && !isSensitiveKey(keyName) && isPresent && safeValue !== undefined && isApprovedSafeValue(keyName, safeValue)
        ? { safeValue }
        : {}),
    })),
    createdAt: value.createdAt,
  }
}

export async function createConfigSnapshot(environmentId, file) {
  if (!file) throw new ApiError(400, 'FILE_REQUIRED', 'A .env file is required in the "file" field.')
  const environment = await Environment.findById(environmentId)
  if (!environment) throw new ApiError(404, 'ENVIRONMENT_NOT_FOUND', 'Environment was not found.')

  // The coordinator clears original upload bytes and parsed values before persistence.
  const configurationKeys = analyzeConfigBuffer(file.buffer)
  const uploadedFileName = (file.originalname.split(/[\\/]/).pop() || 'configuration.env').slice(0, 255)
  const snapshot = await ConfigSnapshot.create({
    projectId: environment.projectId,
    environmentId,
    uploadedFileName,
    configurationKeys,
  })
  return toPublicSnapshot(snapshot)
}

export async function listConfigSnapshots(environmentId, query) {
  if (!await Environment.exists({ _id: environmentId })) throw new ApiError(404, 'ENVIRONMENT_NOT_FOUND', 'Environment was not found.')
  const { page, limit, skip } = getPagination(query)
  const filter = { environmentId }
  const [snapshots, total] = await Promise.all([
    ConfigSnapshot.find(filter).select('+configurationKeys.safeValue').sort({ createdAt: -1 }).skip(skip).limit(limit),
    ConfigSnapshot.countDocuments(filter),
  ])
  return { data: snapshots.map(toPublicSnapshot), pagination: paginationResult(page, limit, total) }
}

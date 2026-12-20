import ConfigComparison from '../models/ConfigComparison.js'
import ConfigSnapshot from '../models/ConfigSnapshot.js'
import Environment from '../models/Environment.js'
import Project from '../models/Project.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'

export async function createEnvironment(projectId, data) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  return Environment.create({ ...data, projectId })
}

export async function listEnvironments(projectId, query) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  const [data, total] = await Promise.all([
    Environment.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Environment.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

export async function deleteEnvironment(environmentId) {
  const environment = await Environment.findById(environmentId)
  if (!environment) throw new ApiError(404, 'ENVIRONMENT_NOT_FOUND', 'Environment was not found.')
  const referenced = await Promise.all([
    ConfigSnapshot.exists({ environmentId }),
    ConfigComparison.exists({ $or: [{ sourceEnvironmentId: environmentId }, { targetEnvironmentId: environmentId }] }),
  ])
  if (referenced.some(Boolean)) throw new ApiError(409, 'ENVIRONMENT_IN_USE', 'Environment has configuration history and cannot be deleted.')
  await environment.deleteOne()
}
import mongoose from 'mongoose'
import Alert from '../models/Alert.js'
import ConfigComparison from '../models/ConfigComparison.js'
import ConfigSnapshot from '../models/ConfigSnapshot.js'
import Environment from '../models/Environment.js'
import Feature from '../models/Feature.js'
import Investigation from '../models/Investigation.js'
import Project from '../models/Project.js'
import Requirement from '../models/Requirement.js'
import TestCase from '../models/TestCase.js'
import TestExecution from '../models/TestExecution.js'
import User from '../models/User.js'
import Workflow from '../models/Workflow.js'
import WorkflowEvent from '../models/WorkflowEvent.js'
import WorkflowExecution from '../models/WorkflowExecution.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'

export async function createProject(data, ownerId) {
  if (!await User.exists({ _id: ownerId })) throw new ApiError(404, 'OWNER_NOT_FOUND', 'Project owner was not found.')
  const project = await Project.create({ ...data, ownerId })
  return project
}

export async function listProjects(query, ownerId) {
  const { page, limit, skip } = getPagination(query)
  const filter = { ownerId }
  const [data, total] = await Promise.all([
    Project.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Project.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

export async function getProject(projectId) {
  const project = await Project.findById(projectId)
  if (!project) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  return project
}

export async function updateProject(projectId, changes) {
  const project = await Project.findById(projectId)
  if (!project) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  Object.assign(project, changes)
  await project.save()
  return project
}

export async function deleteProject(projectId) {
  const project = await Project.findById(projectId)
  if (!project) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  const session = await mongoose.startSession()
  try {
    await session.withTransaction(async () => {
      const executions = await WorkflowExecution.find({ projectId }).select('_id').session(session)
      const executionIds = executions.map(({ _id }) => _id)
      await Promise.all([
        Environment.deleteMany({ projectId }).session(session),
        ConfigSnapshot.deleteMany({ projectId }).session(session),
        ConfigComparison.deleteMany({ projectId }).session(session),
        Workflow.deleteMany({ projectId }).session(session),
        WorkflowEvent.deleteMany({ executionId: { $in: executionIds } }).session(session),
        WorkflowExecution.deleteMany({ projectId }).session(session),
        Alert.deleteMany({ projectId }).session(session),
        Investigation.deleteMany({ projectId }).session(session),
        TestExecution.deleteMany({ projectId }).session(session),
        TestCase.deleteMany({ projectId }).session(session),
        Requirement.deleteMany({ projectId }).session(session),
        Feature.deleteMany({ projectId }).session(session),
      ])
      await Project.deleteOne({ _id: projectId }).session(session)
    })
  } finally {
    await session.endSession()
  }
}
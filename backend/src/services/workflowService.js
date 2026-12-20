import mongoose from 'mongoose'
import Workflow from '../models/Workflow.js'
import WorkflowExecution from '../models/WorkflowExecution.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'

export async function createWorkflow(projectId, data) {
  const latest = await Workflow.findOne({ projectId, name: data.name }).sort({ version: -1 })
  const workflowKey = latest?.workflowKey || (await Workflow.create({
    ...data,
    projectId,
    workflowKey: new Workflow()._id,
    version: 1,
  })).workflowKey
  if (latest) throw new ApiError(409, 'WORKFLOW_NAME_EXISTS', 'A workflow with this name already exists in this project.')
  return Workflow.findOne({ projectId, workflowKey, version: 1 })
}

export async function listWorkflows(projectId, query) {
  const { page, limit, skip } = getPagination(query)
  const pipeline = [
    { $match: { projectId: new mongoose.Types.ObjectId(projectId) } },
    { $sort: { version: -1 } },
    ...(query.latestOnly ? [{ $group: { _id: '$workflowKey', latest: { $first: '$$ROOT' } } }, { $replaceRoot: { newRoot: '$latest' } }] : []),
    { $sort: { name: 1 } },
    { $skip: skip },
    { $limit: limit },
  ]
  const [data, total] = await Promise.all([
    Workflow.aggregate(pipeline),
    query.latestOnly
      ? Workflow.distinct('workflowKey', { projectId }).then((keys) => keys.length)
      : Workflow.countDocuments({ projectId }),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

export async function getWorkflow(workflowId) {
  const workflow = await Workflow.findById(workflowId)
  if (!workflow) throw new ApiError(404, 'WORKFLOW_NOT_FOUND', 'Workflow was not found.')
  return workflow
}

export async function updateWorkflow(workflowId, data) {
  const current = await getWorkflow(workflowId)
  const latest = await Workflow.findOne({ workflowKey: current.workflowKey }).sort({ version: -1 })
  if (latest._id.toString() !== current._id.toString()) throw new ApiError(409, 'WORKFLOW_VERSION_STALE', 'Only the latest workflow version can be edited.')
  const duplicate = await Workflow.exists({ projectId: current.projectId, name: data.name, workflowKey: { $ne: current.workflowKey } })
  if (duplicate) throw new ApiError(409, 'WORKFLOW_NAME_EXISTS', 'A workflow with this name already exists in this project.')
  return Workflow.create({ ...data, projectId: current.projectId, workflowKey: current.workflowKey, version: current.version + 1 })
}

export async function deleteWorkflow(workflowId) {
  const workflow = await getWorkflow(workflowId)
  if (await WorkflowExecution.exists({ workflowId })) throw new ApiError(409, 'WORKFLOW_IN_USE', 'Workflow version has execution history and cannot be deleted.')
  await workflow.deleteOne()
}
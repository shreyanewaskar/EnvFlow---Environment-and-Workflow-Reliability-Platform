import mongoose from 'mongoose'
import Alert from '../models/Alert.js'
import ConfigComparison from '../models/ConfigComparison.js'
import Environment from '../models/Environment.js'
import Project from '../models/Project.js'
import WorkflowExecution from '../models/WorkflowExecution.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'
import { markStuckExecutions } from './executionService.js'

export async function getProjectDashboard(projectId) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  await markStuckExecutions(projectId)
  const [environments, comparisons, executions, openAlerts, recentExecutions, recentAlerts] = await Promise.all([
    Environment.countDocuments({ projectId }),
    ConfigComparison.find({ projectId }).sort({ createdAt: -1 }).limit(10),
    WorkflowExecution.aggregate([
      { $match: { projectId: new mongoose.Types.ObjectId(projectId) } },
      { $group: { _id: '$executionStatus', count: { $sum: 1 } } },
    ]),
    Alert.countDocuments({ projectId, isResolved: false }),
    WorkflowExecution.find({ projectId }).sort({ createdAt: -1 }).limit(10),
    Alert.find({ projectId }).sort({ createdAt: -1 }).limit(10),
  ])
  return {
    statistics: {
      environmentCount: environments,
      executionCounts: Object.fromEntries(executions.map(({ _id, count }) => [_id, count])),
      openAlertCount: openAlerts,
    },
    configurationIssues: comparisons,
    recentExecutions,
    recentAlerts,
  }
}

export async function listProjectAlerts(projectId, query) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  const [data, total] = await Promise.all([
    Alert.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Alert.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

export async function resolveAlert(alertId) {
  const alert = await Alert.findByIdAndUpdate(alertId, { $set: { isResolved: true } }, { new: true, runValidators: true })
  if (!alert) throw new ApiError(404, 'ALERT_NOT_FOUND', 'Alert was not found.')
  return alert
}
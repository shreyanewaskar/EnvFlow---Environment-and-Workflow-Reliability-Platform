import Alert from '../models/Alert.js'
import Environment from '../models/Environment.js'
import Project from '../models/Project.js'
import Workflow from '../models/Workflow.js'
import WorkflowExecution from '../models/WorkflowExecution.js'
import User from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

function notFound() {
  return new ApiError(404, 'RESOURCE_NOT_FOUND', 'The requested resource was not found.')
}

async function userOwnsProject(projectId, userId) {
  return Boolean(await Project.exists({ _id: projectId, ownerId: userId }))
}

export async function authorizeProject(request, response, next) {
  if (!await User.exists({ _id: request.user.id }) || !await userOwnsProject(request.params.projectId, request.user.id)) return next(notFound())
  return next()
}

export async function authorizeEnvironment(request, response, next) {
  const environment = await Environment.findById(request.params.environmentId).select('projectId')
  if (!environment || !await userOwnsProject(environment.projectId, request.user.id)) return next(notFound())
  return next()
}

export async function authorizeWorkflow(request, response, next) {
  const workflow = await Workflow.findById(request.params.workflowId).select('projectId')
  if (!workflow || !await userOwnsProject(workflow.projectId, request.user.id)) return next(notFound())
  return next()
}

export async function authorizeExecution(request, response, next) {
  const execution = await WorkflowExecution.findById(request.params.executionId).select('projectId')
  if (!execution || !await userOwnsProject(execution.projectId, request.user.id)) return next(notFound())
  return next()
}

export async function authorizeAlert(request, response, next) {
  const alert = await Alert.findById(request.params.alertId).select('projectId')
  if (!alert || !await userOwnsProject(alert.projectId, request.user.id)) return next(notFound())
  return next()
}

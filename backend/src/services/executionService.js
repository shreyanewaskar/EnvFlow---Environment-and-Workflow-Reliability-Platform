import Alert from '../models/Alert.js'
import Workflow from '../models/Workflow.js'
import WorkflowEvent from '../models/WorkflowEvent.js'
import WorkflowExecution from '../models/WorkflowExecution.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'
import { calculateExecutionStatus, getStepStatuses, validateEventTransition, validateStepOrder } from './workflowMonitoringService.js'

const terminalStatuses = ['succeeded', 'failed', 'stuck', 'incomplete']

function redactMessage(message) {
  return message
    .replace(/((?:password|secret|token|api[_-]?key|authorization)\s*[:=]\s*)[^\s,;]+/gi, '$1[redacted]')
    .replace(/\bBearer\s+\S+/gi, 'Bearer [redacted]')
    .slice(0, 1000)
}

export async function createExecution(workflowId) {
  const workflow = await Workflow.findById(workflowId)
  if (!workflow) throw new ApiError(404, 'WORKFLOW_NOT_FOUND', 'Workflow was not found.')
  return WorkflowExecution.create({
    projectId: workflow.projectId,
    workflowId: workflow._id,
    workflowVersion: workflow.version,
    executionStatus: 'queued',
  })
}

export async function recordEvent(executionId, data) {
  const execution = await WorkflowExecution.findById(executionId)
  if (!execution) throw new ApiError(404, 'EXECUTION_NOT_FOUND', 'Execution was not found.')
  if (data.eventId) {
    const duplicate = await WorkflowEvent.findOne({ executionId, eventId: data.eventId })
    if (duplicate) return { execution, event: duplicate, duplicate: true }
  }
  if (terminalStatuses.includes(execution.executionStatus)) throw new ApiError(409, 'EXECUTION_FINISHED', 'Events cannot be added to a completed execution.')
  const workflow = await Workflow.findById(execution.workflowId)
  const step = workflow.steps.find((item) => item.stepId === data.stepId)
  if (!step) throw new ApiError(400, 'UNKNOWN_WORKFLOW_STEP', 'Step ID is not in this workflow version.')

  const timestamp = data.timestamp || new Date()
  if (timestamp.getTime() > Date.now() + 300000) throw new ApiError(400, 'INVALID_EVENT_TIME', 'Event timestamp cannot be more than five minutes in the future.')
  if (execution.lastEventAt && timestamp < execution.lastEventAt) throw new ApiError(400, 'EVENT_OUT_OF_ORDER', 'Event timestamp cannot precede the last recorded event.')
  const previousEvents = await WorkflowEvent.find({ executionId }).sort({ timestamp: 1 })
  const currentStepStatus = getStepStatuses(workflow, previousEvents)[step.stepId]
  validateEventTransition(currentStepStatus, data.status)
  validateStepOrder(workflow, step.stepId, previousEvents)

  let event
  try {
    event = await WorkflowEvent.create({
      executionId,
      eventId: data.eventId,
      stepId: step.stepId,
      stepName: step.stepName,
      component: step.component,
      status: data.status,
      message: redactMessage(data.message),
      timestamp,
    })
  } catch (error) {
    if (error.code !== 11000 || !data.eventId) throw error
    const duplicate = await WorkflowEvent.findOne({ executionId, eventId: data.eventId })
    if (duplicate) return { execution, event: duplicate, duplicate: true }
    throw error
  }

  const events = [...previousEvents, event]
  const status = calculateExecutionStatus(workflow, events)
  execution.executionStatus = status
  execution.startedAt ||= timestamp
  execution.lastEventAt = timestamp
  execution.completedAt = terminalStatuses.includes(status) ? timestamp : null
  await execution.save()

  if (status === 'failed' || status === 'incomplete') {
    const alertType = status === 'failed' ? 'workflow_failed' : 'workflow_incomplete'
    await Alert.updateOne({ executionId, alertType }, { $setOnInsert: {
      projectId: execution.projectId,
      executionId,
      alertType,
      severity: status === 'failed' ? 'critical' : 'warning',
      message: status === 'failed' ? 'A workflow step failed.' : 'A required workflow step was skipped.',
    } }, { upsert: true })
  }
  return { execution, event, duplicate: false }
}

export async function getExecution(executionId) {
  const execution = await WorkflowExecution.findById(executionId)
  if (!execution) throw new ApiError(404, 'EXECUTION_NOT_FOUND', 'Execution was not found.')
  const [workflow, events] = await Promise.all([
    Workflow.findById(execution.workflowId),
    WorkflowEvent.find({ executionId }).sort({ timestamp: 1 }),
  ])
  return { ...execution.toJSON(), workflow, events, stepStatuses: getStepStatuses(workflow, events) }
}

export async function listExecutions(projectId, query) {
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  const [data, total] = await Promise.all([
    WorkflowExecution.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    WorkflowExecution.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}

export async function markStuckExecutions(projectId) {
  const running = await WorkflowExecution.find({ projectId, executionStatus: 'running' })
  let marked = 0
  for (const execution of running) {
    const workflow = await Workflow.findById(execution.workflowId)
    const lastActivity = execution.lastEventAt || execution.startedAt
    if (!lastActivity || Date.now() - lastActivity.getTime() < workflow.timeoutMinutes * 60000) continue
    const result = await WorkflowExecution.updateOne(
      { _id: execution._id, executionStatus: 'running' },
      { $set: { executionStatus: 'stuck', completedAt: new Date() } },
    )
    if (result.modifiedCount) {
      marked += 1
      await Alert.updateOne({ executionId: execution._id, alertType: 'workflow_stuck' }, { $setOnInsert: {
        projectId,
        executionId: execution._id,
        alertType: 'workflow_stuck',
        severity: 'warning',
        message: 'Workflow execution exceeded its configured timeout without a recent event.',
      } }, { upsert: true })
    }
  }
  return marked
}
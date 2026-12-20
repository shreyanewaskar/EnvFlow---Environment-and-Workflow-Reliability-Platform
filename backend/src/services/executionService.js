import Alert from '../models/Alert.js'
import Workflow from '../models/Workflow.js'
import WorkflowEvent from '../models/WorkflowEvent.js'
import WorkflowExecution from '../models/WorkflowExecution.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'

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
  if (terminalStatuses.includes(execution.executionStatus)) throw new ApiError(409, 'EXECUTION_FINISHED', 'Events cannot be added to a completed execution.')
  const workflow = await Workflow.findById(execution.workflowId)
  const step = workflow.steps.find((item) => item.stepId === data.stepId)
  if (!step) throw new ApiError(400, 'UNKNOWN_WORKFLOW_STEP', 'Step ID is not in this workflow version.')

  const timestamp = data.timestamp || new Date()
  if (timestamp.getTime() > Date.now() + 300000) throw new ApiError(400, 'INVALID_EVENT_TIME', 'Event timestamp cannot be more than five minutes in the future.')
  if (execution.lastEventAt && timestamp < execution.lastEventAt) throw new ApiError(400, 'EVENT_OUT_OF_ORDER', 'Event timestamp cannot precede the last recorded event.')
  await WorkflowEvent.create({
    executionId,
    stepId: step.stepId,
    stepName: step.stepName,
    component: step.component,
    status: data.status,
    message: redactMessage(data.message),
    timestamp,
  })

  const events = await WorkflowEvent.find({ executionId }).sort({ timestamp: 1 })
  const latestByStep = new Map()
  for (const event of events) latestByStep.set(event.stepId, event.status)
  const hasFailed = [...latestByStep.values()].includes('failed')
  const allFinished = workflow.steps.every((workflowStep) => ['succeeded', 'failed', 'skipped'].includes(latestByStep.get(workflowStep.stepId)))
  const hasRequiredSkipped = workflow.steps.some((workflowStep) => workflowStep.isRequired && latestByStep.get(workflowStep.stepId) === 'skipped')
  const status = hasFailed ? 'failed' : allFinished ? (hasRequiredSkipped ? 'incomplete' : 'succeeded') : 'running'

  execution.executionStatus = status
  execution.startedAt ||= timestamp
  execution.lastEventAt = timestamp
  execution.completedAt = terminalStatuses.includes(status) ? timestamp : null
  await execution.save()

  if (status === 'failed' || status === 'incomplete') {
    await Alert.create({
      projectId: execution.projectId,
      executionId,
      alertType: status === 'failed' ? 'workflow_failed' : 'workflow_incomplete',
      severity: status === 'failed' ? 'critical' : 'warning',
      message: status === 'failed' ? 'A workflow step failed.' : 'A required workflow step was skipped.',
    })
  }
  return { execution, event: events.at(-1) }
}

export async function getExecution(executionId) {
  const execution = await WorkflowExecution.findById(executionId)
  if (!execution) throw new ApiError(404, 'EXECUTION_NOT_FOUND', 'Execution was not found.')
  const [workflow, events] = await Promise.all([
    Workflow.findById(execution.workflowId),
    WorkflowEvent.find({ executionId }).sort({ timestamp: 1 }),
  ])
  return { ...execution.toJSON(), workflow, events }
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
      await Alert.create({
        projectId,
        executionId: execution._id,
        alertType: 'workflow_stuck',
        severity: 'warning',
        message: 'Workflow execution exceeded its configured timeout without a recent event.',
      })
    }
  }
  return marked
}
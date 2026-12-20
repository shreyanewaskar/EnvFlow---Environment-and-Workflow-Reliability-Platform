import { ApiError } from '../utils/ApiError.js'

const terminalStepStatuses = new Set(['succeeded', 'failed', 'skipped'])
const allowedTransitions = {
  pending: new Set(['running', 'succeeded', 'failed', 'skipped']),
  running: new Set(['succeeded', 'failed']),
  succeeded: new Set(),
  failed: new Set(),
  skipped: new Set(),
}

export function getStepStatuses(workflow, events) {
  const latestByStep = new Map()
  for (const event of [...events].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))) {
    latestByStep.set(event.stepId, event.status)
  }
  return Object.fromEntries(workflow.steps.map((step) => [step.stepId, latestByStep.get(step.stepId) || 'pending']))
}

export function calculateExecutionStatus(workflow, events) {
  const stepStatuses = getStepStatuses(workflow, events)
  const hasFailed = workflow.steps.some((step) => stepStatuses[step.stepId] === 'failed')
  if (hasFailed) return 'failed'

  const allFinished = workflow.steps.every((step) => terminalStepStatuses.has(stepStatuses[step.stepId]))
  if (allFinished) {
    const requiredStepSkipped = workflow.steps.some((step) => step.isRequired && stepStatuses[step.stepId] === 'skipped')
    return requiredStepSkipped ? 'incomplete' : 'succeeded'
  }

  return events.length > 0 ? 'running' : 'queued'
}

export function validateEventTransition(currentStatus, nextStatus) {
  if (!allowedTransitions[currentStatus]?.has(nextStatus)) {
    throw new ApiError(409, 'INVALID_EVENT_TRANSITION', `Step cannot transition from ${currentStatus} to ${nextStatus}.`)
  }
}

export function validateStepOrder(workflow, stepId, events) {
  const step = workflow.steps.find((item) => item.stepId === stepId)
  const precedingSteps = workflow.steps.filter((item) => item.sequence < step.sequence)
  const stepStatuses = getStepStatuses(workflow, events)
  const failedRequiredStep = precedingSteps.find((item) => item.isRequired && stepStatuses[item.stepId] === 'failed')
  if (failedRequiredStep) {
    throw new ApiError(409, 'DEPENDENT_STEP_BLOCKED', 'A later step cannot run after a required workflow step failed.')
  }
  const unfinishedStep = precedingSteps.find((item) => !terminalStepStatuses.has(stepStatuses[item.stepId]))
  if (unfinishedStep) {
    throw new ApiError(409, 'STEP_ORDER_VIOLATION', 'Workflow steps must be reported in sequence.')
  }
}
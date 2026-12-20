import { jest } from '@jest/globals'
import { calculateExecutionStatus, getStepStatuses, validateEventTransition, validateStepOrder } from '../src/services/workflowMonitoringService.js'

const workflow = {
  steps: [
    { stepId: 'order', stepName: 'Order created', component: 'orders', sequence: 1, isRequired: true },
    { stepId: 'payment', stepName: 'Payment processed', component: 'payments', sequence: 2, isRequired: true },
    { stepId: 'inventory', stepName: 'Inventory reserved', component: 'inventory', sequence: 3, isRequired: true },
  ],
}

describe('workflow event state calculation', () => {
  it('marks execution succeeded when all required steps succeed', () => {
    const events = workflow.steps.map((step, index) => ({ stepId: step.stepId, status: 'succeeded', timestamp: new Date(index + 1) }))

    expect(calculateExecutionStatus(workflow, events)).toBe('succeeded')
    expect(getStepStatuses(workflow, events)).toEqual({ order: 'succeeded', payment: 'succeeded', inventory: 'succeeded' })
  })

  it('marks execution failed as soon as a step fails', () => {
    const events = [
      { stepId: 'order', status: 'succeeded', timestamp: new Date(1) },
      { stepId: 'payment', status: 'failed', timestamp: new Date(2) },
    ]

    expect(calculateExecutionStatus(workflow, events)).toBe('failed')
    expect(() => validateStepOrder(workflow, 'inventory', events)).toThrow('A later step cannot run after a required workflow step failed.')
  })

  it('marks an execution incomplete when a required step is skipped', () => {
    const events = [
      { stepId: 'order', status: 'succeeded', timestamp: new Date(1) },
      { stepId: 'payment', status: 'skipped', timestamp: new Date(2) },
      { stepId: 'inventory', status: 'succeeded', timestamp: new Date(3) },
    ]

    expect(calculateExecutionStatus(workflow, events)).toBe('incomplete')
  })

  it('rejects invalid step status transitions', () => {
    expect(() => validateEventTransition('succeeded', 'running')).toThrow('Step cannot transition from succeeded to running.')
    expect(() => validateEventTransition('running', 'pending')).toThrow('Step cannot transition from running to pending.')
  })
})

describe('execution event processing', () => {
  let recordEvent
  let markStuckExecutions
  let Workflow
  let WorkflowEvent
  let WorkflowExecution
  let Alert

  beforeAll(async () => {
    Workflow = { findById: jest.fn() }
    WorkflowEvent = { findOne: jest.fn(), find: jest.fn(), create: jest.fn() }
    WorkflowExecution = { findById: jest.fn(), find: jest.fn(), updateOne: jest.fn() }
    Alert = { updateOne: jest.fn() }
    jest.unstable_mockModule('../src/models/Workflow.js', () => ({ default: Workflow }))
    jest.unstable_mockModule('../src/models/WorkflowEvent.js', () => ({ default: WorkflowEvent }))
    jest.unstable_mockModule('../src/models/WorkflowExecution.js', () => ({ default: WorkflowExecution }))
    jest.unstable_mockModule('../src/models/Alert.js', () => ({ default: Alert }))
    ;({ recordEvent, markStuckExecutions } = await import('../src/services/executionService.js'))
  })

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns a previously accepted event for duplicate event IDs', async () => {
    const execution = { _id: 'exec-1', executionStatus: 'running' }
    const existingEvent = { _id: 'event-1', eventId: 'source-event-1', status: 'running' }
    WorkflowExecution.findById.mockResolvedValue(execution)
    WorkflowEvent.findOne.mockResolvedValue(existingEvent)

    const result = await recordEvent('exec-1', { eventId: 'source-event-1', stepId: 'order', status: 'running' })

    expect(result).toEqual({ execution, event: existingEvent, duplicate: true })
    expect(WorkflowEvent.create).not.toHaveBeenCalled()
  })

  it('rejects events that reference a step outside the workflow version', async () => {
    WorkflowExecution.findById.mockResolvedValue({ _id: 'exec-unknown', workflowId: 'wf-unknown', executionStatus: 'queued' })
    Workflow.findById.mockResolvedValue({ steps: [{ stepId: 'known-step' }] })

    await expect(recordEvent('exec-unknown', { stepId: 'unknown-step', status: 'running' }))
      .rejects.toMatchObject({ statusCode: 400, code: 'UNKNOWN_WORKFLOW_STEP' })
    expect(WorkflowEvent.create).not.toHaveBeenCalled()
  })

  it('marks timed-out executions stuck and creates an idempotent alert', async () => {
    const execution = { _id: 'exec-2', workflowId: 'wf-1', lastEventAt: new Date(0), startedAt: new Date(0) }
    WorkflowExecution.find.mockResolvedValue([execution])
    Workflow.findById.mockResolvedValue({ timeoutMinutes: 1 })
    WorkflowExecution.updateOne.mockResolvedValueOnce({ modifiedCount: 1 }).mockResolvedValueOnce({ modifiedCount: 0 })
    Alert.updateOne.mockResolvedValue({ upsertedCount: 1 })

    const marked = await markStuckExecutions('project-1')
    const retried = await markStuckExecutions('project-1')

    expect(marked).toBe(1)
    expect(retried).toBe(0)
    expect(WorkflowExecution.updateOne).toHaveBeenCalledWith(
      { _id: 'exec-2', executionStatus: 'running' },
      { $set: { executionStatus: 'stuck', completedAt: expect.any(Date) } },
    )
    expect(Alert.updateOne).toHaveBeenCalledTimes(1)
    expect(Alert.updateOne).toHaveBeenCalledWith(
      { executionId: 'exec-2', alertType: 'workflow_stuck' },
      { $setOnInsert: expect.objectContaining({ severity: 'warning' }) },
      { upsert: true },
    )
  })
})
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ExecutionsPage from './ExecutionsPage.jsx'
import { getExecution, listExecutionProjects, listExecutions } from '../services/executionApi.js'

jest.mock('../services/executionApi.js', () => ({
  listExecutionProjects: jest.fn(),
  listExecutions: jest.fn(),
  getExecution: jest.fn(),
}))

const projectId = '507f1f77bcf86cd799439011'
const ownerId = '507f1f77bcf86cd799439012'
const executionId = '507f1f77bcf86cd799439013'

describe('Execution Monitoring page', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('envflow.ownerId', ownerId)
    localStorage.setItem('envflow.projectId', projectId)
    jest.clearAllMocks()
    listExecutionProjects.mockResolvedValue([{ _id: projectId, name: 'Orders API' }])
    listExecutions.mockResolvedValue([{ _id: executionId, workflowId: 'wf-1', workflowVersion: 2, executionStatus: 'failed', startedAt: '2026-12-20T10:00:00Z' }])
    getExecution.mockResolvedValue({
      _id: executionId,
      workflowVersion: 2,
      executionStatus: 'failed',
      startedAt: '2026-12-20T10:00:00Z',
      completedAt: '2026-12-20T10:02:00Z',
      lastEventAt: '2026-12-20T10:02:00Z',
      workflow: { name: 'Order processing', steps: [
        { stepId: 'create', stepName: 'Order created', component: 'Orders', sequence: 1, expectedDuration: 2, isRequired: true },
        { stepId: 'inventory', stepName: 'Inventory reserved', component: 'Inventory', sequence: 2, expectedDuration: 5, isRequired: true },
      ] },
      stepStatuses: { create: 'succeeded', inventory: 'failed' },
      events: [
        { _id: 'event-1', stepId: 'create', status: 'succeeded', timestamp: '2026-12-20T10:01:00Z', message: '' },
        { _id: 'event-2', stepId: 'inventory', status: 'failed', timestamp: '2026-12-20T10:02:00Z', message: 'Upstream timeout' },
      ],
    })
  })

  it('loads project execution history and displays the detailed timeline', async () => {
    render(<MemoryRouter><ExecutionsPage /></MemoryRouter>)

    expect(await screen.findByText('2. Inventory reserved')).toBeInTheDocument()
    expect(screen.getByText(/failed · Upstream timeout/)).toBeInTheDocument()
    expect(screen.getByText('Order processing')).toBeInTheDocument()
    await waitFor(() => expect(getExecution).toHaveBeenCalledWith(executionId))
    expect(listExecutions).toHaveBeenCalledWith(projectId)
  })

  it('shows an honest empty state when the API returns no executions', async () => {
    listExecutions.mockResolvedValue([])
    render(<MemoryRouter><ExecutionsPage /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'No executions yet' })).toBeInTheDocument()
    expect(getExecution).not.toHaveBeenCalled()
  })
})
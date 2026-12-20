import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import WorkflowsPage from './WorkflowsPage.jsx'
import { createWorkflow, listWorkflowProjects, listWorkflows } from '../services/workflowApi.js'

jest.mock('../services/workflowApi.js', () => ({
  listWorkflowProjects: jest.fn(),
  listWorkflows: jest.fn(),
  createWorkflow: jest.fn(),
  updateWorkflow: jest.fn(),
  deleteWorkflow: jest.fn(),
  startExecution: jest.fn(),
}))

const ownerId = '507f1f77bcf86cd799439012'
const projectId = '507f1f77bcf86cd799439011'

describe('Workflows page', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('envflow.ownerId', ownerId)
    localStorage.setItem('envflow.projectId', projectId)
    jest.clearAllMocks()
    listWorkflowProjects.mockResolvedValue([{ _id: projectId, name: 'API service' }])
    listWorkflows.mockResolvedValue([])
  })

  it('loads workflows for the selected project', async () => {
    listWorkflows.mockResolvedValue([{ _id: 'wf-1', name: 'Release pipeline', version: 2, timeoutMinutes: 45, steps: [{ stepId: 'build', stepName: 'Build', sequence: 1 }] }])
    render(<MemoryRouter><WorkflowsPage /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: 'Release pipeline' })).toBeInTheDocument()
    expect(listWorkflows).toHaveBeenCalledWith(projectId, true)
  })

  it('creates a versioned workflow using the backend contract', async () => {
    createWorkflow.mockResolvedValue({ name: 'Deploy pipeline', version: 1 })
    render(<MemoryRouter><WorkflowsPage /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: /New workflow/ }))
    fireEvent.change(screen.getByLabelText('Workflow name'), { target: { value: 'Deploy pipeline' } })
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create workflow' }))

    await waitFor(() => expect(createWorkflow).toHaveBeenCalledWith(projectId, expect.objectContaining({ name: 'Deploy pipeline', timeoutMinutes: 60, steps: [expect.objectContaining({ stepId: 'build', sequence: 1 })] })))
  })
})
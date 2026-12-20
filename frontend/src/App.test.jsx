import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App.jsx'
import { fetchProjectDashboard, fetchProjects } from './services/dashboardApi.js'

jest.mock('./services/dashboardApi.js', () => ({
  fetchProjects: jest.fn(),
  fetchProjectDashboard: jest.fn(),
}))

jest.mock('./services/projectApi.js', () => ({
  listProjects: jest.fn(),
  getProject: jest.fn(),
  createProject: jest.fn(),
  updateProject: jest.fn(),
  deleteProject: jest.fn(),
}))

jest.mock('./services/environmentApi.js', () => ({
  listWorkspaceProjects: jest.fn(),
  listEnvironments: jest.fn(),
  createEnvironment: jest.fn(),
  uploadSnapshot: jest.fn(),
  createComparison: jest.fn(),
  listComparisons: jest.fn(),
  listSnapshots: jest.fn(),
}))

jest.mock('./services/workflowApi.js', () => ({
  listWorkflowProjects: jest.fn(),
  listWorkflows: jest.fn(),
  createWorkflow: jest.fn(),
  updateWorkflow: jest.fn(),
  deleteWorkflow: jest.fn(),
  startExecution: jest.fn(),
}))

jest.mock('./services/investigationApi.js', () => ({
  analyzeProject: jest.fn(),
  listInvestigations: jest.fn(),
  listInvestigationProjects: jest.fn(),
}))

jest.mock('./services/executionApi.js', () => ({
  listExecutionProjects: jest.fn(),
  listExecutions: jest.fn(),
  getExecution: jest.fn(),
}))

jest.mock('./services/alertApi.js', () => ({
  listAlertProjects: jest.fn(),
  listAlerts: jest.fn(),
  resolveAlert: jest.fn(),
}))

jest.mock('./services/settingsApi.js', () => ({
  getApiBaseUrl: jest.fn(() => 'http://localhost:5000/api'),
  listSettingsProjects: jest.fn(),
}))

describe('EnvFlow application shell', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
  })

  it('shows workspace setup when no owner is saved', () => {
    render(<App />)

    expect(screen.getByText('EnvFlow', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your systems, at a glance' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Connect your workspace' })).toBeInTheDocument()
  })

  it('validates the owner ID before requesting project data', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Workspace owner ID'), { target: { value: 'not-an-object-id' } })
    fireEvent.click(screen.getByRole('button', { name: /Load dashboard/ }))

    expect(screen.getByRole('alert')).toHaveTextContent('valid 24-character MongoDB User ID')
    expect(fetchProjects).not.toHaveBeenCalled()
  })

  it('renders live dashboard metrics returned by the API', async () => {
    fetchProjects.mockResolvedValue({
      data: [{ _id: '507f1f77bcf86cd799439011', name: 'Production app' }],
      pagination: { total: 3 },
    })
    fetchProjectDashboard.mockResolvedValue({
      statistics: { environmentCount: 4, executionCounts: { succeeded: 6, failed: 2, stuck: 1 }, openAlertCount: 2 },
      configurationIssues: [],
      recentExecutions: [],
      recentAlerts: [],
    })
    render(<App />)
    fireEvent.change(screen.getByLabelText('Workspace owner ID'), { target: { value: '507f1f77bcf86cd799439012' } })
    fireEvent.click(screen.getByRole('button', { name: /Load dashboard/ }))

    expect(await screen.findByRole('option', { name: 'Production app' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Environments').closest('article')).toHaveTextContent('4'))
    expect(screen.getByText('Total projects').closest('article')).toHaveTextContent('3')
    expect(screen.getByText('Failed executions').closest('article')).toHaveTextContent('2')
    expect(fetchProjects).toHaveBeenCalledWith('507f1f77bcf86cd799439012')
    expect(fetchProjectDashboard).toHaveBeenCalledWith('507f1f77bcf86cd799439011')
  })
})

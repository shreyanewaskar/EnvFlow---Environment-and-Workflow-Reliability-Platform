import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App.jsx'
import { fetchProjectDashboard, fetchProjects, fetchWorkspaceEnvironmentCount } from './services/dashboardApi.js'

jest.mock('./services/dashboardApi.js', () => ({
  fetchProjects: jest.fn(),
  fetchProjectDashboard: jest.fn(),
  fetchWorkspaceEnvironmentCount: jest.fn(),
}))

jest.mock('./services/authApi.js', () => ({
  loginAccount: jest.fn(),
  registerAccount: jest.fn(),
  saveSession: jest.fn(),
  logoutAccount: jest.fn(),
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

jest.mock('./services/requirementApi.js', () => ({
  createFeature: jest.fn(),
  createRequirement: jest.fn(),
  createTestCase: jest.fn(),
  deleteFeature: jest.fn(),
  deleteRequirement: jest.fn(),
  deleteTestCase: jest.fn(),
  downloadRequirementReport: jest.fn(),
  fetchRequirementAnalysis: jest.fn(),
  listFeatures: jest.fn(),
  listRequirementProjects: jest.fn(),
  listRequirements: jest.fn(),
  listTestCases: jest.fn(),
  listTestExecutions: jest.fn(),
  mapRequirementFeatures: jest.fn(),
  mapRequirementTestCases: jest.fn(),
  recordTestExecution: jest.fn(),
  updateFeature: jest.fn(),
  updateRequirement: jest.fn(),
  updateTestCase: jest.fn(),
  verifyRequirement: jest.fn(),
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
    sessionStorage.clear()
    jest.clearAllMocks()
    fetchWorkspaceEnvironmentCount.mockResolvedValue(0)
  })

  it('redirects unauthenticated visitors to sign in', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Sign in to EnvFlow' })).toBeInTheDocument()
  })

  it('validates the owner ID before requesting project data for a signed-in account', () => {
    sessionStorage.setItem('envflow.accessToken', 'test-session-token')
    render(<App />)
    fireEvent.change(screen.getByLabelText('Workspace owner ID'), { target: { value: 'not-an-object-id' } })
    fireEvent.click(screen.getByRole('button', { name: /Load dashboard/ }))

    expect(screen.getByRole('alert')).toHaveTextContent('valid 24-character MongoDB User ID')
    expect(fetchProjects).not.toHaveBeenCalled()
  })

  it('renders live dashboard metrics returned by the API', async () => {
    sessionStorage.setItem('envflow.accessToken', 'test-session-token')
    fetchProjects.mockResolvedValue({
      data: [{ _id: '507f1f77bcf86cd799439011', name: 'Production app' }],
      pagination: { total: 3 },
    })
    fetchWorkspaceEnvironmentCount.mockResolvedValue(7)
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
    await waitFor(() => expect(screen.getByText('Total environments').closest('article')).toHaveTextContent('7'))
    expect(screen.getByText('Total projects').closest('article')).toHaveTextContent('3')
    expect(screen.getByText('Failed executions').closest('article')).toHaveTextContent('2')
    expect(fetchProjects).toHaveBeenCalledWith('507f1f77bcf86cd799439012')
    expect(fetchProjectDashboard).toHaveBeenCalledWith('507f1f77bcf86cd799439011')
    expect(fetchWorkspaceEnvironmentCount).toHaveBeenCalledWith(['507f1f77bcf86cd799439011'])
  })
})

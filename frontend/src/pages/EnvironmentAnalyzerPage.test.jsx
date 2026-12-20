import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import EnvironmentAnalyzerPage from './EnvironmentAnalyzerPage.jsx'
import { createComparison, listComparisons, listEnvironments, listSnapshots, listWorkspaceProjects } from '../services/environmentApi.js'

jest.mock('../services/environmentApi.js', () => ({
  listWorkspaceProjects: jest.fn(),
  listEnvironments: jest.fn(),
  createEnvironment: jest.fn(),
  uploadSnapshot: jest.fn(),
  createComparison: jest.fn(),
  listComparisons: jest.fn(),
  listSnapshots: jest.fn(),
}))

const ids = { owner: '507f1f77bcf86cd799439012', project: '507f1f77bcf86cd799439011', dev: '507f1f77bcf86cd799439013', prod: '507f1f77bcf86cd799439014' }
const environments = [
  { _id: ids.dev, name: 'Development', description: 'Dev' },
  { _id: ids.prod, name: 'Production', description: 'Prod' },
]

describe('Environment Analyzer page', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('envflow.ownerId', ids.owner)
    localStorage.setItem('envflow.projectId', ids.project)
    listWorkspaceProjects.mockResolvedValue([{ _id: ids.project, name: 'API service' }])
    listEnvironments.mockResolvedValue(environments)
    listComparisons.mockResolvedValue([])
    listSnapshots.mockImplementation(async (id) => id === ids.dev ? [{ _id: 'snapshot-1', uploadedFileName: 'development.env', createdAt: '2025-01-01', configurationKeys: [{ keyName: 'DATABASE_URL', isSensitive: true }] }] : [])
    jest.clearAllMocks()
  })

  it('renders environments and never displays configuration values', async () => {
    listWorkspaceProjects.mockResolvedValue([{ _id: ids.project, name: 'API service' }])
    listEnvironments.mockResolvedValue(environments)
    listComparisons.mockResolvedValue([])
    listSnapshots.mockImplementation(async (id) => id === ids.dev ? [{ _id: 'snapshot-1', uploadedFileName: 'development.env', createdAt: '2025-01-01', configurationKeys: [{ keyName: 'DATABASE_URL', isSensitive: true, safeValue: 'must-not-render' }, { keyName: 'LOG_LEVEL', isSensitive: false, safeValue: 'must-not-render-either' }] }] : [])
    render(<MemoryRouter><EnvironmentAnalyzerPage /></MemoryRouter>)

    await waitFor(() => expect(listWorkspaceProjects).toHaveBeenCalledWith(ids.owner))
    await waitFor(() => expect(listSnapshots).toHaveBeenCalledWith(ids.dev))
    expect(await screen.findByRole('heading', { name: 'Development' })).toBeInTheDocument()
    expect(screen.getByLabelText('Upload .env for Development')).toBeInTheDocument()
    fireEvent.click(screen.getByText('View configuration key names (2)'))
    expect(screen.getByText('DATABASE_URL')).toBeInTheDocument()
    expect(screen.getByText('LOG_LEVEL')).toBeInTheDocument()
    expect(screen.getByText('Sensitive · value hidden')).toBeInTheDocument()
    expect(screen.queryByText(/must-not-render/)).not.toBeInTheDocument()
  })

  it('submits a comparison for two selected environments', async () => {
    listWorkspaceProjects.mockResolvedValue([{ _id: ids.project, name: 'API service' }])
    listEnvironments.mockResolvedValue(environments)
    listComparisons.mockResolvedValue([])
    listSnapshots.mockResolvedValue([{ _id: 'snapshot', configurationKeys: [] }])
    createComparison.mockResolvedValue({ _id: 'comparison-1' })
    render(<MemoryRouter><EnvironmentAnalyzerPage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Compare configs' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Compare configs' }))

    await waitFor(() => expect(createComparison).toHaveBeenCalledWith(ids.project, ids.dev, ids.prod))
    expect(await screen.findByRole('status')).toHaveTextContent('Only safe metadata')
  })
})
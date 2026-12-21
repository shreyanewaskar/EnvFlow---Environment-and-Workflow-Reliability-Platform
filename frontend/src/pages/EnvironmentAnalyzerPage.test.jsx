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

  it('renders approved values but masks sensitive values in environment details', async () => {
    listWorkspaceProjects.mockResolvedValue([{ _id: ids.project, name: 'API service' }])
    listEnvironments.mockResolvedValue(environments)
    listComparisons.mockResolvedValue([])
    listSnapshots.mockImplementation(async (id) => id === ids.dev ? [{ _id: 'snapshot-1', uploadedFileName: 'development.env', createdAt: '2025-01-01', configurationKeys: [{ keyName: 'DATABASE_URL', isSensitive: true }, { keyName: 'LOG_LEVEL', isSensitive: false, safeValue: 'debug' }] }] : [])
    render(<MemoryRouter><EnvironmentAnalyzerPage /></MemoryRouter>)

    await waitFor(() => expect(listWorkspaceProjects).toHaveBeenCalledWith(ids.owner))
    await waitFor(() => expect(listSnapshots).toHaveBeenCalledWith(ids.dev))
    expect(await screen.findByRole('heading', { name: 'Development' })).toBeInTheDocument()
    expect(screen.getByLabelText('Upload .env for Development')).toHaveAttribute('accept', '.env,.env.*,text/plain')
    fireEvent.click(screen.getByText('View configuration details (2)'))
    expect(screen.getByText('DATABASE_URL')).toBeInTheDocument()
    expect(screen.getByText('LOG_LEVEL')).toBeInTheDocument()
    expect(screen.getByText('••••••••')).toBeInTheDocument()
    expect(screen.getByText('debug')).toBeInTheDocument()
  })

  it('shows detailed comparison rows with accurate counts and masked sensitive values', async () => {
    listWorkspaceProjects.mockResolvedValue([{ _id: ids.project, name: 'API service' }])
    listEnvironments.mockResolvedValue(environments)
    listComparisons
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{
        _id: 'comparison-1', sourceEnvironmentId: ids.dev, targetEnvironmentId: ids.prod,
        comparisonStatus: 'completed', createdAt: '2026-01-01T00:00:00.000Z',
        summary: { matching: 1, different: 1, missing: 1, notCompared: 1 },
        comparisonRows: [
          { keyName: 'LOG_LEVEL', sourcePresent: true, targetPresent: true, isSensitive: false, status: 'matching', sourceValue: 'info', targetValue: 'info' },
          { keyName: 'PAYMENT_API_VERSION', sourcePresent: true, targetPresent: true, isSensitive: false, status: 'different', sourceValue: 'v1', targetValue: 'v2' },
          { keyName: 'DATABASE_URL', sourcePresent: true, targetPresent: true, isSensitive: true, status: 'not-compared' },
          { keyName: 'PAYMENT_WEBHOOK_SECRET', sourcePresent: true, targetPresent: false, isSensitive: true, status: 'missing' },
        ],
      }])
    listSnapshots.mockResolvedValue([{ _id: 'snapshot', configurationKeys: [] }])
    createComparison.mockResolvedValue({ _id: 'comparison-1' })
    render(<MemoryRouter><EnvironmentAnalyzerPage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Compare configs' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Compare configs' }))

    expect(await screen.findByText('PAYMENT_API_VERSION')).toBeInTheDocument()
    expect(screen.getAllByText('info')).toHaveLength(2)
    expect(screen.getByText('v1')).toBeInTheDocument()
    expect(screen.getByText('v2')).toBeInTheDocument()
    expect(screen.getAllByText('••••••••')).toHaveLength(3)
    expect(screen.getAllByText('Not compared').length).toBeGreaterThan(0)
    expect(screen.getByText('different', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Matching').parentElement).toHaveTextContent('1')
    expect(screen.getByText('Different').parentElement).toHaveTextContent('1')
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
    expect(await screen.findByRole('status')).toHaveTextContent('Approved safe values are shown')
  })
})
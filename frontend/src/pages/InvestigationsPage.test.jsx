import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import InvestigationsPage from './InvestigationsPage.jsx'
import { analyzeProject, listInvestigationProjects, listInvestigations } from '../services/investigationApi.js'

jest.mock('../services/investigationApi.js', () => ({
  analyzeProject: jest.fn(),
  listInvestigations: jest.fn(),
  listInvestigationProjects: jest.fn(),
}))

const projectId = '507f1f77bcf86cd799439011'
const ownerId = '507f1f77bcf86cd799439012'

describe('Investigations page', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('envflow.ownerId', ownerId)
    localStorage.setItem('envflow.projectId', projectId)
    jest.clearAllMocks()
    listInvestigationProjects.mockResolvedValue([{ _id: projectId, name: 'Checkout service' }])
    listInvestigations.mockResolvedValue([])
  })

  it('displays the failed workflow and config evidence as a possible correlation', async () => {
    listInvestigations.mockResolvedValue([{
      _id: 'investigation-1',
      possibleIssue: 'Possible correlation: INVENTORY_API_URL differs while Inventory failed.',
      confidenceLevel: 'low',
      failedStepName: 'Inventory Reserved',
      suspectedComponent: 'Inventory',
      configurationKeyName: 'INVENTORY_API_URL',
      environmentNames: ['Production', 'Staging'],
      relatedWorkflowId: { name: 'Order processing', version: 3 },
      relatedConfigComparisonId: { comparisonStatus: 'completed', mismatchedKeys: ['INVENTORY_API_URL'] },
      evidence: { executionStatus: 'failed', eventTimestamp: '2026-12-20T12:00:00Z' },
      explanation: 'The component and key names explicitly match; the snapshots contain a safe value mismatch.',
      suggestedInvestigation: 'Verify whether the Production Inventory endpoint is correct.',
    }])
    render(<MemoryRouter><InvestigationsPage /></MemoryRouter>)

    expect(await screen.findByText('Inventory Reserved')).toBeInTheDocument()
    expect(screen.getByText('INVENTORY_API_URL')).toBeInTheDocument()
    expect(screen.getByText(/does not determine or prove a root cause/)).toBeInTheDocument()
    expect(screen.getByText(/Verify whether the Production Inventory endpoint/)).toBeInTheDocument()
  })

  it('triggers analysis and refreshes the findings list', async () => {
    analyzeProject.mockResolvedValue({ createdFindings: 1, matchingFindings: 1 })
    render(<MemoryRouter><InvestigationsPage /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: 'Run analysis' }))

    await waitFor(() => expect(analyzeProject).toHaveBeenCalledWith(projectId))
    await waitFor(() => expect(listInvestigations).toHaveBeenCalledTimes(2))
  })
})
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RequirementsPage from './RequirementsPage.jsx'
import {
  createRequirement, fetchRequirementAnalysis, listFeatures, listRequirementProjects, listRequirements, listTestCases,
} from '../services/requirementApi.js'

jest.mock('../services/requirementApi.js', () => ({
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

const projectId = '507f1f77bcf86cd799439011'
const ownerId = '507f1f77bcf86cd799439012'
const summary = {
  metrics: {
    totalRequirements: 1,
    implementedRequirements: 1,
    verifiedRequirements: 0,
    requirementsWithoutFeatures: 1,
    requirementsWithoutTestCases: 1,
    failedTestCases: 0,
    implementationCoverage: { numerator: 1, denominator: 1, percentage: 100 },
    testCoverage: { numerator: 0, denominator: 1, percentage: 0 },
    verifiedCoverage: { numerator: 0, denominator: 1, percentage: 0 },
    testPassRate: { numerator: 0, denominator: 0, percentage: 0 },
  },
  groups: { covered: [], partiallyCovered: [], uncovered: [] },
  findings: { failed_verification: [], unmapped: [], missing_test: [], not_tested: [], verification_pending: [], not_started: [], in_progress: [] },
  requirements: [],
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('envflow.ownerId', ownerId)
  localStorage.setItem('envflow.projectId', projectId)
  jest.clearAllMocks()
  listRequirementProjects.mockResolvedValue([{ _id: projectId, name: 'Checkout service' }])
  fetchRequirementAnalysis.mockResolvedValue(summary)
  listRequirements.mockResolvedValue([])
  listFeatures.mockResolvedValue([])
  listTestCases.mockResolvedValue([])
})

describe('Requirement Reality Checker page', () => {
  it('shows the project dashboard and provides all six module views', async () => {
    render(<MemoryRouter><RequirementsPage /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Requirement Reality Checker' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Implementation coverage').parentElement).toHaveTextContent('1 / 1 · 100%'))
    for (const tab of ['Requirements Management', 'Feature Mapping', 'Test Case Management', 'Coverage Analysis', 'Reports']) {
      expect(screen.getByRole('button', { name: tab })).toBeInTheDocument()
    }
    expect(screen.getAllByText(/does not inspect source code/)).toHaveLength(2)
  })

  it('creates a requirement from the management view and refreshes the project data', async () => {
    createRequirement.mockResolvedValue({ _id: 'req-1' })
    render(<MemoryRouter><RequirementsPage /></MemoryRouter>)

    fireEvent.click(await screen.findByRole('button', { name: 'Requirements Management' }))
    fireEvent.click(screen.getByRole('button', { name: '+ Add requirement' }))
    fireEvent.change(screen.getByLabelText('Requirement ID'), { target: { value: 'REQ-001' } })
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Checkout must be reliable' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add requirement' }))

    await waitFor(() => expect(createRequirement).toHaveBeenCalledWith(projectId, expect.objectContaining({
      requirementCode: 'REQ-001',
      title: 'Checkout must be reliable',
    })))
    expect(await screen.findByRole('status')).toHaveTextContent('Requirement saved.')
    expect(fetchRequirementAnalysis).toHaveBeenCalledTimes(2)
  })
})

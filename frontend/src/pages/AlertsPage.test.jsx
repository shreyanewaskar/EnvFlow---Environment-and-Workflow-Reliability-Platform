import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AlertsPage from './AlertsPage.jsx'
import { listAlertProjects, listAlerts, resolveAlert } from '../services/alertApi.js'

jest.mock('../services/alertApi.js', () => ({
  listAlertProjects: jest.fn(),
  listAlerts: jest.fn(),
  resolveAlert: jest.fn(),
}))

const projectId = '507f1f77bcf86cd799439011'
const ownerId = '507f1f77bcf86cd799439012'
const alerts = [
  { _id: 'alert-critical', alertType: 'workflow_failed', severity: 'critical', message: 'A workflow step failed.', isResolved: false, createdAt: '2026-12-20T12:00:00Z' },
  { _id: 'alert-warning', alertType: 'workflow_stuck', severity: 'warning', message: 'Workflow timed out.', isResolved: true, createdAt: '2026-12-19T12:00:00Z' },
]

describe('Alerts page', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('envflow.ownerId', ownerId)
    localStorage.setItem('envflow.projectId', projectId)
    jest.clearAllMocks()
    listAlertProjects.mockResolvedValue([{ _id: projectId, name: 'Checkout' }])
    listAlerts.mockResolvedValue(alerts)
  })

  it('loads live alerts and filters by severity', async () => {
    render(<MemoryRouter><AlertsPage /></MemoryRouter>)
    expect(await screen.findByText('A workflow step failed.')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Severity'), { target: { value: 'critical' } })
    expect(screen.getByText('A workflow step failed.')).toBeInTheDocument()
    expect(screen.queryByText('Workflow timed out.')).not.toBeInTheDocument()
    expect(listAlerts).toHaveBeenCalledWith(projectId)
  })

  it('resolves an open alert and updates its displayed status', async () => {
    resolveAlert.mockResolvedValue({ ...alerts[0], isResolved: true })
    render(<MemoryRouter><AlertsPage /></MemoryRouter>)
    fireEvent.change(await screen.findByLabelText('Status'), { target: { value: 'all' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Resolve' }))

    await waitFor(() => expect(resolveAlert).toHaveBeenCalledWith('alert-critical'))
    expect(await screen.findAllByText('Resolved', { selector: 'span' })).toHaveLength(2)
  })
})
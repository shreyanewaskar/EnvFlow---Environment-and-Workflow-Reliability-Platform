import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SettingsPage from './SettingsPage.jsx'
import { listSettingsProjects } from '../services/settingsApi.js'

jest.mock('../services/settingsApi.js', () => ({
  getApiBaseUrl: jest.fn(() => 'http://localhost:5000/api'),
  listSettingsProjects: jest.fn(),
}))

const ownerId = '507f1f77bcf86cd799439012'
const projectId = '507f1f77bcf86cd799439011'

describe('Settings page', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
  })

  it('loads project choices from the API and saves browser preferences', async () => {
    listSettingsProjects.mockResolvedValue([{ _id: projectId, name: 'Checkout service' }])
    render(<MemoryRouter><SettingsPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Display name'), { target: { value: 'Dev User' } })
    fireEvent.change(screen.getByLabelText('Workspace owner ID'), { target: { value: ownerId } })
    fireEvent.click(screen.getByRole('button', { name: 'Load projects' }))

    expect(await screen.findByRole('option', { name: 'Checkout service' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }))

    await waitFor(() => expect(localStorage.getItem('envflow.ownerId')).toBe(ownerId))
    expect(localStorage.getItem('envflow.projectId')).toBe(projectId)
    expect(localStorage.getItem('envflow.displayName')).toBe('Dev User')
  })

  it('validates owner IDs before making project requests', async () => {
    render(<MemoryRouter><SettingsPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Workspace owner ID'), { target: { value: 'invalid' } })
    fireEvent.click(screen.getByRole('button', { name: 'Load projects' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('valid 24-character MongoDB User ID')
    expect(listSettingsProjects).not.toHaveBeenCalled()
  })
})
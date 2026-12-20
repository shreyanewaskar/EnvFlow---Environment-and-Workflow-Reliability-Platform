import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SettingsPage from './SettingsPage.jsx'
import { listSettingsProjects } from '../services/settingsApi.js'

jest.mock('../services/settingsApi.js', () => ({
  getApiBaseUrl: jest.fn(() => 'http://localhost:5000/api'),
  listSettingsProjects: jest.fn(),
}))

const projectId = '507f1f77bcf86cd799439011'

describe('Settings page', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('envflow.user', JSON.stringify({ id: 'user-id', name: 'Account Name', email: 'account@example.test', role: 'member' }))
    jest.clearAllMocks()
  })

  it('shows authenticated account details, loads own projects, and saves browser preferences', async () => {
    listSettingsProjects.mockResolvedValue([{ _id: projectId, name: 'Checkout service' }])
    render(<MemoryRouter><SettingsPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Display name'), { target: { value: 'Dev User' } })
    fireEvent.click(screen.getByRole('button', { name: 'Load projects' }))

    expect(await screen.findByRole('option', { name: 'Checkout service' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences' }))

    await waitFor(() => expect(localStorage.getItem('envflow.displayName')).toBe('Dev User'))
    expect(localStorage.getItem('envflow.projectId')).toBe(projectId)
    expect(listSettingsProjects).toHaveBeenCalledWith('user-id')
    expect(screen.getByText('account@example.test')).toBeInTheDocument()
  })
})
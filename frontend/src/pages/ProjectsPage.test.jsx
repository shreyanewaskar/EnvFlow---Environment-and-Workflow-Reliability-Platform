import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ProjectsPage from './ProjectsPage.jsx'
import { createProject, listProjects } from '../services/projectApi.js'

jest.mock('../services/projectApi.js', () => ({
  listProjects: jest.fn(),
  createProject: jest.fn(),
  updateProject: jest.fn(),
  deleteProject: jest.fn(),
}))

const ownerId = '507f1f77bcf86cd799439012'
const project = { _id: '507f1f77bcf86cd799439011', name: 'API service', description: 'Primary backend', createdAt: '2025-01-01T00:00:00.000Z' }

describe('Projects page', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('envflow.ownerId', ownerId)
    jest.clearAllMocks()
  })

  it('loads project records from the API', async () => {
    listProjects.mockResolvedValue({ data: [project] })
    render(<MemoryRouter><ProjectsPage /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: 'API service' })).toBeInTheDocument()
    expect(listProjects).toHaveBeenCalledWith(ownerId)
  })

  it('creates a project and reloads the project list', async () => {
    listProjects.mockResolvedValue({ data: [] })
    createProject.mockResolvedValue({ _id: '507f1f77bcf86cd799439013', name: 'Worker service' })
    render(<MemoryRouter><ProjectsPage /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: 'Create first project' }))
    fireEvent.change(screen.getByLabelText('Project name'), { target: { value: 'Worker service' } })
    fireEvent.change(screen.getByLabelText(/Description/), { target: { value: 'Background jobs' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create project' }))

    await waitFor(() => expect(createProject).toHaveBeenCalledWith({ name: 'Worker service', description: 'Background jobs', ownerId }))
    await waitFor(() => expect(listProjects).toHaveBeenCalledTimes(2))
  })
})
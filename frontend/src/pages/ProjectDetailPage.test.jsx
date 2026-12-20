import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProjectDetailPage from './ProjectDetailPage.jsx'
import { getProject } from '../services/projectApi.js'

jest.mock('../services/projectApi.js', () => ({
  getProject: jest.fn(),
  listProjects: jest.fn(),
  createProject: jest.fn(),
  updateProject: jest.fn(),
  deleteProject: jest.fn(),
}))

const projectId = '507f1f77bcf86cd799439011'

describe('Project details page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
  })

  it('loads project metadata from the API and selects the project', async () => {
    getProject.mockResolvedValue({ _id: projectId, name: 'Checkout service', description: 'Order processing API', ownerId: '507f1f77bcf86cd799439012', createdAt: '2026-01-01T10:00:00Z', updatedAt: '2026-02-01T10:00:00Z' })
    render(<MemoryRouter initialEntries={[`/projects/${projectId}`]}><Routes><Route path="/projects/:projectId" element={<ProjectDetailPage />} /></Routes></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Checkout service' })).toBeInTheDocument()
    expect(screen.getByText('Order processing API')).toBeInTheDocument()
    expect(getProject).toHaveBeenCalledWith(projectId)
    expect(localStorage.getItem('envflow.projectId')).toBe(projectId)
  })
})
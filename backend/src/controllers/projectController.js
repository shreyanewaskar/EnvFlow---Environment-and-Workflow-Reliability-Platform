import * as projects from '../services/projectService.js'

export const createProject = async (request, response) => response.status(201).json({ data: await projects.createProject(request.body, request.user.id) })
export const listProjects = async (request, response) => response.json(await projects.listProjects(request.validated.query, request.user.id))
export const getProject = async (request, response) => response.json({ data: await projects.getProject(request.params.projectId) })
export const updateProject = async (request, response) => response.json({ data: await projects.updateProject(request.params.projectId, request.body) })
export const deleteProject = async (request, response) => {
  await projects.deleteProject(request.params.projectId)
  response.json({ data: { message: 'Project and its dependent records were deleted.' } })
}
import * as environments from '../services/environmentService.js'

export const createEnvironment = async (request, response) => response.status(201).json({ data: await environments.createEnvironment(request.params.projectId, request.body) })
export const listEnvironments = async (request, response) => response.json(await environments.listEnvironments(request.params.projectId, request.validated.query))
export const deleteEnvironment = async (request, response) => {
  await environments.deleteEnvironment(request.params.environmentId)
  response.json({ data: { message: 'Environment deleted.' } })
}
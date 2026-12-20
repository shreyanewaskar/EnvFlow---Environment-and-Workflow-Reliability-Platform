import * as workflows from '../services/workflowService.js'

export const createWorkflow = async (request, response) => response.status(201).json({ data: await workflows.createWorkflow(request.params.projectId, request.body) })
export const listWorkflows = async (request, response) => response.json(await workflows.listWorkflows(request.params.projectId, request.validated.query))
export const getWorkflow = async (request, response) => response.json({ data: await workflows.getWorkflow(request.params.workflowId) })
export const updateWorkflow = async (request, response) => response.status(201).json({ data: await workflows.updateWorkflow(request.params.workflowId, request.body) })
export const deleteWorkflow = async (request, response) => {
  await workflows.deleteWorkflow(request.params.workflowId)
  response.json({ data: { message: 'Workflow version deleted.' } })
}
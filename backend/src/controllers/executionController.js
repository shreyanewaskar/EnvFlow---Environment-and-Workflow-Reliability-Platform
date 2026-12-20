import * as executions from '../services/executionService.js'

export const createExecution = async (request, response) => response.status(201).json({ data: await executions.createExecution(request.params.workflowId) })
export const recordEvent = async (request, response) => response.status(201).json({ data: await executions.recordEvent(request.params.executionId, request.body) })
export const getExecution = async (request, response) => response.json({ data: await executions.getExecution(request.params.executionId) })
export const listExecutions = async (request, response) => response.json(await executions.listExecutions(request.params.projectId, request.validated.query))
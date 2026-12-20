import * as investigations from '../services/investigationService.js'

export const analyzeProject = async (request, response) => response.json({ data: await investigations.analyzeProjectCorrelations(request.params.projectId) })
export const listProject = async (request, response) => response.json(await investigations.listProjectInvestigations(request.params.projectId, request.validated.query))
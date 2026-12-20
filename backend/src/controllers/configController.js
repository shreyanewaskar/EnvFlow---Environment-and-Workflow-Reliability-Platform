import * as configuration from '../services/configService.js'

export const createSnapshot = async (request, response) => response.status(201).json({ data: await configuration.createSnapshot(request.params.environmentId, request.file) })
export const listSnapshots = async (request, response) => response.json(await configuration.listSnapshots(request.params.environmentId, request.validated.query))
export const createComparison = async (request, response) => response.status(201).json({ data: await configuration.createComparison(request.params.projectId, request.body) })
export const listComparisons = async (request, response) => response.json(await configuration.listComparisons(request.params.projectId, request.validated.query))
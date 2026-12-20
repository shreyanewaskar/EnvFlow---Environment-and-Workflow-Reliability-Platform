import * as dashboard from '../services/dashboardService.js'

export const getDashboard = async (request, response) => response.json({ data: await dashboard.getProjectDashboard(request.params.projectId) })
export const listAlerts = async (request, response) => response.json(await dashboard.listProjectAlerts(request.params.projectId, request.validated.query))
export const resolveAlert = async (request, response) => response.json({ data: await dashboard.resolveAlert(request.params.alertId) })
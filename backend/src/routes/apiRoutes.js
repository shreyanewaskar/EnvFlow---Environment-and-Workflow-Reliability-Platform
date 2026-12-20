import { Router } from 'express'
import * as projectController from '../controllers/projectController.js'
import * as environmentController from '../controllers/environmentController.js'
import * as configController from '../controllers/configController.js'
import * as workflowController from '../controllers/workflowController.js'
import * as executionController from '../controllers/executionController.js'
import * as dashboardController from '../controllers/dashboardController.js'
import * as investigationController from '../controllers/investigationController.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { alertParamsSchema, environmentParamsSchema, executionParamsSchema, projectParamsSchema, workflowParamsSchema, validate } from '../validators/commonSchemas.js'
import { compareConfigSchema, createEnvironmentSchema, createProjectSchema, listProjectsQuerySchema, listQuerySchema, updateProjectSchema } from '../validators/projectValidators.js'
import { createEventSchema, createWorkflowSchema, updateWorkflowSchema, workflowListQuerySchema } from '../validators/workflowValidators.js'
import { configUpload } from '../middleware/uploadConfig.js'

const router = Router()
const wrap = (handler) => asyncHandler(handler)
const projectId = validate('params', projectParamsSchema)
const environmentId = validate('params', environmentParamsSchema)
const workflowId = validate('params', workflowParamsSchema)
const executionId = validate('params', executionParamsSchema)
const alertId = validate('params', alertParamsSchema)
const listQuery = validate('query', listQuerySchema)

router.post('/projects', validate('body', createProjectSchema), wrap(projectController.createProject))
router.get('/projects', validate('query', listProjectsQuerySchema), wrap(projectController.listProjects))
router.get('/projects/:projectId', projectId, wrap(projectController.getProject))
router.put('/projects/:projectId', projectId, validate('body', updateProjectSchema), wrap(projectController.updateProject))
router.delete('/projects/:projectId', projectId, wrap(projectController.deleteProject))

router.post('/projects/:projectId/environments', projectId, validate('body', createEnvironmentSchema), wrap(environmentController.createEnvironment))
router.get('/projects/:projectId/environments', projectId, listQuery, wrap(environmentController.listEnvironments))
router.delete('/environments/:environmentId', environmentId, wrap(environmentController.deleteEnvironment))

router.post('/environments/:environmentId/config-snapshots', environmentId, configUpload, wrap(configController.createSnapshot))
router.get('/environments/:environmentId/config-snapshots', environmentId, listQuery, wrap(configController.listSnapshots))
router.post('/projects/:projectId/config-comparisons', projectId, validate('body', compareConfigSchema), wrap(configController.createComparison))
router.get('/projects/:projectId/config-comparisons', projectId, listQuery, wrap(configController.listComparisons))

router.post('/projects/:projectId/workflows', projectId, validate('body', createWorkflowSchema), wrap(workflowController.createWorkflow))
router.get('/projects/:projectId/workflows', projectId, validate('query', workflowListQuerySchema), wrap(workflowController.listWorkflows))
router.get('/workflows/:workflowId', workflowId, wrap(workflowController.getWorkflow))
router.put('/workflows/:workflowId', workflowId, validate('body', updateWorkflowSchema), wrap(workflowController.updateWorkflow))
router.delete('/workflows/:workflowId', workflowId, wrap(workflowController.deleteWorkflow))

router.post('/workflows/:workflowId/executions', workflowId, wrap(executionController.createExecution))
router.post('/executions/:executionId/events', executionId, validate('body', createEventSchema), wrap(executionController.recordEvent))
router.get('/executions/:executionId', executionId, wrap(executionController.getExecution))
router.get('/projects/:projectId/executions', projectId, listQuery, wrap(executionController.listExecutions))

router.get('/projects/:projectId/dashboard', projectId, wrap(dashboardController.getDashboard))
router.post('/projects/:projectId/investigations/analyze', projectId, wrap(investigationController.analyzeProject))
router.get('/projects/:projectId/investigations', projectId, listQuery, wrap(investigationController.listProject))
router.get('/projects/:projectId/alerts', projectId, listQuery, wrap(dashboardController.listAlerts))
router.patch('/alerts/:alertId/resolve', alertId, wrap(dashboardController.resolveAlert))

export default router
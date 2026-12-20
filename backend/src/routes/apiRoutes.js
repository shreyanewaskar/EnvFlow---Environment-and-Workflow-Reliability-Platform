import { Router } from 'express'
import * as projectController from '../controllers/projectController.js'
import * as environmentController from '../controllers/environmentController.js'
import * as configController from '../controllers/configController.js'
import * as workflowController from '../controllers/workflowController.js'
import * as executionController from '../controllers/executionController.js'
import * as dashboardController from '../controllers/dashboardController.js'
import * as investigationController from '../controllers/investigationController.js'
import authRouter from './authRoutes.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireWorkspaceEditor } from '../middleware/authorizeRole.js'
import { authorizeAlert, authorizeEnvironment, authorizeExecution, authorizeProject, authorizeWorkflow } from '../middleware/authorizeResource.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { alertParamsSchema, environmentParamsSchema, executionParamsSchema, projectParamsSchema, workflowParamsSchema, validate } from '../validators/commonSchemas.js'
import { compareConfigSchema, createEnvironmentSchema, createProjectSchema, listProjectsQuerySchema, listQuerySchema, updateProjectSchema } from '../validators/projectValidators.js'
import { createEventSchema, createWorkflowSchema, updateWorkflowSchema, workflowListQuerySchema } from '../validators/workflowValidators.js'
import { configUpload } from '../middleware/uploadConfig.js'

const router = Router()
const wrap = (handler) => asyncHandler(handler)
router.use('/auth', authRouter)
router.use(authenticate)
const projectId = validate('params', projectParamsSchema)
const environmentId = validate('params', environmentParamsSchema)
const workflowId = validate('params', workflowParamsSchema)
const executionId = validate('params', executionParamsSchema)
const alertId = validate('params', alertParamsSchema)
const listQuery = validate('query', listQuerySchema)

router.post('/projects', requireWorkspaceEditor, validate('body', createProjectSchema), wrap(projectController.createProject))
router.get('/projects', validate('query', listProjectsQuerySchema), wrap(projectController.listProjects))
router.get('/projects/:projectId', projectId, authorizeProject, wrap(projectController.getProject))
router.put('/projects/:projectId', projectId, authorizeProject, requireWorkspaceEditor, validate('body', updateProjectSchema), wrap(projectController.updateProject))
router.delete('/projects/:projectId', projectId, authorizeProject, requireWorkspaceEditor, wrap(projectController.deleteProject))

router.post('/projects/:projectId/environments', projectId, authorizeProject, requireWorkspaceEditor, validate('body', createEnvironmentSchema), wrap(environmentController.createEnvironment))
router.get('/projects/:projectId/environments', projectId, authorizeProject, listQuery, wrap(environmentController.listEnvironments))
router.delete('/environments/:environmentId', environmentId, authorizeEnvironment, requireWorkspaceEditor, wrap(environmentController.deleteEnvironment))

router.post('/environments/:environmentId/config-snapshots', environmentId, authorizeEnvironment, requireWorkspaceEditor, configUpload, wrap(configController.createSnapshot))
router.get('/environments/:environmentId/config-snapshots', environmentId, authorizeEnvironment, listQuery, wrap(configController.listSnapshots))
router.post('/projects/:projectId/config-comparisons', projectId, authorizeProject, requireWorkspaceEditor, validate('body', compareConfigSchema), wrap(configController.createComparison))
router.get('/projects/:projectId/config-comparisons', projectId, authorizeProject, listQuery, wrap(configController.listComparisons))

router.post('/projects/:projectId/workflows', projectId, authorizeProject, requireWorkspaceEditor, validate('body', createWorkflowSchema), wrap(workflowController.createWorkflow))
router.get('/projects/:projectId/workflows', projectId, authorizeProject, validate('query', workflowListQuerySchema), wrap(workflowController.listWorkflows))
router.get('/workflows/:workflowId', workflowId, authorizeWorkflow, wrap(workflowController.getWorkflow))
router.put('/workflows/:workflowId', workflowId, authorizeWorkflow, requireWorkspaceEditor, validate('body', updateWorkflowSchema), wrap(workflowController.updateWorkflow))
router.delete('/workflows/:workflowId', workflowId, authorizeWorkflow, requireWorkspaceEditor, wrap(workflowController.deleteWorkflow))

router.post('/workflows/:workflowId/executions', workflowId, authorizeWorkflow, requireWorkspaceEditor, wrap(executionController.createExecution))
router.post('/executions/:executionId/events', executionId, authorizeExecution, requireWorkspaceEditor, validate('body', createEventSchema), wrap(executionController.recordEvent))
router.get('/executions/:executionId', executionId, authorizeExecution, wrap(executionController.getExecution))
router.get('/projects/:projectId/executions', projectId, authorizeProject, listQuery, wrap(executionController.listExecutions))

router.get('/projects/:projectId/dashboard', projectId, authorizeProject, wrap(dashboardController.getDashboard))
router.post('/projects/:projectId/investigations/analyze', projectId, authorizeProject, requireWorkspaceEditor, wrap(investigationController.analyzeProject))
router.get('/projects/:projectId/investigations', projectId, authorizeProject, listQuery, wrap(investigationController.listProject))
router.get('/projects/:projectId/alerts', projectId, authorizeProject, listQuery, wrap(dashboardController.listAlerts))
router.patch('/alerts/:alertId/resolve', alertId, authorizeAlert, requireWorkspaceEditor, wrap(dashboardController.resolveAlert))

export default router
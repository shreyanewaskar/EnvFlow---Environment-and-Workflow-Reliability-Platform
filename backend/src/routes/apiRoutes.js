import { Router } from 'express'
import * as projectController from '../controllers/projectController.js'
import * as environmentController from '../controllers/environmentController.js'
import * as configController from '../controllers/configController.js'
import * as workflowController from '../controllers/workflowController.js'
import * as executionController from '../controllers/executionController.js'
import * as dashboardController from '../controllers/dashboardController.js'
import * as investigationController from '../controllers/investigationController.js'
import * as requirementController from '../controllers/requirementController.js'
import authRouter from './authRoutes.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireWorkspaceEditor } from '../middleware/authorizeRole.js'
import { authorizeAlert, authorizeEnvironment, authorizeExecution, authorizeFeature, authorizeProject, authorizeRequirement, authorizeTestCase, authorizeWorkflow } from '../middleware/authorizeResource.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { alertParamsSchema, environmentParamsSchema, executionParamsSchema, projectParamsSchema, workflowParamsSchema, validate } from '../validators/commonSchemas.js'
import { compareConfigSchema, createEnvironmentSchema, createProjectSchema, listProjectsQuerySchema, listQuerySchema, updateProjectSchema } from '../validators/projectValidators.js'
import { createEventSchema, createWorkflowSchema, updateWorkflowSchema, workflowListQuerySchema } from '../validators/workflowValidators.js'
import {
	createFeatureSchema, createRequirementSchema, createTestCaseSchema, featureListQuerySchema, featureParamsSchema,
	mapFeaturesSchema, mapTestCasesSchema, recordTestExecutionSchema, requirementListQuerySchema,
	requirementParamsSchema, testCaseListQuerySchema, testCaseParamsSchema, updateFeatureSchema,
	updateRequirementSchema, updateTestCaseSchema, verifyRequirementSchema,
} from '../validators/requirementValidators.js'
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
const requirementId = validate('params', requirementParamsSchema)
const featureId = validate('params', featureParamsSchema)
const testCaseId = validate('params', testCaseParamsSchema)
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

router.post('/projects/:projectId/requirements', projectId, authorizeProject, requireWorkspaceEditor, validate('body', createRequirementSchema), wrap(requirementController.createRequirement))
router.get('/projects/:projectId/requirements', projectId, authorizeProject, validate('query', requirementListQuerySchema), wrap(requirementController.listRequirements))
router.get('/projects/:projectId/requirements/analysis', projectId, authorizeProject, wrap(requirementController.getProjectRequirementAnalysis))
router.get('/projects/:projectId/requirements/report', projectId, authorizeProject, wrap(requirementController.getProjectRequirementReport))
router.get('/projects/:projectId/requirements/report.csv', projectId, authorizeProject, wrap(requirementController.downloadProjectRequirementReport))
router.get('/requirements/:requirementId', requirementId, authorizeRequirement, wrap(requirementController.getRequirement))
router.put('/requirements/:requirementId', requirementId, authorizeRequirement, requireWorkspaceEditor, validate('body', updateRequirementSchema), wrap(requirementController.updateRequirement))
router.delete('/requirements/:requirementId', requirementId, authorizeRequirement, requireWorkspaceEditor, wrap(requirementController.deleteRequirement))
router.put('/requirements/:requirementId/features', requirementId, authorizeRequirement, requireWorkspaceEditor, validate('body', mapFeaturesSchema), wrap(requirementController.mapFeatures))
router.get('/requirements/:requirementId/features', requirementId, authorizeRequirement, wrap(requirementController.listRequirementFeatures))
router.put('/requirements/:requirementId/test-cases', requirementId, authorizeRequirement, requireWorkspaceEditor, validate('body', mapTestCasesSchema), wrap(requirementController.mapTestCases))
router.get('/requirements/:requirementId/test-cases', requirementId, authorizeRequirement, wrap(requirementController.listRequirementTestCases))
router.post('/requirements/:requirementId/verify', requirementId, authorizeRequirement, requireWorkspaceEditor, validate('body', verifyRequirementSchema), wrap(requirementController.verifyRequirement))

router.post('/projects/:projectId/features', projectId, authorizeProject, requireWorkspaceEditor, validate('body', createFeatureSchema), wrap(requirementController.createFeature))
router.get('/projects/:projectId/features', projectId, authorizeProject, validate('query', featureListQuerySchema), wrap(requirementController.listFeatures))
router.get('/features/:featureId', featureId, authorizeFeature, wrap(requirementController.getFeature))
router.put('/features/:featureId', featureId, authorizeFeature, requireWorkspaceEditor, validate('body', updateFeatureSchema), wrap(requirementController.updateFeature))
router.delete('/features/:featureId', featureId, authorizeFeature, requireWorkspaceEditor, wrap(requirementController.deleteFeature))

router.post('/projects/:projectId/test-cases', projectId, authorizeProject, requireWorkspaceEditor, validate('body', createTestCaseSchema), wrap(requirementController.createTestCase))
router.get('/projects/:projectId/test-cases', projectId, authorizeProject, validate('query', testCaseListQuerySchema), wrap(requirementController.listTestCases))
router.get('/test-cases/:testCaseId', testCaseId, authorizeTestCase, wrap(requirementController.getTestCase))
router.put('/test-cases/:testCaseId', testCaseId, authorizeTestCase, requireWorkspaceEditor, validate('body', updateTestCaseSchema), wrap(requirementController.updateTestCase))
router.delete('/test-cases/:testCaseId', testCaseId, authorizeTestCase, requireWorkspaceEditor, wrap(requirementController.deleteTestCase))
router.post('/test-cases/:testCaseId/executions', testCaseId, authorizeTestCase, requireWorkspaceEditor, validate('body', recordTestExecutionSchema), wrap(requirementController.recordTestExecution))
router.get('/test-cases/:testCaseId/executions', testCaseId, authorizeTestCase, validate('query', listQuerySchema), wrap(requirementController.listTestExecutions))

export default router
import ConfigComparison from '../models/ConfigComparison.js'
import ConfigSnapshot from '../models/ConfigSnapshot.js'
import Environment from '../models/Environment.js'
import Investigation from '../models/Investigation.js'
import Project from '../models/Project.js'
import Workflow from '../models/Workflow.js'
import WorkflowEvent from '../models/WorkflowEvent.js'
import WorkflowExecution from '../models/WorkflowExecution.js'
import { ApiError } from '../utils/ApiError.js'
import { getPagination, paginationResult } from '../utils/pagination.js'
import { findCorrelatedConfigurationDifferences } from './correlationEngine.js'

function normalize(value) {
  return String(value || '').replace(/[^a-z\d]/gi, '').toLowerCase()
}

function buildSuggestion(component, environmentName, keyName) {
  return `Verify whether the ${environmentName} ${component} endpoint or setting represented by ${keyName} is correct.`
}

export async function analyzeProjectCorrelations(projectId) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')

  const failedExecutions = await WorkflowExecution.find({ projectId, executionStatus: 'failed' }).sort({ createdAt: -1 })
  let createdCount = 0
  let matchingCount = 0

  for (const execution of failedExecutions) {
    const [workflow, events] = await Promise.all([
      Workflow.findOne({ _id: execution.workflowId, projectId, version: execution.workflowVersion }),
      WorkflowEvent.find({ executionId: execution._id, status: 'failed' }).sort({ timestamp: 1 }),
    ])
    if (!workflow || events.length === 0) continue

    const comparisons = await ConfigComparison.find({ projectId, comparisonStatus: 'completed' }).sort({ createdAt: -1 })
    for (const event of events) {
      const step = workflow.steps.find((item) => item.stepId === event.stepId)
      if (!step || normalize(step.component) !== normalize(event.component)) continue

      for (const comparison of comparisons) {
        const [sourceEnvironment, targetEnvironment, sourceSnapshot, targetSnapshot] = await Promise.all([
          Environment.findOne({ _id: comparison.sourceEnvironmentId, projectId }),
          Environment.findOne({ _id: comparison.targetEnvironmentId, projectId }),
          ConfigSnapshot.findOne({ _id: comparison.sourceSnapshotId, projectId }).select('+configurationKeys.safeValue'),
          ConfigSnapshot.findOne({ _id: comparison.targetSnapshotId, projectId }).select('+configurationKeys.safeValue'),
        ])
        if (!sourceEnvironment || !targetEnvironment || !sourceSnapshot || !targetSnapshot) continue

        const findings = findCorrelatedConfigurationDifferences({
          failedEvent: event,
          comparison,
          sourceEnvironment,
          targetEnvironment,
          sourceSnapshot,
          targetSnapshot,
        })

        for (const finding of findings) {
          matchingCount += 1
          const environmentName = finding.environmentNames.includes('Production') ? 'Production' : finding.environmentNames[0]
          const investigation = await Investigation.updateOne({
            executionId: execution._id,
            failedStepId: event.stepId,
            configurationKeyName: finding.keyName,
            relatedConfigComparisonId: comparison._id,
          }, {
            $setOnInsert: {
              projectId,
              executionId: execution._id,
              relatedWorkflowId: workflow._id,
              workflowVersion: execution.workflowVersion,
              failedStepId: event.stepId,
              failedStepName: event.stepName,
              relatedConfigComparisonId: comparison._id,
              suspectedComponent: step.component,
              configurationKeyName: finding.keyName,
              environmentNames: finding.environmentNames,
              possibleIssue: `Possible correlation: ${finding.keyName} differs between compared environments while the ${step.component} workflow step failed.`,
              suggestedInvestigation: buildSuggestion(step.component, environmentName, finding.keyName),
              confidenceLevel: 'low',
              explanation: `The failed workflow event identifies component "${step.component}". The key "${finding.keyName}" explicitly matches that component name and is listed as mismatched in this completed comparison. The stored source and target snapshots also contain different approved, non-sensitive values for this key. This is a possible correlation only; it does not establish that the configuration difference caused the failure.`,
              evidence: {
                executionStatus: 'failed',
                eventId: event._id,
                eventTimestamp: event.timestamp,
                workflowStepComponent: step.component,
                configComparisonId: comparison._id,
                sourceEnvironmentId: sourceEnvironment._id,
                targetEnvironmentId: targetEnvironment._id,
                sourceSnapshotId: sourceSnapshot._id,
                targetSnapshotId: targetSnapshot._id,
                differenceType: 'mismatched',
              },
            },
          }, { upsert: true })
          if (investigation.upsertedCount) createdCount += 1
        }
      }
    }
  }

  return { analyzedExecutions: failedExecutions.length, matchingFindings: matchingCount, createdFindings: createdCount }
}

export async function listProjectInvestigations(projectId, query) {
  if (!await Project.exists({ _id: projectId })) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.')
  const { page, limit, skip } = getPagination(query)
  const filter = { projectId }
  const [data, total] = await Promise.all([
    Investigation.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('relatedWorkflowId', 'name version')
      .populate('relatedConfigComparisonId', 'sourceEnvironmentId targetEnvironmentId mismatchedKeys comparisonStatus createdAt')
      .populate('evidence.eventId', 'stepId stepName component status timestamp'),
    Investigation.countDocuments(filter),
  ])
  return { data, pagination: paginationResult(page, limit, total) }
}
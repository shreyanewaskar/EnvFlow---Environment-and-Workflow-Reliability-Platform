import mongoose from 'mongoose'

const investigationSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  executionId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkflowExecution', required: true },
  relatedWorkflowId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workflow', required: true },
  workflowVersion: { type: Number, required: true, min: 1 },
  failedStepId: { type: String, required: true, trim: true, maxlength: 100 },
  failedStepName: { type: String, required: true, trim: true, maxlength: 160 },
  relatedConfigComparisonId: { type: mongoose.Schema.Types.ObjectId, ref: 'ConfigComparison', default: null },
  suspectedComponent: { type: String, trim: true, maxlength: 120, default: '' },
  configurationKeyName: { type: String, trim: true, maxlength: 200, default: '' },
  environmentNames: [{ type: String, trim: true, maxlength: 120 }],
  possibleIssue: { type: String, required: true, trim: true, maxlength: 500 },
  suggestedInvestigation: { type: String, required: true, trim: true, maxlength: 500 },
  confidenceLevel: { type: String, enum: ['low', 'medium', 'high'], required: true },
  explanation: { type: String, required: true, trim: true, maxlength: 2000 },
  evidence: {
    executionStatus: { type: String, required: true, enum: ['failed', 'stuck'] },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkflowEvent', required: true },
    eventTimestamp: { type: Date, required: true },
    workflowStepComponent: { type: String, required: true, trim: true, maxlength: 120 },
    configComparisonId: { type: mongoose.Schema.Types.ObjectId, ref: 'ConfigComparison', required: true },
    sourceEnvironmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Environment', required: true },
    targetEnvironmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Environment', required: true },
    sourceSnapshotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ConfigSnapshot', required: true },
    targetSnapshotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ConfigSnapshot', required: true },
    differenceType: { type: String, enum: ['mismatched', 'missing', 'extra'], required: true },
  },
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw' })

investigationSchema.index({ projectId: 1, createdAt: -1 })
investigationSchema.index({ executionId: 1, createdAt: -1 })
investigationSchema.index({ relatedConfigComparisonId: 1 })
investigationSchema.index({ executionId: 1, failedStepId: 1, configurationKeyName: 1, relatedConfigComparisonId: 1 }, { unique: true })

export default mongoose.model('Investigation', investigationSchema)
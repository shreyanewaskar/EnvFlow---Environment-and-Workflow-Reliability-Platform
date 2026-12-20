import mongoose from 'mongoose'

const workflowExecutionSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  workflowId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workflow', required: true },
  workflowVersion: { type: Number, required: true, min: 1 },
  executionStatus: {
    type: String,
    enum: ['queued', 'running', 'succeeded', 'failed', 'stuck', 'incomplete'],
    required: true,
    default: 'queued',
  },
  startedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  lastEventAt: { type: Date, default: null },
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw' })

workflowExecutionSchema.index({ projectId: 1, createdAt: -1 })
workflowExecutionSchema.index({ workflowId: 1, createdAt: -1 })
workflowExecutionSchema.index({ projectId: 1, executionStatus: 1, lastEventAt: 1 })

export default mongoose.model('WorkflowExecution', workflowExecutionSchema)
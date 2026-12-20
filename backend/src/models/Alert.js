import mongoose from 'mongoose'

const alertSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  executionId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkflowExecution', required: true },
  alertType: { type: String, enum: ['workflow_failed', 'workflow_stuck', 'workflow_incomplete'], required: true },
  severity: { type: String, enum: ['info', 'warning', 'critical'], required: true, default: 'warning' },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  isResolved: { type: Boolean, required: true, default: false },
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw' })

alertSchema.index({ projectId: 1, isResolved: 1, createdAt: -1 })
alertSchema.index({ executionId: 1, createdAt: -1 })
alertSchema.index({ executionId: 1, alertType: 1 }, { unique: true })

export default mongoose.model('Alert', alertSchema)
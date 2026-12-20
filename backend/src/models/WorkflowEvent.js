import mongoose from 'mongoose'

const workflowEventSchema = new mongoose.Schema({
  executionId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkflowExecution', required: true },
  stepId: { type: String, required: true, trim: true, maxlength: 100 },
  stepName: { type: String, required: true, trim: true, maxlength: 160 },
  component: { type: String, required: true, trim: true, maxlength: 120 },
  status: { type: String, enum: ['pending', 'succeeded', 'failed', 'skipped'], required: true },
  message: { type: String, trim: true, maxlength: 1000, default: '' },
  timestamp: { type: Date, required: true, default: Date.now },
}, { versionKey: false, strict: 'throw' })

workflowEventSchema.index({ executionId: 1, timestamp: 1 })
workflowEventSchema.index({ executionId: 1, stepId: 1, timestamp: -1 })

export default mongoose.model('WorkflowEvent', workflowEventSchema)
import mongoose from 'mongoose'

const workflowEventSchema = new mongoose.Schema({
  executionId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkflowExecution', required: true },
  eventId: { type: String, trim: true, maxlength: 128, default: null },
  stepId: { type: String, required: true, trim: true, maxlength: 100 },
  stepName: { type: String, required: true, trim: true, maxlength: 160 },
  component: { type: String, required: true, trim: true, maxlength: 120 },
  status: { type: String, enum: ['pending', 'running', 'succeeded', 'failed', 'skipped'], required: true },
  message: { type: String, trim: true, maxlength: 1000, default: '' },
  timestamp: { type: Date, required: true, default: Date.now },
}, { versionKey: false, strict: 'throw' })

workflowEventSchema.index({ executionId: 1, timestamp: 1 })
workflowEventSchema.index({ executionId: 1, stepId: 1, timestamp: -1 })
workflowEventSchema.index({ executionId: 1, eventId: 1 }, { unique: true, partialFilterExpression: { eventId: { $type: 'string' } } })

workflowEventSchema.pre('save', function preventEventMutation() {
  if (!this.isNew) throw new Error('Workflow events are append-only and cannot be changed.')
})

workflowEventSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne'], function preventEventQueryMutation() {
  throw new Error('Workflow events are append-only and cannot be changed.')
})

export default mongoose.model('WorkflowEvent', workflowEventSchema)
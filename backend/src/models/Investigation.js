import mongoose from 'mongoose'

const investigationSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  executionId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkflowExecution', required: true },
  relatedConfigComparisonId: { type: mongoose.Schema.Types.ObjectId, ref: 'ConfigComparison', default: null },
  suspectedComponent: { type: String, trim: true, maxlength: 120, default: '' },
  possibleIssue: { type: String, required: true, trim: true, maxlength: 500 },
  confidenceLevel: { type: String, enum: ['low', 'medium', 'high'], required: true },
  explanation: { type: String, required: true, trim: true, maxlength: 2000 },
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw' })

investigationSchema.index({ projectId: 1, createdAt: -1 })
investigationSchema.index({ executionId: 1, createdAt: -1 })
investigationSchema.index({ relatedConfigComparisonId: 1 })

export default mongoose.model('Investigation', investigationSchema)
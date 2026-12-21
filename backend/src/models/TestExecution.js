import mongoose from 'mongoose'

const testExecutionSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  testCaseId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestCase', required: true },
  executionStatus: { type: String, enum: ['NOT_RUN', 'PASSED', 'FAILED'], required: true },
  notes: { type: String, trim: true, maxlength: 2000, default: '' },
  executedAt: { type: Date, required: true, default: Date.now },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw' })

testExecutionSchema.index({ projectId: 1, executedAt: -1 })
testExecutionSchema.index({ testCaseId: 1, executedAt: -1 })
testExecutionSchema.index({ projectId: 1, executionStatus: 1, executedAt: -1 })

export default mongoose.model('TestExecution', testExecutionSchema)

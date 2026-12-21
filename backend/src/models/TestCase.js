import mongoose from 'mongoose'

const testCaseSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  testCaseCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 64 },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  steps: {
    type: [{ type: String, trim: true, maxlength: 1000 }],
    required: true,
    default: [],
    validate: { validator: (steps) => steps.length <= 100, message: 'A test case may contain at most 100 steps.' },
  },
  expectedResult: { type: String, required: true, trim: true, maxlength: 2000 },
  executionStatus: { type: String, enum: ['NOT_RUN', 'PASSED', 'FAILED'], required: true, default: 'NOT_RUN' },
  lastExecutedAt: { type: Date, default: null },
}, { timestamps: true, strict: 'throw' })

testCaseSchema.pre('validate', function normalizeTestCaseCode() {
  if (this.testCaseCode) this.testCaseCode = this.testCaseCode.trim().toUpperCase()
})
testCaseSchema.index({ projectId: 1, testCaseCode: 1 }, { unique: true })
testCaseSchema.index({ projectId: 1, executionStatus: 1, updatedAt: -1 })

export default mongoose.model('TestCase', testCaseSchema)

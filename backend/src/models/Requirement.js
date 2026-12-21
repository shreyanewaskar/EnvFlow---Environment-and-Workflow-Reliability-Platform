import mongoose from 'mongoose'

const verificationEvidenceSchema = new mongoose.Schema({
  method: { type: String, enum: ['manual', 'test_review'], required: true },
  note: { type: String, required: true, trim: true, maxlength: 2000 },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recordedAt: { type: Date, required: true, default: Date.now },
  testExecutionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TestExecution' }],
}, { _id: false, strict: 'throw' })

const requirementSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  requirementCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 64 },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true, default: 'medium' },
  implementationStatus: {
    type: String,
    enum: ['NOT_STARTED', 'IN_PROGRESS', 'IMPLEMENTED', 'VERIFIED'],
    required: true,
    default: 'NOT_STARTED',
  },
  featureIds: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Feature' }],
    default: [],
    validate: { validator: (ids) => new Set(ids.map(String)).size === ids.length, message: 'Feature mappings must be unique.' },
  },
  testCaseIds: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TestCase' }],
    default: [],
    validate: { validator: (ids) => new Set(ids.map(String)).size === ids.length, message: 'Test case mappings must be unique.' },
  },
  verificationEvidence: { type: verificationEvidenceSchema, default: null },
}, { timestamps: true, strict: 'throw' })

requirementSchema.pre('validate', function normalizeRequirementCode() {
  if (this.requirementCode) this.requirementCode = this.requirementCode.trim().toUpperCase()
  if (this.verificationEvidence?.method === 'test_review' && this.verificationEvidence.testExecutionIds.length === 0) {
    this.invalidate('verificationEvidence.testExecutionIds', 'Test-review evidence requires at least one passing execution reference.')
  }
  if (this.verificationEvidence?.method === 'manual' && this.verificationEvidence.testExecutionIds.length > 0) {
    this.invalidate('verificationEvidence.testExecutionIds', 'Manual evidence cannot contain test execution references.')
  }
  if (this.implementationStatus === 'VERIFIED' && !this.verificationEvidence) {
    this.invalidate('verificationEvidence', 'Verified requirements require recorded verification evidence.')
  }
  if (this.verificationEvidence && this.implementationStatus !== 'VERIFIED') {
    this.invalidate('verificationEvidence', 'Verification evidence is only valid for verified requirements.')
  }
})
requirementSchema.index({ projectId: 1, requirementCode: 1 }, { unique: true })
requirementSchema.index({ projectId: 1, implementationStatus: 1, createdAt: -1 })

export default mongoose.model('Requirement', requirementSchema)

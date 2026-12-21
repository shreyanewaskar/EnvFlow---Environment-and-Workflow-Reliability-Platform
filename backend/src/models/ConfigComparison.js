import mongoose from 'mongoose'
import { isApprovedSafeValue } from '../services/configPolicy.js'

const comparisonRowSchema = new mongoose.Schema({
  keyName: { type: String, required: true, trim: true, maxlength: 200 },
  sourcePresent: { type: Boolean, required: true },
  targetPresent: { type: Boolean, required: true },
  isSensitive: { type: Boolean, required: true, default: false },
  status: { type: String, enum: ['matching', 'different', 'missing', 'not-compared'], required: true },
  sourceValue: { type: String, maxlength: 2000, select: false },
  targetValue: { type: String, maxlength: 2000, select: false },
}, { _id: false, strict: 'throw' })

comparisonRowSchema.pre('validate', function rejectUnapprovedComparisonValues() {
  if (this.isSensitive && (this.sourceValue !== undefined || this.targetValue !== undefined)) {
    this.invalidate('sourceValue', 'Sensitive configuration values cannot be stored in comparison results.')
  }
  if (this.sourceValue !== undefined && !isApprovedSafeValue(this.keyName, this.sourceValue)) {
    this.invalidate('sourceValue', 'Configuration value is not approved for comparison persistence.')
  }
  if (this.targetValue !== undefined && !isApprovedSafeValue(this.keyName, this.targetValue)) {
    this.invalidate('targetValue', 'Configuration value is not approved for comparison persistence.')
  }
})

const configComparisonSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  sourceEnvironmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Environment', required: true },
  targetEnvironmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Environment', required: true },
  sourceSnapshotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ConfigSnapshot', required: true },
  targetSnapshotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ConfigSnapshot', required: true },
  missingKeys: [{ type: String, trim: true, maxlength: 200 }],
  extraKeys: [{ type: String, trim: true, maxlength: 200 }],
  matchingKeys: [{ type: String, trim: true, maxlength: 200 }],
  mismatchedKeys: [{ type: String, trim: true, maxlength: 200 }],
  uncomparedKeys: [{ type: String, trim: true, maxlength: 200 }],
  uncomparedSensitiveKeys: [{ type: String, trim: true, maxlength: 200 }],
  comparisonRows: { type: [comparisonRowSchema], default: [] },
  summary: {
    matching: { type: Number, min: 0, default: 0 },
    different: { type: Number, min: 0, default: 0 },
    missing: { type: Number, min: 0, default: 0 },
    notCompared: { type: Number, min: 0, default: 0 },
  },
  comparisonStatus: { type: String, enum: ['completed', 'failed'], required: true, default: 'completed' },
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw' })

configComparisonSchema.index({ projectId:  1, createdAt: -1 })
configComparisonSchema.index({ sourceEnvironmentId: 1, targetEnvironmentId: 1, createdAt: -1 })

export default mongoose.model('ConfigComparison', configComparisonSchema)
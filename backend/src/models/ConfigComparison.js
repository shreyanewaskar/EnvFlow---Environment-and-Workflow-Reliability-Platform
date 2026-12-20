import mongoose from 'mongoose'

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
  comparisonStatus: { type: String, enum: ['completed', 'failed'], required: true, default: 'completed' },
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw' })

configComparisonSchema.index({ projectId:  1, createdAt: -1 })
configComparisonSchema.index({ sourceEnvironmentId: 1, targetEnvironmentId: 1, createdAt: -1 })

export default mongoose.model('ConfigComparison', configComparisonSchema)
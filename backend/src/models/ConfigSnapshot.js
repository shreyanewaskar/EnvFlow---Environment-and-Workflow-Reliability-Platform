import mongoose from 'mongoose'
import { isApprovedSafeValue } from '../services/configPolicy.js'

const configurationKeySchema = new mongoose.Schema({
  keyName: { type: String, required: true, trim: true, maxlength: 200 },
  isPresent: { type: Boolean, required: true, default: true },
  isSensitive: { type: Boolean, required: true, default: false },
  safeValue: {
    type: String,
    maxlength: 2000,
    select: false,
    validate: {
      validator(value) { return !this.isSensitive && isApprovedSafeValue(this.keyName, value) },
      message: 'Configuration value is not approved for persistence.',
    },
  },
}, { _id: false, strict: 'throw' })

configurationKeySchema.pre('validate', function rejectSensitiveSafeValue() {
  if (this.isSensitive && this.safeValue !== undefined) {
    this.invalidate('safeValue', 'Sensitive configuration values cannot be stored.')
  }
})

const configSnapshotSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  environmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Environment', required: true },
  uploadedFileName: { type: String, required: true, trim: true, maxlength: 255 },
  configurationKeys: {
    type: [configurationKeySchema],
    required: true,
    validate: { validator: (keys) => keys.length <= 1000, message: 'A snapshot may contain at most 1000 keys.' },
  },
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw' })

configSnapshotSchema.index({ projectId: 1, environmentId: 1, createdAt: -1 })

export default mongoose.model('ConfigSnapshot', configSnapshotSchema)
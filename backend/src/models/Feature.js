import mongoose from 'mongoose'

const featureSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  module: { type: String, trim: true, maxlength: 120, default: '' },
}, { timestamps: true, strict: 'throw' })

featureSchema.index({ projectId: 1, name: 1 })

export default mongoose.model('Feature', featureSchema)

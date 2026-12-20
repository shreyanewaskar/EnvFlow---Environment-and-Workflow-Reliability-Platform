import mongoose from 'mongoose'

const environmentSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  name: { type: String, enum: ['Development', 'Staging', 'Production'], required: true },
  description: { type: String, trim: true, maxlength: 1000, default: '' },
}, { timestamps: true, strict: 'throw' })

environmentSchema.index({ projectId: 1, name: 1 }, { unique: true })

export default mongoose.model('Environment', environmentSchema)
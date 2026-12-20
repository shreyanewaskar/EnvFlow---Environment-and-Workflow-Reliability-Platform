import mongoose from 'mongoose'

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  nameNormalized: { type: String, required: true, trim: true, lowercase: true, select: false },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
}, { timestamps: true, strict: 'throw' })

projectSchema.pre('validate', function normalizeProjectName() {
  if (this.name) this.nameNormalized = this.name.trim().toLocaleLowerCase('en')
})
projectSchema.index({ ownerId: 1, nameNormalized: 1 }, { unique: true })

export default mongoose.model('Project', projectSchema)
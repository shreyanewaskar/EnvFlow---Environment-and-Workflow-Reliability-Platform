import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'member', 'viewer'], default: 'member', required: true },
  tokenVersion: { type: Number, min: 0, default: 0, select: false },
}, {
  timestamps: true,
  strict: 'throw',
  toJSON: { transform(_doc, ret) { delete ret.passwordHash; delete ret.tokenVersion; return ret } },
})

userSchema.index({ email: 1 }, { unique: true })

export default mongoose.model('User', userSchema)
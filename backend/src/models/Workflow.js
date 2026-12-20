import mongoose from 'mongoose'

const workflowStepSchema = new mongoose.Schema({
  stepId: { type: String, required: true, trim: true, maxlength: 100 },
  stepName: { type: String, required: true, trim: true, maxlength: 160 },
  component: { type: String, required: true, trim: true, maxlength: 120 },
  sequence: { type: Number, required: true, min: 1, max: 1000 },
  expectedDuration: { type: Number, required: true, min: 1, max: 10080 },
  isRequired: { type: Boolean, required: true, default: true },
}, { _id: false, strict: 'throw' })

const workflowSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  workflowKey: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  steps: {
    type: [workflowStepSchema], required: true,
    validate: [
      { validator: (steps) => steps.length > 0 && steps.length <= 100, message: 'A workflow must contain between 1 and 100 steps.' },
      { validator: (steps) => new Set(steps.map((step) => step.stepId)).size === steps.length, message: 'Step IDs must be unique.' },
      { validator: (steps) => new Set(steps.map((step) => step.sequence)).size === steps.length, message: 'Step sequences must be unique.' },
    ],
  },
  timeoutMinutes: { type: Number, required: true, min: 1, max: 10080, default: 60 },
  version: { type: Number, required: true, min: 1 },
}, { timestamps: true, strict: 'throw' })

workflowSchema.index({ workflowKey: 1, version: 1 }, { unique: true })
workflowSchema.index({ projectId: 1, workflowKey: 1, version: -1 })

export default mongoose.model('Workflow', workflowSchema)
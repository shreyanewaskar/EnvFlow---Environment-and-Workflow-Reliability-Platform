import { z } from 'zod'
import { paginationSchema } from './commonSchemas.js'

const workflowStepSchema = z.object({
  stepId: z.string().trim().min(1).max(100),
  stepName: z.string().trim().min(1).max(160),
  component: z.string().trim().min(1).max(120),
  sequence: z.number().int().min(1).max(1000),
  expectedDuration: z.number().min(1).max(10080),
  isRequired: z.boolean().default(true),
}).strict()

export const createWorkflowSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional().default(''),
  steps: z.array(workflowStepSchema).min(1).max(100),
  timeoutMinutes: z.number().int().min(1).max(10080).optional().default(60),
}).strict().refine((value) => new Set(value.steps.map((step) => step.stepId)).size === value.steps.length, {
  message: 'Step IDs must be unique.', path: ['steps'],
}).refine((value) => new Set(value.steps.map((step) => step.sequence)).size === value.steps.length, {
  message: 'Step sequence numbers must be unique.', path: ['steps'],
})

export const updateWorkflowSchema = createWorkflowSchema
export const workflowListQuerySchema = paginationSchema.extend({
  latestOnly: z.preprocess((value) => value === 'false' ? false : value === 'true' ? true : value, z.boolean().default(true)),
})

const eventStatusAliases = {
  started: 'running',
  in_progress: 'running',
  completed: 'succeeded',
  success: 'succeeded',
  failure: 'failed',
  error: 'failed',
}

export const createEventSchema = z.preprocess((input) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return input
  const { stepKey, eventType, occurredAt, safeMessage, ...canonical } = input
  const eventStatus = eventType ? eventStatusAliases[eventType] || eventType : undefined
  return {
    ...canonical,
    stepId: canonical.stepId ?? stepKey,
    status: canonical.status ?? eventStatus,
    timestamp: canonical.timestamp ?? occurredAt,
    message: canonical.message ?? safeMessage,
  }
}, z.object({
  eventId: z.string().trim().min(1).max(128).optional(),
  stepId: z.string().trim().min(1).max(100),
  status: z.enum(['pending', 'running', 'succeeded', 'failed', 'skipped']),
  message: z.string().trim().max(1000).optional().default(''),
  timestamp: z.coerce.date().optional(),
}).strict())
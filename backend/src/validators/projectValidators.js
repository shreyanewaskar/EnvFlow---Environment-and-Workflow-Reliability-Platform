import { z } from 'zod'
import { objectIdSchema, paginationSchema } from './commonSchemas.js'

export const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional().default(''),
  ownerId: objectIdSchema,
}).strict()

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required.')

export const listProjectsQuerySchema = paginationSchema.extend({ ownerId: objectIdSchema })

export const createEnvironmentSchema = z.object({
  name: z.enum(['Development', 'Staging', 'Production']),
  description: z.string().trim().max(1000).optional().default(''),
}).strict()

export const listQuerySchema = paginationSchema

export const compareConfigSchema = z.object({
  sourceEnvironmentId: objectIdSchema,
  targetEnvironmentId: objectIdSchema,
}).strict().refine((value) => value.sourceEnvironmentId !== value.targetEnvironmentId, {
  message: 'Source and target environments must be different.',
})
import { z } from 'zod'
import { objectIdSchema, paginationSchema } from './commonSchemas.js'

const uniqueIds = (ids) => new Set(ids).size === ids.length
const codeSchema = z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/)
const linkedIdsSchema = z.array(objectIdSchema).max(200).refine(uniqueIds, 'Linked IDs must be unique.')

export const requirementParamsSchema = z.object({ requirementId: objectIdSchema })
export const featureParamsSchema = z.object({ featureId: objectIdSchema })
export const testCaseParamsSchema = z.object({ testCaseId: objectIdSchema })

export const createRequirementSchema = z.object({
  requirementCode: codeSchema,
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional().default(''),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional().default('medium'),
  implementationStatus: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'IMPLEMENTED']).optional().default('NOT_STARTED'),
}).strict()

export const updateRequirementSchema = z.object({
  requirementCode: codeSchema.optional(),
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  implementationStatus: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'IMPLEMENTED', 'VERIFIED']).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required.')

export const requirementListQuerySchema = paginationSchema.extend({
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'IMPLEMENTED', 'VERIFIED']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  search: z.string().trim().max(120).optional(),
  finding: z.enum(['unmapped', 'missing_test', 'verification_pending', 'failed_verification', 'uncovered', 'partial', 'covered']).optional(),
})

export const createFeatureSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional().default(''),
  module: z.string().trim().max(120).optional().default(''),
}).strict()
export const updateFeatureSchema = createFeatureSchema.partial().strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required.')
export const featureListQuerySchema = paginationSchema.extend({ search: z.string().trim().max(120).optional() })

export const createTestCaseSchema = z.object({
  testCaseCode: codeSchema,
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional().default(''),
  steps: z.array(z.string().trim().min(1).max(1000)).max(100).optional().default([]),
  expectedResult: z.string().trim().min(1).max(2000),
}).strict()
export const updateTestCaseSchema = createTestCaseSchema.omit({ testCaseCode: true }).partial().strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required.')
export const testCaseListQuerySchema = paginationSchema.extend({
  executionStatus: z.enum(['NOT_RUN', 'PASSED', 'FAILED']).optional(),
  search: z.string().trim().max(120).optional(),
})

export const mapFeaturesSchema = z.object({ featureIds: linkedIdsSchema }).strict()
export const mapTestCasesSchema = z.object({ testCaseIds: linkedIdsSchema }).strict()
export const recordTestExecutionSchema = z.object({
  executionStatus: z.enum(['NOT_RUN', 'PASSED', 'FAILED']),
  notes: z.string().trim().max(2000).optional().default(''),
}).strict()
export const verifyRequirementSchema = z.object({
  method: z.enum(['manual', 'test_review']),
  note: z.string().trim().min(1).max(2000),
  testExecutionIds: z.array(objectIdSchema).max(200).optional().default([]).refine(uniqueIds, 'Test execution IDs must be unique.'),
}).strict().superRefine((value, context) => {
  if (value.method === 'test_review' && value.testExecutionIds.length === 0) {
    context.addIssue({ code: 'custom', path: ['testExecutionIds'], message: 'Test review evidence requires at least one passing execution.' })
  }
  if (value.method === 'manual' && value.testExecutionIds.length > 0) {
    context.addIssue({ code: 'custom', path: ['testExecutionIds'], message: 'Manual evidence cannot reference test executions.' })
  }
})

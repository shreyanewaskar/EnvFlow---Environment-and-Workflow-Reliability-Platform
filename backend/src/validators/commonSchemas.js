import { z } from 'zod'

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid MongoDB ObjectId.')
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).passthrough()

export const projectParamsSchema = z.object({ projectId: objectIdSchema })
export const environmentParamsSchema = z.object({ environmentId: objectIdSchema })
export const workflowParamsSchema = z.object({ workflowId: objectIdSchema })
export const executionParamsSchema = z.object({ executionId: objectIdSchema })
export const alertParamsSchema = z.object({ alertId: objectIdSchema })

export const validate = (target, schema) => (request, response, next) => {
  const result = schema.safeParse(request[target])
  if (!result.success) {
    const error = new Error('Request validation failed.')
    error.statusCode = 400
    error.code = 'VALIDATION_ERROR'
    error.details = result.error.issues.map(({ path, message }) => ({ path: path.join('.'), message }))
    return next(error)
  }
  request.validated ||= {}
  request.validated[target] = result.data
  if (target !== 'query') request[target] = result.data
  return next()
}
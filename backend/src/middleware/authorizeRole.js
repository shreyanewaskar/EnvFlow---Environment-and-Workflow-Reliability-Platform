import { ApiError } from '../utils/ApiError.js'

export function requireWorkspaceEditor(request, response, next) {
  if (request.user?.role === 'viewer') {
    return next(new ApiError(403, 'INSUFFICIENT_ROLE', 'Your account has read-only access.'))
  }
  return next()
}

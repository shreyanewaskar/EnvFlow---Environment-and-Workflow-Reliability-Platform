import { ApiError } from '../utils/ApiError.js'
import User from '../models/User.js'
import { verifyAccessToken } from '../services/authService.js'

export async function authenticate(request, response, next) {
  const authorization = request.get('authorization') || ''
  const match = authorization.match(/^Bearer\s+(.+)$/i)
  if (!match) return next(new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Sign in to access this resource.'))

  let claims
  try {
    claims = verifyAccessToken(match[1])
  } catch (error) {
    if (error.code === 'AUTH_NOT_CONFIGURED') return next(error)
    return next(new ApiError(401, 'INVALID_SESSION', 'Your session is invalid or expired. Sign in again.'))
  }

  const user = await User.findById(claims.sub).select('+tokenVersion')
  if (!user || (user.tokenVersion || 0) !== (claims.tokenVersion || 0)) {
    return next(new ApiError(401, 'INVALID_SESSION', 'Your session is invalid or expired. Sign in again.'))
  }
  request.user = { id: user._id.toString(), role: user.role, tokenVersion: user.tokenVersion || 0 }
  return next()
}

import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

const PASSWORD_HASH_ROUNDS = 12
const TOKEN_LIFETIME = '8h'
let developmentJwtSecret

function getJwtSecret() {
  const configuredSecret = process.env.JWT_SECRET
  const invalidConfiguredSecret = !configuredSecret || Buffer.byteLength(configuredSecret) < 32 || configuredSecret === 'change-me'
  if (invalidConfiguredSecret && process.env.NODE_ENV === 'development') {
    developmentJwtSecret ||= randomBytes(48).toString('base64url')
    return developmentJwtSecret
  }
  if (invalidConfiguredSecret) {
    throw new ApiError(500, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured on the server.')
  }
  return configuredSecret
}

export function assertAuthConfiguration() {
  getJwtSecret()
}

function toPublicUser(user) {
  return { id: user._id.toString(), name: user.name, email: user.email, role: user.role }
}

function createAccessToken(user) {
  return jwt.sign({ tokenVersion: user.tokenVersion || 0 }, getJwtSecret(), {
    subject: user._id.toString(),
    expiresIn: TOKEN_LIFETIME,
    issuer: 'envflow-api',
    audience: 'envflow-client',
  })
}

export async function registerUser({ name, email, password }) {
  getJwtSecret()
  const normalizedEmail = email.trim().toLowerCase()
  const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS)
  try {
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash, role: 'member' })
    return { user: toPublicUser(user), accessToken: createAccessToken(user) }
  } catch (error) {
    if (error.code === 11000) throw new ApiError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists.')
    throw error
  }
}

export async function loginUser({ email, password }) {
  getJwtSecret()
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash +tokenVersion')
  const validPassword = user
    ? await bcrypt.compare(password, user.passwordHash)
    : await bcrypt.compare(password, '$2b$12$C6UzMDM.H6dfI/f/IKcEe.5JzsVv7gQyJvSgMY5fCveP4WZzIuKSG')
  if (!user || !validPassword) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
  return { user: toPublicUser(user), accessToken: createAccessToken(user) }
}

export async function revokeUserSessions(userId, tokenVersion) {
  const result = await User.updateOne({ _id: userId, tokenVersion }, { $inc: { tokenVersion: 1 } })
  if (!result.matchedCount) throw new ApiError(401, 'INVALID_SESSION', 'This session is no longer valid. Sign in again.')
}

export async function getAuthenticatedUser(userId) {
  const user = await User.findById(userId)
  if (!user) throw new ApiError(401, 'INVALID_SESSION', 'This session is no longer valid. Sign in again.')
  return toPublicUser(user)
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
    issuer: 'envflow-api',
    audience: 'envflow-client',
  })
}

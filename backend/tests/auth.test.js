import { jest } from '@jest/globals'
import bcrypt from 'bcryptjs'
import { registerSchema, loginSchema } from '../src/validators/authValidators.js'

const testUserId = '665000000000000000000010'
const User = { create: jest.fn(), findOne: jest.fn(), findById: jest.fn(), updateOne: jest.fn() }

jest.unstable_mockModule('../src/models/User.js', () => ({ default: User }))
process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters-long'
const { registerUser, loginUser, revokeUserSessions, verifyAccessToken } = await import('../src/services/authService.js')

beforeEach(() => jest.clearAllMocks())

describe('authentication validation and services', () => {
  it('requires a strong password and rejects client-assigned roles', () => {
    expect(registerSchema.safeParse({ name: 'Test', email: 'test@example.test', password: 'short' }).success).toBe(false)
    expect(registerSchema.safeParse({ name: 'Test', email: 'test@example.test', password: 'valid-demo-password', role: 'admin' }).success).toBe(false)
    expect(registerSchema.safeParse({ name: 'Test', email: 'test@example.test', password: 'a'.repeat(73) }).success).toBe(false)
    expect(loginSchema.safeParse({ email: 'TEST@example.test', password: 'anything' }).data.email).toBe('test@example.test')
  })

  it('hashes a registered password and returns a signed token without the hash', async () => {
    User.create.mockImplementation(async (values) => ({
      ...values,
      _id: { toString: () => testUserId },
      tokenVersion: 0,
    }))

    const result = await registerUser({ name: ' Demo User ', email: 'DEMO@example.test', password: 'correct horse battery staple' })
    const claims = verifyAccessToken(result.accessToken)

    expect(User.create).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Demo User',
      email: 'demo@example.test',
      role: 'member',
    }))
    expect(User.create.mock.calls[0][0].passwordHash).not.toBe('correct horse battery staple')
    expect(result.user).toEqual({ id: testUserId, name: 'Demo User', email: 'demo@example.test', role: 'member' })
    expect(result).not.toHaveProperty('passwordHash')
    expect(claims.sub).toBe(testUserId)
  })

  it('uses the same credential error for missing users and bad passwords', async () => {
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(null) })
    await expect(loginUser({ email: 'nobody@example.test', password: 'wrong-password' }))
      .rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' })
  })

  it('authenticates a valid password and returns a verifiable access token', async () => {
    const user = {
      _id: { toString: () => testUserId },
      name: 'Demo User',
      email: 'demo@example.test',
      role: 'member',
      tokenVersion: 0,
      passwordHash: await bcrypt.hash('correct horse battery staple', 4),
    }
    const select = jest.fn().mockResolvedValue(user)
    User.findOne.mockReturnValue({ select })

    const result = await loginUser({ email: 'DEMO@example.test', password: 'correct horse battery staple' })

    expect(result.user.email).toBe('demo@example.test')
    expect(verifyAccessToken(result.accessToken).sub).toBe(testUserId)
    expect(select).toHaveBeenCalledWith('+passwordHash +tokenVersion')
  })

  it('issues a valid post-logout token using the current token version', async () => {
    const user = {
      _id: { toString: () => testUserId },
      name: 'Demo User',
      email: 'demo@example.test',
      role: 'member',
      tokenVersion: 1,
      passwordHash: await bcrypt.hash('correct horse battery staple', 4),
    }
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(user) })

    const result = await loginUser({ email: user.email, password: 'correct horse battery staple' })

    expect(verifyAccessToken(result.accessToken).tokenVersion).toBe(1)
  })

  it('revokes all access tokens by advancing the session version', async () => {
    User.updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 })
    await revokeUserSessions(testUserId, 0)
    expect(User.updateOne).toHaveBeenCalledWith({ _id: testUserId, tokenVersion: 0 }, { $inc: { tokenVersion: 1 } })
  })

  it('fails closed outside development when the JWT signing secret is missing', async () => {
    const previousNodeEnv = process.env.NODE_ENV
    const previousSecret = process.env.JWT_SECRET
    process.env.NODE_ENV = 'production'
    delete process.env.JWT_SECRET
    try {
      await expect(registerUser({ name: 'Test', email: 'test@example.test', password: 'correct horse battery staple' }))
        .rejects.toMatchObject({ statusCode: 500, code: 'AUTH_NOT_CONFIGURED' })
      expect(User.create).not.toHaveBeenCalled()
    } finally {
      process.env.NODE_ENV = previousNodeEnv
      if (previousSecret === undefined) delete process.env.JWT_SECRET
      else process.env.JWT_SECRET = previousSecret
    }
  })

  it('creates a process-only signing key in local development when JWT_SECRET is not configured', async () => {
    const previousNodeEnv = process.env.NODE_ENV
    const previousSecret = process.env.JWT_SECRET
    process.env.NODE_ENV = 'development'
    delete process.env.JWT_SECRET
    User.create.mockImplementation(async (values) => ({
      ...values,
      _id: { toString: () => testUserId },
      tokenVersion: 0,
    }))
    try {
      const result = await registerUser({ name: 'Local User', email: 'local@example.test', password: 'correct horse battery staple' })
      expect(verifyAccessToken(result.accessToken).sub).toBe(testUserId)
    } finally {
      process.env.NODE_ENV = previousNodeEnv
      if (previousSecret === undefined) delete process.env.JWT_SECRET
      else process.env.JWT_SECRET = previousSecret
    }
  })
})

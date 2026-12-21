import request from 'supertest'
import app from '../src/app.js'
import { sanitizeSnapshot } from '../src/services/configService.js'
import Workflow from '../src/models/Workflow.js'
import User from '../src/models/User.js'
import { createEventSchema } from '../src/validators/workflowValidators.js'
import { isEnvConfigurationFilename } from '../src/middleware/uploadConfig.js'

describe('API validation and safe configuration handling', () => {
  it('requires a valid session before reaching protected project routes', async () => {
    const response = await request(app).get('/api/projects/not-an-object-id')

    expect(response.status).toBe(401)
    expect(response.body.error).toEqual({
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Sign in to access this resource.',
    })
  })

  it('accepts named environment files from the Example folder and rejects executable names', () => {
    expect(isEnvConfigurationFilename('Production.env')).toBe(true)
    expect(isEnvConfigurationFilename('C:\\EnvFlow\\Example\\Development.env')).toBe(true)
    expect(isEnvConfigurationFilename('.env.production')).toBe(true)
    expect(isEnvConfigurationFilename('production.env.exe')).toBe(false)
    expect(isEnvConfigurationFilename('demo.exe')).toBe(false)
  })

  it('requires authentication before accepting configuration uploads', async () => {
    const response = await request(app)
      .post('/api/environments/665000000000000000000020/config-snapshots')
      .attach('file', Buffer.from('not an env file'), 'demo.exe')

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED')
  })

  it('requires authentication before validating project list filters', async () => {
    const response = await request(app)
      .get('/api/projects')
      .query({ ownerId: '665000000000000000000001', page: '0' })

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED')
  })

  it('keeps sensitive values out of the parsed snapshot metadata', () => {
    const file = {
      buffer: Buffer.from('PAYMENT_API_KEY=sample-secret-value\nLOG_LEVEL=info\nNODE_ENV=staging'),
    }

    const parsed = sanitizeSnapshot(file)

    expect(parsed).toEqual([
      { keyName: 'PAYMENT_API_KEY', isPresent: true, isSensitive: true },
      { keyName: 'LOG_LEVEL', isPresent: true, isSensitive: false, safeValue: 'info' },
      { keyName: 'NODE_ENV', isPresent: true, isSensitive: false },
    ])
    expect(JSON.stringify(parsed)).not.toContain('sample-secret-value')
  })

  it('rejects duplicate workflow step IDs during model validation', async () => {
    const workflow = new Workflow({
      projectId: '665000000000000000000010',
      workflowKey: '665000000000000000000011',
      name: 'Checkout',
      version: 1,
      steps: [
        { stepId: 'same', stepName: 'First', component: 'checkout', sequence: 1, expectedDuration: 2 },
        { stepId: 'same', stepName: 'Second', component: 'inventory', sequence: 2, expectedDuration: 3 },
      ],
    })

    await expect(workflow.validate()).rejects.toThrow('Step IDs must be unique.')
  })

  it('never serializes password hashes in user JSON', () => {
    const user = new User({
      name: 'Test User',
      email: 'user@example.test',
      passwordHash: 'hash-placeholder',
    })

    expect(user.toJSON()).not.toHaveProperty('passwordHash')
  })

  it('normalizes the documented event payload aliases to canonical workflow events', () => {
    expect(createEventSchema.parse({
      stepKey: 'authorize-payment',
      eventType: 'completed',
      occurredAt: '2026-01-01T00:00:00.000Z',
      safeMessage: 'Payment authorized',
      eventId: 'demo-event-1',
    })).toEqual({
      stepId: 'authorize-payment',
      status: 'succeeded',
      timestamp: new Date('2026-01-01T00:00:00.000Z'),
      message: 'Payment authorized',
      eventId: 'demo-event-1',
    })
  })
})

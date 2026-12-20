import request from 'supertest'
import app from '../src/app.js'
import { sanitizeSnapshot } from '../src/services/configService.js'
import Workflow from '../src/models/Workflow.js'
import User from '../src/models/User.js'

describe('API validation and safe configuration handling', () => {
  it('returns a consistent error response for invalid MongoDB IDs', async () => {
    const response = await request(app).get('/api/projects/not-an-object-id')

    expect(response.status).toBe(400)
    expect(response.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed.',
    })
  })

  it('rejects invalid pagination input before querying the database', async () => {
    const response = await request(app)
      .get('/api/projects')
      .query({ ownerId: '665000000000000000000001', page: '0' })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('keeps sensitive values out of the parsed snapshot metadata', () => {
    const file = {
      buffer: Buffer.from('PAYMENT_API_KEY=sample-secret-value\nLOG_LEVEL=info\nNODE_ENV=staging'),
    }

    const parsed = sanitizeSnapshot(file)

    expect(parsed).toEqual([
      { keyName: 'PAYMENT_API_KEY', isPresent: true, isSensitive: true },
      { keyName: 'LOG_LEVEL', isPresent: true, isSensitive: false, safeValue: 'info' },
      { keyName: 'NODE_ENV', isPresent: true, isSensitive: false, safeValue: 'staging' },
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
})

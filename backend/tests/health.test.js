import request from 'supertest'
import app from '../src/app.js'

describe('GET /api/health', () => {
  it('returns service health and database connection state', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ok')
    expect(['connected', 'disconnected']).toContain(response.body.database)
    expect(response.body.timestamp).toBeDefined()
  })
})

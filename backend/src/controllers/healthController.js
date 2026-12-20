import mongoose from 'mongoose'

export function getHealth(request, response) {
  response.status(200).json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  })
}
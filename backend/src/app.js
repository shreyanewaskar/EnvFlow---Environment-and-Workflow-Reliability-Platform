import cors from 'cors'
import express from 'express'
import healthRouter from './routes/healthRoutes.js'
import apiRouter from './routes/apiRoutes.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFoundHandler } from './middleware/notFound.js'

const app = express()

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '1mb' }))
app.use('/api/health', healthRouter)
app.use('/api', apiRouter)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
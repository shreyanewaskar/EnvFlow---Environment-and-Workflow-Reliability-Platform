import cors from 'cors'
import express from 'express'
import healthRouter from './routes/healthRoutes.js'
import apiRouter from './routes/apiRoutes.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFoundHandler } from './middleware/notFound.js'

const app = express()

export function createCorsOptions(
	clientUrl = process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || '',
	allowLocalhost = process.env.NODE_ENV === 'development',
) {
	const allowedOrigins = clientUrl.split(',').map((url) => url.trim()).filter(Boolean)
	return {
		origin(origin, callback) {
			const localDevelopmentOrigin = allowLocalhost && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '')
			if (!origin || allowedOrigins.includes(origin) || localDevelopmentOrigin) return callback(null, true)
			return callback(new Error('Not allowed by CORS'))
		},
		credentials: true,
	}
}

app.use(cors(createCorsOptions()))
app.use(express.json({ limit: '1mb' }))
app.use('/api/health', healthRouter)
app.use('/api', apiRouter)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
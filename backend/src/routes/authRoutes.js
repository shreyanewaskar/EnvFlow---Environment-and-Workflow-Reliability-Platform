import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import * as authController from '../controllers/authController.js'
import { authenticate } from '../middleware/authenticate.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validate } from '../validators/commonSchemas.js'
import { loginSchema, registerSchema } from '../validators/authValidators.js'

const router = Router()
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: { code: 'AUTH_RATE_LIMITED', message: 'Too many authentication attempts. Try again later.' } },
})

router.post('/register', authLimiter, validate('body', registerSchema), asyncHandler(authController.register))
router.post('/login', authLimiter, validate('body', loginSchema), asyncHandler(authController.login))
router.get('/me', authenticate, asyncHandler(authController.me))
router.post('/logout', authenticate, asyncHandler(authController.logout))

export default router

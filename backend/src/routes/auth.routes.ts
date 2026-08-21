import { Router } from 'express'

import {
  login,
  logout,
  me,
  register,
  updatePassword,
} from '../controllers/auth.controller.js'
import { protect } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
} from '../validators/auth.validation.js'

export const authRouter = Router()

authRouter.post('/register', validate(registerSchema), register)
authRouter.post('/login', validate(loginSchema), login)
authRouter.post('/logout', protect, logout)
authRouter.get('/me', protect, me)
authRouter.patch(
  '/change-password',
  protect,
  validate(changePasswordSchema),
  updatePassword,
)

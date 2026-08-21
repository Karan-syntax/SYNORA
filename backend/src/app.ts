import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'

import { env } from './config/env.js'
import { errorHandler, notFound } from './middleware/error.middleware.js'
import { authRouter } from './routes/auth.routes.js'
import { chatRouter } from './routes/chat.routes.js'

export const app = express()

const allowedOrigins = new Set([
  env.CLIENT_ORIGIN,
  ...env.ALLOWED_ORIGINS
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
])

app.use(helmet())
app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.has(origin) ||
        /^https:\/\/.*\.vercel\.app$/i.test(origin)
      ) {
        callback(null, true)
        return
      }

      callback(new Error('CORS blocked origin: ' + origin))
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '10kb' }))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

app.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Backend is healthy',
    data: {
      uptime: process.uptime(),
    },
  })
})

app.use('/api/auth', authRouter)
app.use('/api/chat', chatRouter)

app.use(notFound)
app.use(errorHandler)

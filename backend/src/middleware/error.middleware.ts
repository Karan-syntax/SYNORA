import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'

import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

function isMongoDuplicateKeyError(error: unknown): error is { code: number } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  )
}

export function notFound(req: Request, _res: Response, next: NextFunction): void {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`))
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: error.issues.map((issue) => issue.message).join(', '),
    })
    return
  }

  if (isMongoDuplicateKeyError(error)) {
    res.status(409).json({
      success: false,
      message: 'A user with this email already exists',
    })
    return
  }

  const isKnownError = error instanceof ApiError
  const statusCode = isKnownError ? error.statusCode : 500
  const message =
    isKnownError || (error instanceof Error && env.NODE_ENV !== 'production')
      ? error.message
      : 'Internal server error'

  res.status(statusCode).json({
    success: false,
    message,
  })
}

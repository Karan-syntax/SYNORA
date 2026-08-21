import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

interface AccessTokenPayload {
  userId: string
}

function isAccessTokenPayload(payload: unknown): payload is AccessTokenPayload {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'userId' in payload &&
    typeof payload.userId === 'string'
  )
}

export function protect(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies.accessToken

  if (typeof token !== 'string') {
    next(new ApiError(401, 'Authentication required'))
    return
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET)

    if (!isAccessTokenPayload(decoded)) {
      next(new ApiError(401, 'Invalid token'))
      return
    }

    res.locals.userId = decoded.userId
    next()
  } catch {
    next(new ApiError(401, 'Invalid or expired token'))
  }
}

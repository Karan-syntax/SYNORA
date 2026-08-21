import type { NextFunction, Request, Response } from 'express'
import type { ZodSchema } from 'zod'

import { ApiError } from '../utils/ApiError.js'

export function validate(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    })

    if (!result.success) {
      const message = result.error.issues
        .map((issue) => issue.message)
        .join(', ')
      next(new ApiError(400, message))
      return
    }

    if (
      typeof result.data === 'object' &&
      result.data !== null &&
      'body' in result.data
    ) {
      req.body = result.data.body
    }

    next()
  }
}

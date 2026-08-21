import type { RequestHandler } from 'express'

import { env } from '../config/env.js'
import {
  changePassword,
  getCurrentUser,
  loginUser,
  registerUser,
} from '../services/auth.service.js'
import { ApiResponse } from '../utils/ApiResponse.js'
import type {
  ChangePasswordBody,
  LoginBody,
  RegisterBody,
} from '../validators/auth.validation.js'

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: COOKIE_MAX_AGE,
  path: '/',
} as const

export const register: RequestHandler = async (req, res, next) => {
  try {
    const result = await registerUser(req.body as RegisterBody)

    res.cookie('accessToken', result.token, cookieOptions)
    res
      .status(201)
      .json(new ApiResponse('Registration successful', { user: result.user }))
  } catch (error) {
    next(error)
  }
}

export const login: RequestHandler = async (req, res, next) => {
  try {
    const result = await loginUser(req.body as LoginBody)

    res.cookie('accessToken', result.token, cookieOptions)
    res.json(new ApiResponse('Login successful', { user: result.user }))
  } catch (error) {
    next(error)
  }
}

export const logout: RequestHandler = (_req, res) => {
  res.clearCookie('accessToken', {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
  })

  res.json(new ApiResponse('Logout successful', {}))
}

export const me: RequestHandler = async (_req, res, next) => {
  try {
    const user = await getCurrentUser(res.locals.userId as string)

    res.json(new ApiResponse('Current user fetched successfully', { user }))
  } catch (error) {
    next(error)
  }
}

export const updatePassword: RequestHandler = async (req, res, next) => {
  try {
    await changePassword(
      res.locals.userId as string,
      req.body as ChangePasswordBody,
    )

    res.json(new ApiResponse('Password changed successfully', {}))
  } catch (error) {
    next(error)
  }
}

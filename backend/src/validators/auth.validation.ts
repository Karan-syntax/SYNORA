import { z } from 'zod'

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.email('Please provide a valid email address').toLowerCase(),
    password: passwordSchema,
  }),
})

export const loginSchema = z.object({
  body: z.object({
    email: z.email('Please provide a valid email address').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
})

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
  }),
})

export type RegisterBody = z.infer<typeof registerSchema>['body']
export type LoginBody = z.infer<typeof loginSchema>['body']
export type ChangePasswordBody = z.infer<typeof changePasswordSchema>['body']

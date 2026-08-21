import bcrypt from 'bcryptjs'

import { User, type UserDocument } from '../models/user.model.js'
import { ApiError } from '../utils/ApiError.js'
import { generateToken } from '../utils/generateToken.js'
import type {
  ChangePasswordBody,
  LoginBody,
  RegisterBody,
} from '../validators/auth.validation.js'

export interface PublicUser {
  id: string
  name: string
  email: string
  role: string
  avatar?: string
  createdAt: Date
  updatedAt: Date
}

interface AuthResult {
  user: PublicUser
  token: string
}

const PASSWORD_SALT_ROUNDS = 12

function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export async function registerUser(input: RegisterBody): Promise<AuthResult> {
  const existingUser = await User.findOne({ email: input.email })

  if (existingUser) {
    throw new ApiError(409, 'A user with this email already exists')
  }

  const hashedPassword = await bcrypt.hash(input.password, PASSWORD_SALT_ROUNDS)

  const user = await User.create({
    name: input.name,
    email: input.email,
    password: hashedPassword,
  })

  return {
    user: toPublicUser(user),
    token: generateToken(user.id),
  }
}

export async function loginUser(input: LoginBody): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select('+password')

  if (!user) {
    throw new ApiError(401, 'Invalid credentials')
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.password)

  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials')
  }

  return {
    user: toPublicUser(user),
    token: generateToken(user.id),
  }
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await User.findById(userId)

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  return toPublicUser(user)
}

export async function changePassword(
  userId: string,
  input: ChangePasswordBody,
): Promise<void> {
  const user = await User.findById(userId).select('+password')

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  const isPasswordValid = await bcrypt.compare(
    input.currentPassword,
    user.password,
  )

  if (!isPasswordValid) {
    throw new ApiError(401, 'Current password is incorrect')
  }

  user.password = await bcrypt.hash(input.newPassword, PASSWORD_SALT_ROUNDS)
  await user.save()
}

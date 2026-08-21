import { model, Schema, type HydratedDocument } from 'mongoose'

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export interface IUser {
  name: string
  email: string
  password: string
  role: UserRole
  avatar?: string
  createdAt: Date
  updatedAt: Date
}

export type UserDocument = HydratedDocument<IUser>

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.USER,
    },
    avatar: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

userSchema.set('toJSON', {
  transform: (_document, returnedObject) => {
    const publicObject = returnedObject as Partial<IUser>
    delete publicObject.password
    return publicObject
  },
})

export const User = model<IUser>('User', userSchema)

import { z } from 'zod'

export const chatProviderSchema = z.enum(['local', 'groq', 'sarvam'])

export const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().trim().min(1, 'Message content is required'),
})

export const chatOptionsSchema = z.object({
  temperature: z.number().min(0).max(2).default(0.7),
  topP: z.number().min(0).max(1).default(1),
  maxTokens: z.number().int().min(64).max(4000).default(700),
  systemPrompt: z.string().trim().max(2000).optional(),
  stream: z.boolean().default(false),
})

export const chatSchema = z.object({
  body: z.object({
    provider: chatProviderSchema,
    model: z.string().optional(),
    messages: z
      .array(chatMessageSchema)
      .min(1, 'At least one message is required')
      .max(30, 'Please keep the conversation under 30 messages'),
    options: chatOptionsSchema.partial().optional(),
  }),
})

export const translateSchema = z.object({
  body: z.object({
    text: z.string().trim().min(1, 'Text to translate is required'),
    targetLanguage: z.string().trim().min(2, 'Target language is required'),
  }),
})

export const ttsSchema = z.object({
  body: z.object({
    text: z.string().trim().min(1, 'Text to convert is required'),
    targetLanguage: z.string().trim().min(2, 'Target language is required'),
    speaker: z.string().trim().min(1, 'Speaker is required'),
  }),
})

export const sttSchema = z.object({
  body: z.object({
    audio: z.string().min(1, 'Audio data (base64) is required'),
    mimeType: z.string().default('audio/wav'),
  }),
})

export type ChatProvider = z.infer<typeof chatProviderSchema>
export type ChatMessage = z.infer<typeof chatMessageSchema>
export type ChatBody = z.infer<typeof chatSchema>['body']
export type TranslateBody = z.infer<typeof translateSchema>['body']
export type TtsBody = z.infer<typeof ttsSchema>['body']
export type SttBody = z.infer<typeof sttSchema>['body']

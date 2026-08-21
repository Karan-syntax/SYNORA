import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'
import { getAllProviders, getProvider } from './ai/ProviderFactory.js'
import type { AiChatOptions, AiProviderInfo } from './ai/types.js'
import type { ChatBody, ChatProvider } from '../validators/chat.validation.js'

export interface ChatResult {
  provider: ChatProvider
  model: string
  reply: string
}

const defaultChatOptions: AiChatOptions = {
  temperature: 0.7,
  topP: 1,
  maxTokens: 700,
  stream: false,
}

export function getChatProviders(): Record<ChatProvider, AiProviderInfo> {
  const providers = getAllProviders()

  return {
    local: providers.local.getInfo(),
    groq: providers.groq.getInfo(),
    sarvam: providers.sarvam.getInfo(),
  }
}

export async function getProviderHealth(): Promise<Record<ChatProvider, AiProviderInfo>> {
  const providers = getAllProviders()
  const statuses = await Promise.all(
    Object.entries(providers).map(async ([key, provider]) => {
      const info = provider.getInfo()
      const isOnline = await provider.health()
      const status = info.status === 'missing_key' ? 'missing_key' : isOnline ? 'ready' : 'offline'

      return [key, { ...info, status }] as const
    }),
  )

  return Object.fromEntries(statuses) as Record<ChatProvider, AiProviderInfo>
}

export async function createChatCompletion(input: ChatBody): Promise<ChatResult> {
  const provider = getProvider(input.provider)

  return provider.chat({
    provider: input.provider,
    model: input.model,
    messages: input.messages,
    options: normalizeChatOptions(input),
  })
}

function normalizeChatOptions(input: ChatBody): AiChatOptions {
  const options = input.options ?? {}

  return {
    ...defaultChatOptions,
    ...options,
    systemPrompt: options.systemPrompt?.trim() || undefined,
  }
}

export async function translateText(text: string, targetLanguage: string): Promise<string> {
  if (!env.SARVAM_API_KEY) {
    throw new ApiError(500, 'Sarvam API key is not configured')
  }

  const response = await fetch('https://api.sarvam.ai/translate', {
    method: 'POST',
    headers: {
      'api-subscription-key': env.SARVAM_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: text,
      source_language_code: 'auto',
      target_language_code: targetLanguage,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new ApiError(
      502,
      `Sarvam translate responded with ${response.status}: ${errorText.slice(0, 200)}`,
    )
  }

  const data = (await response.json()) as { translated_text?: string }
  const translated = data.translated_text?.trim()

  if (!translated) {
    throw new ApiError(502, 'Sarvam translate returned an empty response')
  }

  return translated
}

export async function generateSpeech(
  text: string,
  targetLanguage: string,
  speaker: string,
): Promise<string> {
  if (!env.SARVAM_API_KEY) {
    throw new ApiError(500, 'Sarvam API key is not configured')
  }

  const supportedSpeakers = new Set([
    'aditya',
    'ritu',
    'ashutosh',
    'priya',
    'neha',
    'rahul',
    'pooja',
    'rohan',
    'simran',
    'kavya',
    'amit',
    'dev',
  ])
  const safeSpeaker = supportedSpeakers.has(speaker) ? speaker : 'aditya'

  const speechText = targetLanguage === 'en-IN'
    ? text
    : await translateText(text, targetLanguage)

  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: {
      'api-subscription-key': env.SARVAM_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: speechText,
      target_language_code: targetLanguage,
      speaker: safeSpeaker,
      model: 'bulbul:v3',
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new ApiError(
      502,
      `Sarvam TTS responded with ${response.status}: ${errorText.slice(0, 200)}`,
    )
  }

  const data = (await response.json()) as { audios?: string[] }
  const audio = data.audios?.[0]

  if (!audio) {
    throw new ApiError(502, 'Sarvam TTS returned an empty response')
  }

  return audio
}

export async function transcribeSpeech(audioBase64: string, mimeType: string): Promise<string> {
  if (!env.SARVAM_API_KEY) {
    throw new ApiError(500, 'Sarvam API key is not configured')
  }

  const buffer = Buffer.from(audioBase64, 'base64')
  const blob = new Blob([buffer], { type: mimeType })
  const formData = new FormData()
  formData.append('file', blob, 'recording.wav')
  formData.append('model', 'saaras:v3')
  formData.append('mode', 'transcribe')

  const response = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST',
    headers: {
      'api-subscription-key': env.SARVAM_API_KEY,
    },
    body: formData,
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new ApiError(
      502,
      `Sarvam STT responded with ${response.status}: ${errorText.slice(0, 200)}`,
    )
  }

  const data = (await response.json()) as { transcript?: string }
  const transcript = data.transcript?.trim()

  if (!transcript) {
    throw new ApiError(502, 'Sarvam STT returned an empty transcript')
  }

  return transcript
}




import type { RequestHandler } from 'express'

import {
  createChatCompletion,
  getProviderHealth,
  getChatProviders,
  translateText,
  generateSpeech,
  transcribeSpeech,
} from '../services/chat.service.js'
import { ApiResponse } from '../utils/ApiResponse.js'
import type {
  ChatBody,
  TranslateBody,
  TtsBody,
  SttBody,
} from '../validators/chat.validation.js'

export const listChatProviders: RequestHandler = (_req, res) => {
  res.json(new ApiResponse('Chat providers fetched successfully', {
    providers: getChatProviders(),
  }))
}

export const chatProviderHealth: RequestHandler = async (_req, res, next) => {
  try {
    const providers = await getProviderHealth()

    res.json(new ApiResponse('Chat provider health fetched successfully', { providers }))
  } catch (error) {
    next(error)
  }
}

export const chat: RequestHandler = async (req, res, next) => {
  try {
    const result = await createChatCompletion(req.body as ChatBody)

    res.json(new ApiResponse('Chat response generated successfully', result))
  } catch (error) {
    next(error)
  }
}

export const translate: RequestHandler = async (req, res, next) => {
  try {
    const { text, targetLanguage } = req.body as TranslateBody
    const translatedText = await translateText(text, targetLanguage)

    res.json(new ApiResponse('Text translated successfully', { translatedText }))
  } catch (error) {
    next(error)
  }
}

export const tts: RequestHandler = async (req, res, next) => {
  try {
    const { text, targetLanguage, speaker } = req.body as TtsBody
    const audio = await generateSpeech(text, targetLanguage, speaker)

    res.json(new ApiResponse('Speech synthesized successfully', { audio }))
  } catch (error) {
    next(error)
  }
}

export const stt: RequestHandler = async (req, res, next) => {
  try {
    const { audio, mimeType } = req.body as SttBody
    const transcript = await transcribeSpeech(audio, mimeType)

    res.json(new ApiResponse('Audio transcribed successfully', { transcript }))
  } catch (error) {
    next(error)
  }
}

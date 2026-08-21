import { Router } from 'express'

import {
  chat,
  chatProviderHealth,
  listChatProviders,
  translate,
  tts,
  stt,
} from '../controllers/chat.controller.js'
import { validate } from '../middleware/validate.middleware.js'
import {
  chatSchema,
  translateSchema,
  ttsSchema,
  sttSchema,
} from '../validators/chat.validation.js'

export const chatRouter = Router()

chatRouter.get('/providers', listChatProviders)
chatRouter.get('/health', chatProviderHealth)
chatRouter.post('/', validate(chatSchema), chat)
chatRouter.post('/translate', validate(translateSchema), translate)
chatRouter.post('/tts', validate(ttsSchema), tts)
chatRouter.post('/stt', validate(sttSchema), stt)

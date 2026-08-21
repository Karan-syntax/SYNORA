import { ApiError } from '../../utils/ApiError.js'
import type { ChatProvider } from '../../validators/chat.validation.js'
import { GroqProvider } from './GroqProvider.js'
import { LocalProvider } from './LocalProvider.js'
import { SarvamProvider } from './SarvamProvider.js'
import type { AiProvider } from './types.js'

const providers: Record<ChatProvider, AiProvider> = {
  local: new LocalProvider(),
  groq: new GroqProvider(),
  sarvam: new SarvamProvider(),
}

export function getProvider(provider: ChatProvider): AiProvider {
  const selectedProvider = providers[provider]

  if (!selectedProvider) {
    throw new ApiError(400, 'Unsupported AI provider')
  }

  return selectedProvider
}

export function getAllProviders(): Record<ChatProvider, AiProvider> {
  return providers
}
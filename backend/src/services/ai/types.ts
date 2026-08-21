import type { ChatMessage, ChatProvider } from '../../validators/chat.validation.js'

export interface AiChatOptions {
  temperature: number
  topP: number
  maxTokens: number
  systemPrompt?: string
  stream: boolean
}

export interface AiChatRequest {
  provider: ChatProvider
  model?: string
  messages: ChatMessage[]
  options: AiChatOptions
}

export interface AiChatResult {
  provider: ChatProvider
  model: string
  reply: string
}

export interface AiProviderInfo {
  label: string
  model: string
  status: 'ready' | 'missing_key' | 'offline'
}

export interface AiProvider {
  readonly provider: ChatProvider
  getInfo(): AiProviderInfo
  health(): Promise<boolean>
  chat(request: AiChatRequest): Promise<AiChatResult>
}
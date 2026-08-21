import { env } from '../../config/env.js'
import { ApiError } from '../../utils/ApiError.js'
import { buildProviderMessages, fetchWithTimeout, retryOnce } from './provider.utils.js'
import type { AiChatRequest, AiChatResult, AiProvider, AiProviderInfo } from './types.js'

interface OllamaChatResponse {
  message?: {
    content?: string
  }
}

export class LocalProvider implements AiProvider {
  public readonly provider = 'local' as const

  getInfo(): AiProviderInfo {
    return {
      label: 'Local Gemma',
      model: env.OLLAMA_MODEL,
      status: 'ready',
    }
  }

  async health(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(env.OLLAMA_CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: env.OLLAMA_MODEL,
          stream: false,
          messages: [{ role: 'user', content: 'ping' }],
          options: { num_predict: 1 },
        }),
      }, 8000)

      return response.ok
    } catch {
      return false
    }
  }

  async chat(request: AiChatRequest): Promise<AiChatResult> {
    const model = request.model || env.OLLAMA_MODEL
    const response = await retryOnce(() => fetchWithTimeout(env.OLLAMA_CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        messages: buildProviderMessages(request.messages, request.options.systemPrompt),
        options: {
          temperature: request.options.temperature,
          top_p: request.options.topP,
          num_predict: request.options.maxTokens,
        },
      }),
    }))

    if (!response.ok) {
      throw new ApiError(502, `Local model responded with ${response.status}`)
    }

    const data = (await response.json()) as OllamaChatResponse
    const reply = data.message?.content?.trim()

    if (!reply) {
      throw new ApiError(502, 'Local model returned an empty response')
    }

    return { provider: this.provider, model, reply }
  }
}
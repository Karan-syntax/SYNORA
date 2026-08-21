import { env } from '../../config/env.js'
import { ApiError } from '../../utils/ApiError.js'
import { buildProviderMessages, fetchWithTimeout, retryOnce } from './provider.utils.js'
import type { AiChatRequest, AiChatResult, AiProvider, AiProviderInfo } from './types.js'

interface OpenAIChatResponse {
  choices?: Array<{
    message?: {
      content?: string
    }
  }>
}

export class GroqProvider implements AiProvider {
  public readonly provider = 'groq' as const

  getInfo(): AiProviderInfo {
    return {
      label: 'Groq',
      model: env.GROQ_MODEL,
      status: env.GROQ_API_KEY ? 'ready' : 'missing_key',
    }
  }

  async health(): Promise<boolean> {
    return Boolean(env.GROQ_API_KEY)
  }

  async chat(request: AiChatRequest): Promise<AiChatResult> {
    if (!env.GROQ_API_KEY) {
      throw new ApiError(500, 'Groq API key is not configured')
    }

    const requestedModel = request.model?.trim() || env.GROQ_MODEL || 'openai/gpt-oss-20b'
    const fallbackModel = env.GROQ_MODEL || 'openai/gpt-oss-20b'
    const response = await this.sendChatRequest(requestedModel, fallbackModel, request)

    return this.parseResponse(response, requestedModel)
  }

  private async sendChatRequest(model: string, fallbackModel: string, request: AiChatRequest): Promise<Response> {
    const response = await retryOnce(() => fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: buildProviderMessages(request.messages, request.options.systemPrompt),
        temperature: request.options.temperature,
        top_p: request.options.topP,
        max_tokens: request.options.maxTokens,
        stream: false,
      }),
    }))

    if (!response.ok) {
      const errorText = await response.text()
      const isModelLookupError = response.status === 404 || /model.*not.*found|invalid.*model|unknown.*model/i.test(errorText)

      if (isModelLookupError && model !== fallbackModel) {
        return this.sendChatRequest(fallbackModel, fallbackModel, request)
      }

      throw new ApiError(502, `Groq responded with ${response.status}: ${errorText.slice(0, 200)}`)
    }

    return response
  }

  private async parseResponse(response: Response, model: string): Promise<AiChatResult> {
    if (!response.ok) {
      const errorText = await response.text()
      throw new ApiError(502, `Groq responded with ${response.status}: ${errorText.slice(0, 200)}`)
    }

    const data = (await response.json()) as OpenAIChatResponse
    const reply = data.choices?.[0]?.message?.content?.trim()

    if (!reply) {
      throw new ApiError(502, 'Groq returned an empty response')
    }

    return { provider: this.provider, model, reply }
  }
}
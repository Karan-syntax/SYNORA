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

export class SarvamProvider implements AiProvider {
  public readonly provider = 'sarvam' as const

  getInfo(): AiProviderInfo {
    return {
      label: 'Sarvam',
      model: env.SARVAM_MODEL,
      status: env.SARVAM_API_KEY ? 'ready' : 'missing_key',
    }
  }

  async health(): Promise<boolean> {
    return Boolean(env.SARVAM_API_KEY)
  }

  async chat(request: AiChatRequest): Promise<AiChatResult> {
    if (!env.SARVAM_API_KEY) {
      throw new ApiError(500, 'Sarvam API key is not configured')
    }

    const apiKey = env.SARVAM_API_KEY
    const model = request.model || env.SARVAM_MODEL
    const response = await retryOnce(() => fetchWithTimeout('https://api.sarvam.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'api-subscription-key': apiKey,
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

    return this.parseResponse(response, model)
  }

  private async parseResponse(response: Response, model: string): Promise<AiChatResult> {
    if (!response.ok) {
      const errorText = await response.text()
      throw new ApiError(502, `Sarvam responded with ${response.status}: ${errorText.slice(0, 200)}`)
    }

    const data = (await response.json()) as OpenAIChatResponse
    const reply = data.choices?.[0]?.message?.content?.trim()

    if (!reply) {
      throw new ApiError(502, 'Sarvam returned an empty response')
    }

    return { provider: this.provider, model, reply }
  }
}

import { ApiError } from '../../utils/ApiError.js'

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 30000,
): Promise<Response> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(504, 'AI provider request timed out')
    }

    throw error
  } finally {
    clearTimeout(timeout)
  }
}

export async function retryOnce<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (firstError) {
    try {
      return await operation()
    } catch {
      throw firstError
    }
  }
}

export function buildProviderMessages(
  messages: Array<{ role: string; content: string }>,
  systemPrompt?: string,
): Array<{ role: string; content: string }> {
  if (!systemPrompt?.trim()) {
    return messages
  }

  return [
    {
      role: 'system',
      content: systemPrompt.trim(),
    },
    ...messages.filter((message) => message.role !== 'system'),
  ]
}
import { mistral } from '@ai-sdk/mistral'

// One place for provider setup. The API key is read by the SDK from MISTRAL_API_KEY.
export { mistral }
// MISTRAL_PLAN=free (default) fits Mistral's free "Experiment" tier: small model, ~20k tokens/minute, and no web-search connector (needs a paid plan).
export const isFreePlan = () => (process.env.MISTRAL_PLAN || 'free').toLowerCase() !== 'paid'
export const webSearchEnabled = () => !isFreePlan() || process.env.MISTRAL_WEB_SEARCH === 'on'
export const mistralConfigured = () => Boolean(process.env.MISTRAL_API_KEY)

// Public chatbot: fast and cheap. Advisor and proposals: strongest model. Override in .env.local if needed.
export const chatModelId = process.env.MISTRAL_CHAT_MODEL || 'mistral-small-latest'
export const advisorModelId = process.env.MISTRAL_ADVISOR_MODEL || (isFreePlan() ? 'mistral-small-latest' : 'mistral-large-latest')
export const embeddingModelId = 'mistral-embed'

/**
 * Turns an SDK/HTTP failure into a safe, plain-English message for the admin (never the raw error).
 * Messages start with "The AI" so API routes know they are safe to show.
 */
export function explainAiError(error: unknown): string | null {
  const e = error as { statusCode?: number; name?: string; message?: string; cause?: { statusCode?: number } } | null
  const status = e?.statusCode ?? e?.cause?.statusCode
  const text = String(e?.message ?? '').toLowerCase()
  if (e?.name === 'TimeoutError' || e?.name === 'AbortError' || text.includes('timed out') || text.includes('aborted')) return 'The AI took too long to respond. Please try again.'
  if (status === 401 || status === 403) return 'The AI service rejected the Mistral API key. Check MISTRAL_API_KEY in the server settings.'
  if (status === 402) return 'The AI service says this Mistral key has no active API plan or budget. In console.mistral.ai open Billing, activate the free Experiment plan (it needs phone verification) or add a payment method, then use a key from that workspace. Web search is a paid feature and stays off while MISTRAL_PLAN=free.'
  if (status === 429) return 'The AI service hit its Mistral usage limit. Please wait a minute and try again.'
  if (status === 400 || status === 413 || status === 422) {
    if (/token|context|too (long|large)|maximum/.test(text)) return 'The AI request was larger than the model allows. Please try again; the next attempt uses less data.'
    return null
  }
  if (typeof status === 'number' && status >= 500) return 'The AI service (Mistral) is temporarily unavailable. Please try again shortly.'
  return null
}

/** Errors where trying again with the same key will not help. */
export function isFatalAiError(error: unknown) {
  const status = (error as { statusCode?: number } | null)?.statusCode
  return status === 401 || status === 402 || status === 403
}

export const isRateLimited = (error: unknown) => (error as { statusCode?: number } | null)?.statusCode === 429

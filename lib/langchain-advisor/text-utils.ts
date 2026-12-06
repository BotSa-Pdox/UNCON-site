/**
 * Small text helpers used all over the advisor.
 * No dependencies, so they are easy to test on their own.
 */

/** Collapses whitespace and cuts a value to at most `max` characters. Non-strings become ''. */
export function clip(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** Turns an unknown value into a clean list of clipped strings. */
export function list(value: unknown, maxItems: number, maxChars: number): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => clip(item, maxChars))
    .filter(Boolean)
    .slice(0, maxItems)
}

/** Returns `value` only if it is one of the allowed strings, otherwise the fallback. */
export function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

/** Forces a score into the whole numbers 1-10 (5 when the model gave nonsense). */
export function score(value: unknown): number {
  return Math.min(10, Math.max(1, Math.round(Number(value)) || 5))
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&nbsp;': ' ',
}

/** Decodes the few HTML entities that show up in search snippets. */
export function decodeEntities(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|#39|#x27|nbsp);/g, (match) => ENTITIES[match] ?? match)
}

/**
 * Removes HTML tags and decodes entities. Only used for search snippets and page text, never rendered as HTML.
 * Inline tags (<b>, <a>, ...) are removed without a space so "<b>Karnali</b>." stays "Karnali.";
 * every other tag becomes a space so words in neighbouring blocks do not stick together.
 */
export function stripTags(html: string): string {
  return decodeEntities(html.replace(/<\/?(?:b|strong|em|i|u|mark|span|a)\b[^>]*>/gi, '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

/** Hostname without "www.", or '' when the URL cannot be parsed. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** Extracts the first JSON object from a model reply (models sometimes add text or code fences). */
export function parseJsonObject(text: string): unknown {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('No JSON object in model output')
  return JSON.parse(text.slice(start, end + 1))
}

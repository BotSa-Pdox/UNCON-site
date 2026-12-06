const num = (name: string, fallback: number) => { const n = Number(process.env[name]); return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback }
/** Tokens-per-minute limit of the Mistral plan (input + output). Free tier is 20,000; 0 = unlimited. */
export const tpmLimit = () => num('MISTRAL_TPM_LIMIT', (process.env.MISTRAL_PLAN || 'free').toLowerCase() === 'paid' ? 0 : 20_000)
export const contextWindow = () => num('MISTRAL_CONTEXT_TOKENS', 128_000)

/** Conservative estimate: ~3.5 chars/token for ASCII, ~1.2 tokens per non-ASCII char (Devanagari etc.). */
export function estimateTokens(text: string) {
  let ascii = 0; let other = 0
  for (let i = 0; i < text.length; i++) text.charCodeAt(i) < 128 ? ascii++ : other++
  return Math.ceil(ascii / 3.5 + other * 1.2) + 4
}

/** Max prompt tokens that still leave room for the reply plus an 8% safety margin. */
export function inputBudget(maxOutputTokens: number, cap = num('MISTRAL_ADVISOR_INPUT_TOKENS', 48_000)) {
  const tpm = tpmLimit()
  const perMinute = tpm ? Math.floor(tpm * 0.8) - maxOutputTokens - 1500 : Infinity // one request must fit inside a minute's allowance, with room for the system prompt
  return Math.max(1500, Math.min(cap, perMinute, contextWindow() - maxOutputTokens - Math.ceil(contextWindow() * 0.08)))
}

export function fitText(text: string, maxTokens: number) {
  if (estimateTokens(text) <= maxTokens) return text
  let lo = 0; let hi = text.length
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); estimateTokens(text.slice(0, mid)) <= maxTokens - 6 ? lo = mid : hi = mid - 1 }
  return `${text.slice(0, lo).trimEnd()} …[truncated]`
}

/** Renders items at progressively lower detail (level 0 = full), then drops the least important (last) items. */
export function fitItems<T>(items: T[], render: (item: T, level: number) => string, maxTokens: number, levels = 3) {
  for (let level = 0; level < levels; level++) {
    const text = items.map((i) => render(i, level)).join('\n')
    if (estimateTokens(text) <= maxTokens) return text
  }
  const rows = items.map((i) => render(i, levels - 1))
  let n = rows.length
  while (n > 0 && estimateTokens(rows.slice(0, n).join('\n')) > maxTokens - 20) n--
  return `${rows.slice(0, n).join('\n')}${n < rows.length ? `\n(${rows.length - n} more items omitted to fit the token budget)` : ''}`
}

/** Keeps the newest messages that fit; history must start with a user turn. */
export function trimHistory<T extends { role: string; content: string }>(messages: T[], maxTokens: number) {
  const out: T[] = []; let used = 0
  for (let i = messages.length - 1; i >= 0; i--) { const t = estimateTokens(messages[i].content); if (used + t > maxTokens) break; used += t; out.unshift(messages[i]) }
  while (out.length && out[0].role !== 'user') out.shift()
  return out
}

export function createUsageMeter() {
  let tokensIn = 0; let tokensOut = 0; let aiCalls = 0
  return { add(u?: { inputTokens?: number; outputTokens?: number }) { tokensIn += u?.inputTokens ?? 0; tokensOut += u?.outputTokens ?? 0; aiCalls++ }, snapshot: () => ({ tokensIn, tokensOut, aiCalls }) }
}

/** Parses model JSON; if the reply was cut off mid-way, cuts back to the last complete element and closes brackets. */
export function parseJsonLenient(text: string): any {
  const start = text.indexOf('{')
  if (start < 0) throw new Error('No JSON in model output')
  const s = text.slice(start)
  const end = s.lastIndexOf('}')
  try { return JSON.parse(s.slice(0, end + 1)) } catch { /* try repair */ }
  const stack: string[] = []; const cuts: Array<{ at: number; closers: string }> = []
  let inStr = false; let esc = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue }
    if (c === '"') inStr = true
    else if (c === '{') stack.push('}')
    else if (c === '[') stack.push(']')
    else if (c === '}' || c === ']') stack.pop()
    else if (c === ',') cuts.push({ at: i, closers: [...stack].reverse().join('') })
  }
  for (const cut of cuts.reverse().slice(0, 40)) { try { return JSON.parse(s.slice(0, cut.at) + cut.closers) } catch { /* keep cutting back */ } }
  throw new Error('Model output was not valid JSON')
}

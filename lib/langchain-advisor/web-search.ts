/**
 * Web searching done entirely in code. The language model is NOT involved,
 * so no tokens are spent until the (already trimmed) results reach the prompt.
 *
 * Providers (picked automatically, or force one with SEARCH_PROVIDER):
 *   1. Tavily            needs TAVILY_API_KEY        (free tier, returns page text with each result - recommended)
 *   2. Brave Search      needs BRAVE_SEARCH_API_KEY  (free tier, returns a short description)
 *   3. DuckDuckGo (HTML) needs no key                (best effort: may be blocked from cloud servers)
 *
 * If the chosen provider fails or returns nothing, the next one is tried.
 * Every function here returns `[]` instead of throwing, so one bad search can
 * never break a whole report. Failures are logged with console.error.
 */
import { lookup } from 'node:dns/promises'
import { isPrivateAddress } from '@/lib/net-guard'
import { advisorConfig } from './config'
import type { SearchHit } from './types'
import { clip, decodeEntities, hostOf, stripTags } from './text-utils'

type ProviderName = 'tavily' | 'brave' | 'duckduckgo'

const USER_AGENT = 'Mozilla/5.0 (compatible; UNCON-Advisor/1.0; +https://uncon.org)'

// ----------------------------------------------------------- provider choice

/** The providers to try, in order. The configured one first, then the others that are usable. */
export function providerOrder(): ProviderName[] {
  const usable: ProviderName[] = []
  if (process.env.TAVILY_API_KEY) usable.push('tavily')
  if (process.env.BRAVE_SEARCH_API_KEY) usable.push('brave')
  usable.push('duckduckgo') // always available as the last resort

  const forced = process.env.SEARCH_PROVIDER?.toLowerCase() as ProviderName | undefined
  if (forced && usable.includes(forced)) return [forced, ...usable.filter((name) => name !== forced)]
  return usable
}

// ---------------------------------------------------------------- providers

async function searchTavily(query: string, max: number): Promise<SearchHit[]> {
  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
    body: JSON.stringify({ query, max_results: max, search_depth: 'basic', include_answer: false, include_raw_content: false }),
    signal: AbortSignal.timeout(advisorConfig.searchTimeoutMs),
  })
  if (!response.ok) throw new Error(`Tavily HTTP ${response.status}`)
  const data = (await response.json()) as { results?: { title?: string; url?: string; content?: string }[] }
  return (data.results ?? []).map((r) => toHit(r.title, r.url, r.content))
}

async function searchBrave(query: string, max: number): Promise<SearchHit[]> {
  const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=${max}`
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'X-Subscription-Token': process.env.BRAVE_SEARCH_API_KEY ?? '' },
    signal: AbortSignal.timeout(advisorConfig.searchTimeoutMs),
  })
  if (!response.ok) throw new Error(`Brave HTTP ${response.status}`)
  const data = (await response.json()) as { web?: { results?: { title?: string; url?: string; description?: string }[] } }
  return (data.web?.results ?? []).map((r) => toHit(r.title, r.url, r.description))
}

/**
 * Parses the lightweight HTML page of DuckDuckGo. Exported so it can be tested
 * with a saved page. If DuckDuckGo changes its markup this is the function to fix.
 */
export function parseDuckDuckGoHtml(html: string, max: number): SearchHit[] {
  // Every result title is an <a ... class="result__a" href="...">Title</a>.
  const anchors = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].filter((m) => /result__a\b/.test(m[1]))
  const hits: SearchHit[] = []

  anchors.forEach((anchor, index) => {
    const href = /href="([^"]+)"/.exec(anchor[1])?.[1]
    if (!href) return
    // The snippet sits between this title and the next one.
    const from = (anchor.index ?? 0) + anchor[0].length
    const to = anchors[index + 1]?.index ?? html.length
    const snippet = /class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/(?:a|td|div)>/.exec(html.slice(from, to))?.[1] ?? ''
    hits.push(toHit(stripTags(anchor[2]), unwrapDuckDuckGoLink(href), stripTags(snippet)))
  })
  return hits.filter((h) => h.url).slice(0, max)
}

/** DuckDuckGo wraps result links as //duckduckgo.com/l/?uddg=<encoded real url>. */
function unwrapDuckDuckGoLink(href: string): string {
  const decoded = decodeEntities(href)
  try {
    const parsed = new URL(decoded.startsWith('//') ? `https:${decoded}` : decoded)
    const target = parsed.searchParams.get('uddg')
    return target ?? parsed.toString()
  } catch {
    return ''
  }
}

async function searchDuckDuckGo(query: string, max: number): Promise<SearchHit[]> {
  const response = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
    signal: AbortSignal.timeout(advisorConfig.searchTimeoutMs),
  })
  if (!response.ok) throw new Error(`DuckDuckGo HTTP ${response.status}`)
  return parseDuckDuckGoHtml(await response.text(), max)
}

const PROVIDERS: Record<ProviderName, (query: string, max: number) => Promise<SearchHit[]>> = {
  tavily: searchTavily,
  brave: searchBrave,
  duckduckgo: searchDuckDuckGo,
}

/** Normalises one raw result. Only http(s) links are kept. */
function toHit(title?: string, url?: string, excerpt?: string): SearchHit {
  const safeUrl = url && /^https?:\/\//i.test(url) ? url : ''
  return {
    title: clip(stripTags(title ?? ''), 140) || hostOf(safeUrl),
    url: safeUrl,
    excerpt: clip(stripTags(excerpt ?? ''), advisorConfig.excerptChars),
  }
}

// ------------------------------------------------------------ public search

/** Searches the web for one query. Tries each provider in turn. Never throws. */
export async function searchWeb(query: string): Promise<SearchHit[]> {
  for (const name of providerOrder()) {
    try {
      const hits = (await PROVIDERS[name](query, advisorConfig.resultsPerQuery)).filter((h) => h.url)
      if (hits.length) return hits
      console.error(`[advisor] ${name} returned no results for "${query}"`)
    } catch (error) {
      console.error(`[advisor] ${name} search failed for "${query}"`, error)
    }
  }
  return []
}

// --------------------------------------------------- page excerpts (optional)

/**
 * Downloads a page and returns the beginning of its readable text.
 * Used only when a search snippet is too short to be useful.
 *
 * Safety: https only, host must resolve to public IP addresses, redirects are
 * not followed, the download is size-limited and has a timeout.
 */
export async function fetchPageExcerpt(url: string): Promise<string> {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return ''
    const addresses = await lookup(parsed.hostname, { all: true })
    if (!addresses.length || addresses.some((a) => isPrivateAddress(a.address))) return ''

    const response = await fetch(parsed, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,text/plain' },
      redirect: 'manual',
      signal: AbortSignal.timeout(advisorConfig.pageFetchTimeoutMs),
    })
    const type = response.headers.get('content-type') ?? ''
    if (!response.ok || !/text\/(html|plain)/i.test(type) || !response.body) return ''

    const html = await readLimited(response.body, advisorConfig.pageMaxBytes)
    const meta = /<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]*content=["']([^"']+)["']/i.exec(html)?.[1]
    const body = html
      .replace(/<(script|style|noscript|svg|nav|header|footer|form)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
    const text = stripTags(body)
    return clip(meta && meta.length > 60 ? `${stripTags(meta)} ${text}` : text, advisorConfig.excerptChars)
  } catch {
    return '' // a page that cannot be read is simply skipped
  }
}

/** Reads a response stream as text but stops after `maxBytes`. */
async function readLimited(body: ReadableStream<Uint8Array>, maxBytes: number): Promise<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let bytes = 0
  while (bytes < maxBytes) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.byteLength
    text += decoder.decode(value, { stream: true })
  }
  await reader.cancel().catch(() => {})
  return text
}

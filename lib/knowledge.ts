import { embed, embedMany, cosineSimilarity } from 'ai'
import { mistral, mistralConfigured, embeddingModelId } from '@/lib/mistral'

const embeddingModel = mistral.embedding(embeddingModelId)
// mistral-embed returns 1024 numbers per passage; rounding keeps the stored JSON about 2x smaller with no practical loss.
const round = (v: number[]) => v.map((n) => Math.round(n * 1e5) / 1e5)

export function splitIntoChunks(input: string) {
  const clean = input.replace(/\s+/g, ' ').trim()
  const chunks: string[] = []
  const size = 900
  const overlap = 120
  for (let start = 0; start < clean.length && chunks.length < 150; start += size - overlap) {
    const chunk = clean.slice(start, start + size).trim()
    if (chunk.length > 80) chunks.push(chunk)
  }
  return chunks
}

/** Never throws: if embedding fails the entry is still saved and keyword search is used instead. */
export async function createEmbeddings(chunks: string[]) {
  if (!mistralConfigured() || !chunks.length) return []
  try {
    const result = await embedMany({ model: embeddingModel, values: chunks, maxParallelCalls: 2, maxRetries: 2 })
    return result.embeddings.map(round)
  } catch (error) {
    console.error('Knowledge embedding failed', error)
    return []
  }
}

const stopWords = new Set(['the', 'and', 'for', 'are', 'you', 'your', 'what', 'who', 'how', 'does', 'about', 'with', 'this', 'that', 'can', 'have', 'from', 'our', 'where', 'when', 'tell', 'me', 'uncon'])
const termsOf = (text: string) => [...new Set(text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].filter((word) => !stopWords.has(word))

type Candidate = { title: string; sourceUrl: string; chunk: string; embedding?: number[] }

function keywordSearch(question: string, entries: Candidate[]) {
  const wanted = termsOf(question)
  if (!wanted.length) return []
  const needed = Math.min(2, wanted.length)
  return entries.map((entry) => {
    const text = entry.chunk.toLowerCase()
    const hits = wanted.filter((word) => text.includes(word)).length
    return { ...entry, score: hits / wanted.length, hits }
  }).filter((entry) => entry.hits >= needed)
}

export async function retrieveKnowledge(question: string, records: Array<{ title: string; sourceUrl: string; chunks: string[]; embeddings: number[][] }>) {
  const all: Candidate[] = records.flatMap((record) => record.chunks.map((chunk, index) => ({ title: record.title, sourceUrl: record.sourceUrl, chunk, embedding: record.embeddings?.[index] })))
  if (!all.length) return []
  const embedded = all.filter((entry) => entry.embedding?.length)
  let results: Array<Candidate & { score: number }> = []
  let matchable = new Set<Candidate>()
  if (embedded.length && mistralConfigured()) {
    try {
      const { embedding: queryEmbedding } = await embed({ model: embeddingModel, value: question, maxRetries: 2 })
      // Only vectors of the same size are comparable; older entries (e.g. made with another model) use keyword search until re-embedded.
      const comparable = embedded.filter((entry) => entry.embedding!.length === queryEmbedding.length)
      matchable = new Set(comparable)
      results = comparable.map((entry) => ({ ...entry, score: cosineSimilarity(queryEmbedding, entry.embedding!) })).filter((entry) => entry.score > 0.28)
    } catch (error) { console.error('Knowledge query embedding failed', error) }
  }
  results.push(...keywordSearch(question, all.filter((entry) => !matchable.has(entry))))
  if (!results.length) results = keywordSearch(question, all)
  return results.sort((a, b) => b.score - a.score).slice(0, 5)
}

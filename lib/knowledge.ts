import { embed, embedMany, cosineSimilarity } from 'ai'
import { google } from '@ai-sdk/google'

const embeddingModel = google.embedding('gemini-embedding-001')
const embeddingOptions = { google: { outputDimensionality: 256 } }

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
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY || !chunks.length) return []
  try {
    const result = await embedMany({ model: embeddingModel, values: chunks, providerOptions: embeddingOptions, maxParallelCalls: 2, maxRetries: 1 })
    return result.embeddings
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
  if (embedded.length && process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    try {
      const { embedding: queryEmbedding } = await embed({ model: embeddingModel, value: question, providerOptions: embeddingOptions, maxRetries: 1 })
      results = embedded.filter((entry) => entry.embedding!.length === queryEmbedding.length)
        .map((entry) => ({ ...entry, score: cosineSimilarity(queryEmbedding, entry.embedding!) })).filter((entry) => entry.score > 0.28)
    } catch (error) { console.error('Knowledge query embedding failed', error) }
  }
  // Entries without embeddings (imported before the key was set, or embedding failed) are matched by keywords.
  results.push(...keywordSearch(question, all.filter((entry) => !entry.embedding?.length)))
  if (!results.length) results = keywordSearch(question, all)
  return results.sort((a, b) => b.score - a.score).slice(0, 5)
}

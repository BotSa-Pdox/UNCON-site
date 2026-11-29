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

export async function createEmbeddings(chunks: string[]) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY || !chunks.length) return []
  const result = await embedMany({ model: embeddingModel, values: chunks, providerOptions: embeddingOptions, maxParallelCalls: 2, maxRetries: 1 })
  return result.embeddings
}

export async function retrieveKnowledge(question: string, records: Array<{ title: string; sourceUrl: string; chunks: string[]; embeddings: number[][] }>) {
  const valid = records.flatMap((record) => record.chunks.map((chunk, index) => ({ title: record.title, sourceUrl: record.sourceUrl, chunk, embedding: record.embeddings[index] })))
  if (!valid.length || !valid.some((entry) => entry.embedding?.length)) return []
  const { embedding: queryEmbedding } = await embed({ model: embeddingModel, value: question, providerOptions: embeddingOptions, maxRetries: 1 })
  return valid.map((entry) => ({ ...entry, score: entry.embedding?.length ? cosineSimilarity(queryEmbedding, entry.embedding) : -1 }))
    .filter((entry) => entry.score > 0.28).sort((a, b) => b.score - a.score).slice(0, 5)
}

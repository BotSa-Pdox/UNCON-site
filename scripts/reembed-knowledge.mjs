// Re-creates knowledge-base embeddings with Mistral (run once after switching from Gemini): npm run kb:reembed
import { readFileSync, existsSync } from 'node:fs'
import pg from 'pg'
for (const f of ['.env.local', '.env']) {
  if (!existsSync(f)) continue
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) { const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '') }
}
if (!process.env.MISTRAL_API_KEY || !process.env.DATABASE_URL) { console.error('MISTRAL_API_KEY and DATABASE_URL are required.'); process.exit(1) }
const client = new pg.Client({ connectionString: process.env.DATABASE_URL.replace(/sslmode=(require|prefer|verify-ca)/, 'sslmode=verify-full') })
await client.connect()
const round = (v) => v.map((n) => Math.round(n * 1e5) / 1e5)
const embed = async (input, tries = 4) => {
  for (let i = 0; i < tries; i++) {
    const res = await fetch('https://api.mistral.ai/v1/embeddings', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.MISTRAL_API_KEY}` }, body: JSON.stringify({ model: 'mistral-embed', input }) })
    if (res.ok) return (await res.json()).data.map((d) => round(d.embedding))
    if (res.status === 429 || res.status >= 500) { await new Promise((r) => setTimeout(r, 2000 * (i + 1))); continue }
    throw new Error(`Mistral error ${res.status}: ${(await res.text()).slice(0, 200)}`)
  }
  throw new Error('Mistral kept rate limiting; try again later.')
}
const { rows } = await client.query('SELECT id, title, chunks FROM knowledge_entries')
for (const row of rows) {
  const chunks = row.chunks || []; const out = []
  try {
    for (let i = 0; i < chunks.length; i += 16) out.push(...await embed(chunks.slice(i, i + 16)))
    await client.query('UPDATE knowledge_entries SET embeddings = $1::jsonb, updated_at = now() WHERE id = $2', [JSON.stringify(out), row.id])
    console.log(`OK   ${row.title} (${chunks.length} passages)`)
  } catch (e) { console.error(`FAIL ${row.title}: ${e.message}`) }
}
await client.end()

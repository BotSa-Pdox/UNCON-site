import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { aiRecommendations } from '@/lib/db/schema'
import { advisorModel, generateReport } from '@/lib/ai-advisor'
import { mistralConfigured } from '@/lib/mistral'
import { fail, isAdmin } from '@/lib/api'
import { enforceKeyLimit } from '@/lib/rate-limit'

export const maxDuration = 300

export async function POST() {
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  if (!mistralConfigured()) return fail('Add MISTRAL_API_KEY to the server settings to use the AI advisor.', 503)
  if (!await enforceKeyLimit('ai-advisor', 'admin', 6, 3600)) return fail('You have generated several reports in the last hour. Please try again later.', 429)
  // Stream progress as newline-delimited JSON so the admin page can show what the AI is doing.
  const enc = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: unknown) => { try { controller.enqueue(enc.encode(`${JSON.stringify(event)}\n`)) } catch { /* client left */ } }
      try {
        const { report, sources, inputCounts } = await generateReport(send)
        const [row] = await db.insert(aiRecommendations).values({ id: randomUUID(), model: advisorModel, report: report as unknown as Record<string, unknown>, sources, inputCounts }).returning()
        send({ type: 'done', id: row.id })
      } catch (error) {
        console.error('AI advisor failed', error)
        send({ type: 'error', message: error instanceof Error && error.message.startsWith('The AI') ? error.message : 'The AI advisor could not finish. Please try again in a minute.' })
      } finally { try { controller.close() } catch { /* already closed */ } }
    },
  })
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' } })
}

export async function DELETE(request: Request) {
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return fail('Missing report id.')
  await db.delete(aiRecommendations).where(eq(aiRecommendations.id, id))
  return NextResponse.json({ ok: true })
}

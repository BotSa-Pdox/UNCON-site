import { eq, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { aiRecommendations } from '@/lib/db/schema'
import { writeProposal, type Report, type Recommendation } from '@/lib/ai-advisor'
import { mistralConfigured } from '@/lib/mistral'
import { fail, isAdmin } from '@/lib/api'
import { enforceKeyLimit } from '@/lib/rate-limit'

export const maxDuration = 300

/** Writes (and saves) a full funder-ready proposal plus Nepal resources for one recommendation. */
export async function POST(request: Request) {
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  if (!mistralConfigured()) return fail('Add MISTRAL_API_KEY to the server settings to use the AI advisor.', 503)
  const b = await request.json().catch(() => null)
  if (!b || typeof b.reportId !== 'string' || !Number.isInteger(b.index) || b.index < 0) return fail('Invalid request.')
  if (!await enforceKeyLimit('ai-proposal', 'admin', 20, 3600)) return fail('You have written many proposals in the last hour. Please try again later.', 429)
  const [row] = await db.select().from(aiRecommendations).where(eq(aiRecommendations.id, b.reportId)).limit(1)
  const report = row?.report as unknown as Report | undefined
  const rec: Recommendation | undefined = report?.recommendations?.[b.index]
  if (!report || !rec) return fail('Recommendation not found.', 404)
  try {
    const { proposal, resources } = await writeProposal({ ...rec, resources: rec.resources ?? [] }, report.overview)
    const updated = { ...rec, proposal, resources }
    // Replace only this recommendation so proposals written in parallel for other ideas are never overwritten.
    await db.update(aiRecommendations).set({ report: sql`jsonb_set(${aiRecommendations.report}, ARRAY['recommendations', ${String(b.index)}]::text[], ${JSON.stringify(updated)}::jsonb)` }).where(eq(aiRecommendations.id, b.reportId))
    return NextResponse.json({ proposal, resources })
  } catch (error) {
    console.error('AI proposal failed', error)
    return fail(error instanceof Error && error.message.startsWith('The AI') ? error.message : 'The AI could not write the proposal. Please try again in a minute.', 502)
  }
}

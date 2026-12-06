import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { aiRecommendations, projects } from '@/lib/db/schema'
import type { Report } from '@/lib/ai-advisor'
import { fail, isAdmin, revalidateSite, uniqueSlug } from '@/lib/api'

/** Turns one recommendation into an unpublished project draft the admin can edit. */
export async function POST(request: Request) {
  if (!await isAdmin()) return fail('Please sign in as the site administrator.', 401)
  const b = await request.json().catch(() => null)
  if (!b || typeof b.reportId !== 'string' || !Number.isInteger(b.index)) return fail('Invalid request.')
  const [row] = await db.select().from(aiRecommendations).where(eq(aiRecommendations.id, b.reportId)).limit(1)
  const r = (row?.report as unknown as Report | undefined)?.recommendations?.[b.index]
  if (!r) return fail('Recommendation not found.', 404)
  const id = randomUUID()
  const slug = await uniqueSlug(projects, projects.slug, projects.id, r.title, 'project')
  const description = [r.summary, r.whyNow && `Why this matters: ${r.whyNow}`, r.beneficiaries && `Who benefits: ${r.beneficiaries}`, r.budgetUsd && `Estimated budget: ${r.budgetUsd} (rough estimate, to be confirmed)`, r.proposal && `Proposal summary: ${r.proposal.executiveSummary}`, r.proposal && `Problem: ${r.proposal.problemStatement}`, r.proposal && `Goal: ${r.proposal.goal}`, r.proposal && `Estimated total budget: USD ${r.proposal.budgetTotalUsd.toLocaleString('en-US')} (rough estimate)`].filter(Boolean).join('\n\n')
  await db.insert(projects).values({ id, slug, title: r.title, excerpt: r.summary.slice(0, 280), description, category: r.focusArea || 'Community', status: 'active', location: r.location || 'Nepal', objectives: r.objectives, activities: r.activities, impact: r.successMeasures, duration: r.timeline, published: false, userId: 'site-admin' })
  revalidateSite()
  return NextResponse.json({ id })
}

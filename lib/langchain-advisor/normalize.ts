/**
 * Cleans the JSON the model returned.
 *
 * Models sometimes return wrong types, too-long strings or unknown values.
 * This turns whatever came back into a safe `Report`: strings are clipped,
 * enums fall back to defaults, scores are forced into 1-10, and proposal
 * reviews that point to an id that does not exist are dropped.
 */
import type { ProposalReview, Recommendation, Report } from './types'
import { clip, list, pick, score } from './text-utils'

/** `validProposalIds` maps proposal id -> proposal title (titles are taken from the database, not the model). */
export function normalizeReport(raw: any, validProposalIds: Map<string, string>): Report {
  const recommendations: Recommendation[] = (Array.isArray(raw?.recommendations) ? raw.recommendations : [])
    .slice(0, 8)
    .map(
      (r: any): Recommendation => ({
        title: clip(r.title, 140),
        focusArea: clip(r.focusArea, 80),
        location: clip(r.location, 160),
        basedOn: pick(r.basedOn, ['proposal', 'past-project', 'new-idea'] as const, 'new-idea'),
        basedOnTitle: clip(r.basedOnTitle, 140),
        summary: clip(r.summary, 700),
        whyNow: clip(r.whyNow, 900),
        objectives: list(r.objectives, 6, 220),
        activities: list(r.activities, 8, 220),
        beneficiaries: clip(r.beneficiaries, 300),
        budgetUsd: clip(r.budgetUsd, 80),
        timeline: clip(r.timeline, 80),
        risks: list(r.risks, 5, 220),
        successMeasures: list(r.successMeasures, 5, 220),
        priority: score(r.priority),
        feasibility: pick(r.feasibility, ['high', 'medium', 'low'] as const, 'medium'),
        confidence: pick(r.confidence, ['high', 'medium', 'low'] as const, 'medium'),
        evidence: list(r.evidence, 5, 300),
      }),
    )
    .filter((r: Recommendation) => r.title && r.summary)
    .sort((a: Recommendation, b: Recommendation) => b.priority - a.priority)

  const proposalReviews: ProposalReview[] = (Array.isArray(raw?.proposalReviews) ? raw.proposalReviews : [])
    .filter((p: any) => validProposalIds.has(p?.proposalId))
    .map(
      (p: any): ProposalReview => ({
        proposalId: p.proposalId,
        title: validProposalIds.get(p.proposalId) as string,
        verdict: pick(p.verdict, ['recommend', 'consider', 'hold'] as const, 'consider'),
        score: score(p.score),
        reasoning: clip(p.reasoning, 800),
        improvements: list(p.improvements, 5, 240),
      }),
    )

  return {
    overview: clip(raw?.overview, 1500),
    keyFindings: list(raw?.keyFindings, 8, 360),
    recommendations,
    proposalReviews,
    caveats: list(raw?.caveats, 6, 300),
  }
}

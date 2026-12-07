/**
 * Shared types for the AI project advisor.
 *
 * `Recommendation`, `ProposalReview`, `Report`, `Source` and `AdvisorEvent` are
 * imported by the admin page (components/admin/advisor-panel.tsx) and the
 * "turn into draft" API route, so changing their shape also changes those files.
 */

// ---------------------------------------------------------------- the report

export type Recommendation = {
  title: string
  focusArea: string
  location: string
  basedOn: 'proposal' | 'past-project' | 'new-idea'
  basedOnTitle: string
  summary: string
  whyNow: string
  objectives: string[]
  activities: string[]
  beneficiaries: string
  budgetUsd: string
  timeline: string
  risks: string[]
  successMeasures: string[]
  priority: number
  feasibility: 'high' | 'medium' | 'low'
  confidence: 'high' | 'medium' | 'low'
  evidence: string[]
}

export type ProposalReview = {
  proposalId: string
  title: string
  verdict: 'recommend' | 'consider' | 'hold'
  score: number
  reasoning: string
  improvements: string[]
}

export type Report = {
  overview: string
  keyFindings: string[]
  recommendations: Recommendation[]
  proposalReviews: ProposalReview[]
  caveats: string[]
}

/** A web page the advisor looked at. This is what gets stored with the report. */
export type Source = { title: string; url: string }

// ------------------------------------------------- live progress (admin page)

export type AdvisorEvent =
  | { type: 'context'; projects: string[]; proposals: string[]; communities: number }
  | { type: 'research-start'; topic: string; label: string }
  | { type: 'research-done'; topic: string; label: string; ok: boolean; count: number; sources: string[] }
  | { type: 'writing'; attempt: number }

export type EmitEvent = (event: AdvisorEvent) => void

// ------------------------------------------------------------- web searching

/** One search result with the text that came with it. */
export type SearchHit = {
  title: string
  url: string
  /** Short piece of the page content (search snippet, or text fetched from the page). */
  excerpt: string
}

/** One research topic and the search queries that belong to it. */
export type SearchTopic = {
  topic: 'needs' | 'context' | 'funding'
  label: string
  queries: string[]
}

/** The results found for one topic. */
export type TopicResult = {
  topic: SearchTopic['topic']
  label: string
  hits: SearchHit[]
}

/** A source after selection, tagged with the topic it was found for. Sent to the model. */
export type SelectedSource = SearchHit & { topic: SearchTopic['topic'] }

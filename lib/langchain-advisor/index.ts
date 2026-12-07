/**
 * UNCON AI project advisor (LangChain version).
 *
 * Flow of `generateReport`:
 *
 *   1. loadContext        database: past projects, proposals, communities
 *   2. buildSearchPlan    plain keyword queries made from that data      (no model)
 *   3. researchTopic      web search in code, topics run in parallel     (no model)
 *   4. selectSources      keep a small, balanced set of sources          (no model)
 *   5. addPageExcerpts    read the page when the snippet is too thin     (no model)
 *   6. writeReport        ONE LangChain call: prompt -> Gemini -> JSON   (the only tokens spent)
 *
 * Folder map (read in this order if something breaks):
 *   config.ts       all tunable numbers and the model name
 *   context.ts      database reading and prompt text for UNCON's own data
 *   web-search.ts   search providers + page excerpt download
 *   research.ts     search plan, parallel research, source selection
 *   prompts.ts      system prompt, prompt template, source formatting
 *   report-chain.ts the LangChain chain and the retry logic
 *   normalize.ts    cleans the model's JSON
 *   text-utils.ts   tiny helpers
 *   types.ts        shared types (the admin page imports these)
 */
import { advisorConfig } from './config'
import { loadContext } from './context'
import { addPageExcerpts, buildSearchPlan, researchTopic, selectSources } from './research'
import { writeReport } from './report-chain'
import type { EmitEvent } from './types'
import { clip } from './text-utils'

export * from './types'

/** The Gemini model name. Stored with each report in the database. */
export const advisorModel = advisorConfig.model

export async function generateReport(emit: EmitEvent = () => {}) {
  const deadline = Date.now() + advisorConfig.totalBudgetMs

  // 1. What UNCON already knows
  const context = await loadContext()
  emit({
    type: 'context',
    projects: context.done.map((p) => clip(p.title, 90)),
    proposals: context.props.map((p) => clip(p.title, 90)),
    communities: context.comms.length,
  })

  // 2-4. Web research without the model
  const plan = buildSearchPlan(context)
  const results = await Promise.all(plan.map((topic) => researchTopic(topic, emit)))
  const sources = selectSources(results)

  // 5. Replace very short snippets with real page text (only a few pages, with strict limits)
  await addPageExcerpts(sources)

  // 6. The one and only model call
  const report = await writeReport({ context, sources, emit, deadline })

  return {
    report,
    // Only the sources the model actually saw are stored, so the "based on N web sources" count is honest.
    sources: sources.map(({ title, url }) => ({ title, url })),
    inputCounts: {
      projects: context.done.length,
      proposals: context.props.length,
      communities: context.comms.length,
      sources: sources.length,
      searches: plan.reduce((total, topic) => total + topic.queries.length, 0),
    },
  }
}

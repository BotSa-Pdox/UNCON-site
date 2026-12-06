/**
 * Step 2: research the web (no model involved).
 *
 *   buildSearchPlan   -> decides WHAT to search for, from UNCON's own data
 *   researchTopic     -> runs the searches of one topic in parallel
 *   selectSources     -> keeps a small, balanced set of sources
 *   addPageExcerpts   -> replaces very short snippets with text from the page
 *
 * The output of this file is a short list of {title, url, excerpt}. That list
 * is the ONLY web information the model ever sees.
 */
import { advisorConfig, topicLabels } from './config'
import { deriveAreas, derivePlaces, type AdvisorContext } from './context'
import type { EmitEvent, SearchHit, SearchTopic, SelectedSource, TopicResult } from './types'
import { clip } from './text-utils'
import { fetchPageExcerpt, searchWeb } from './web-search'

// --------------------------------------------------------------------- plan

/**
 * Builds plain keyword queries (not full sentences) from the projects,
 * proposals and communities in the database. Fallbacks are used when the
 * database is still empty.
 */
export function buildSearchPlan(context: AdvisorContext, year = new Date().getFullYear()): SearchTopic[] {
  const areas = deriveAreas(context)
  const places = derivePlaces(context)
  const area = areas.length ? areas : ['education', 'health care', 'hunger and poverty relief']
  const place = places.length ? places : ['Chitwan', 'Bagmati Province']
  const n = advisorConfig.queriesPerTopic

  const plan: SearchTopic[] = [
    {
      topic: 'needs',
      label: topicLabels.needs,
      queries: [
        `Nepal ${area.slice(0, 3).join(' ')} needs statistics ${year}`,
        `Nepal ${area[3] ?? area[0]} gap districts provinces report ${year - 1} ${year}`,
        `Nepal ${area[4] ?? area[1] ?? area[0]} challenges latest data ${year}`,
      ],
    },
    {
      topic: 'context',
      label: topicLabels.context,
      queries: place.slice(0, 3).map((p) => `${p} Nepal development needs school health flood news ${year}`),
    },
    {
      topic: 'funding',
      label: topicLabels.funding,
      queries: [
        `Nepal government donor priorities education health SDG progress ${year}`,
        'Nepal community project cost USD school library scholarship health camp livelihood',
        `Nepal INGO NGO funding focus areas local government programs ${year}`,
      ],
    },
  ]
  return plan.map((t) => ({ ...t, queries: t.queries.slice(0, n) }))
}

// ------------------------------------------------------------------- search

/** Runs every query of one topic in parallel, removes duplicate URLs and reports progress. */
export async function researchTopic(topic: SearchTopic, emit: EmitEvent): Promise<TopicResult> {
  emit({ type: 'research-start', topic: topic.topic, label: topic.label })

  const perQuery = await Promise.all(topic.queries.map((query) => searchWeb(query)))
  const hits = dedupeByUrl(perQuery.flat())

  emit({
    type: 'research-done',
    topic: topic.topic,
    label: topic.label,
    ok: hits.length > 0,
    count: hits.length,
    sources: hits.slice(0, 6).map((h) => clip(h.title, 32)),
  })
  return { topic: topic.topic, label: topic.label, hits }
}

function dedupeByUrl(hits: SearchHit[]): SearchHit[] {
  const seen = new Set<string>()
  return hits.filter((hit) => {
    const key = hit.url.replace(/[#?].*$/, '').replace(/\/$/, '').toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// ---------------------------------------------------------------- selection

/**
 * Picks at most `max` sources, taking turns between the topics so that one
 * topic cannot use up the whole budget. A source already chosen for an earlier
 * topic is not chosen again.
 */
export function selectSources(results: TopicResult[], max = advisorConfig.maxSourcesInPrompt): SelectedSource[] {
  const chosen: SelectedSource[] = []
  const seen = new Set<string>()
  const queues = results.map((r) => ({ topic: r.topic, hits: [...r.hits] }))

  while (chosen.length < max && queues.some((q) => q.hits.length)) {
    for (const queue of queues) {
      const hit = queue.hits.shift()
      if (!hit || seen.has(hit.url) || chosen.length >= max) continue
      seen.add(hit.url)
      chosen.push({ ...hit, topic: queue.topic })
    }
  }
  return chosen
}

// ------------------------------------------------------------ page excerpts

/** For sources whose snippet is too short, tries to read the page and use its text instead. */
export async function addPageExcerpts(sources: SelectedSource[]): Promise<SelectedSource[]> {
  const thin = sources.filter((s) => s.excerpt.length < advisorConfig.thinSnippetChars).slice(0, advisorConfig.maxPageFetches)
  await Promise.all(
    thin.map(async (source) => {
      const text = await fetchPageExcerpt(source.url)
      if (text.length > source.excerpt.length) source.excerpt = text
    }),
  )
  return sources
}

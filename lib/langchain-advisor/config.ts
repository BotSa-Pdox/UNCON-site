/**
 * Central settings for the AI project advisor.
 *
 * Everything that controls cost (tokens, number of searches, size of the
 * excerpts sent to the model) lives here, so you only have to look in one
 * place when you want to make the advisor cheaper or more thorough.
 *
 * Every number can be overridden from the environment (see .env.example).
 */

/** Reads an integer env variable, falling back to `fallback` and clamping it to [min, max]. */
function intFromEnv(name: string, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(process.env[name] ?? '', 10)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

export const advisorConfig = {
  // ---------------------------------------------------------------- model
  /** Gemini model used for the single "write the report" call. */
  model: process.env.GEMINI_RESEARCH_MODEL || process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash-lite',
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY || '',
  temperature: 0.4,
  /** Upper limit for the report the model writes. Lower = cheaper, but too low cuts the JSON off. */
  maxOutputTokens: intFromEnv('ADVISOR_MAX_OUTPUT_TOKENS', 6000, 2000, 8000),

  // ------------------------------------------------------- database context
  maxProjects: 30,
  maxProposals: 15,
  maxCommunities: 20,

  // ----------------------------------------------------------- web search
  /** Search queries per research topic (needs / context / funding). Each query = one search API call. */
  queriesPerTopic: intFromEnv('ADVISOR_QUERIES_PER_TOPIC', 2, 1, 3),
  /** Results requested from the search API for each query. */
  resultsPerQuery: intFromEnv('ADVISOR_RESULTS_PER_QUERY', 4, 1, 8),
  /** Timeout for one search request. */
  searchTimeoutMs: 8_000,

  // ------------------------------------- what is actually sent to the model
  /** Total number of web sources handed to the model. This is the main token knob. */
  maxSourcesInPrompt: intFromEnv('ADVISOR_MAX_SOURCES', 12, 3, 30),
  /** Characters of page text kept per source (about 4 characters = 1 token). */
  excerptChars: intFromEnv('ADVISOR_EXCERPT_CHARS', 350, 100, 1200),

  // -------------------------------------------------- optional page fetching
  /** A search snippet shorter than this is considered "thin" and the page itself is fetched. */
  thinSnippetChars: 150,
  /** Max number of pages fetched to replace thin snippets. Set 0 to turn page fetching off. */
  maxPageFetches: intFromEnv('ADVISOR_MAX_PAGE_FETCHES', 4, 0, 10),
  pageFetchTimeoutMs: 6_000,
  /** Never download more than this many bytes of one page. */
  pageMaxBytes: 250_000,

  // ------------------------------------------------------------- deadlines
  /** The API route has maxDuration = 60s. Everything must finish inside this budget. */
  totalBudgetMs: 55_000,
  /** Longest a single model attempt may take. */
  modelAttemptMs: 32_000,
} as const

/** Used in prompts and in the "topic" labels shown by the admin page while the advisor runs. */
export const topicLabels: Record<string, string> = {
  needs: 'Documented needs by sector',
  context: 'Conditions in your communities',
  funding: 'Government and donor priorities, cost benchmarks',
}

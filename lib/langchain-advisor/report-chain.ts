/**
 * Step 3: the ONE model call. Built with LangChain (LCEL).
 *
 *   prompt template  ->  Gemini chat model  ->  string output parser
 *
 * The chain returns the raw text of the model's answer. Turning that text into
 * a safe `Report` (parsing + cleaning + retry) is done in `writeReport`, so you
 * can see and debug every step in plain code.
 *
 * Why only one call: the old advisor made three model calls with Google Search
 * grounding plus one more to write the report. Searching now happens in code
 * (see web-search.ts), so the model is used only to write the report.
 */
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import { StringOutputParser } from '@langchain/core/output_parsers'
import { advisorConfig } from './config'
import { formatCommunities, formatProjects, formatProposals, type AdvisorContext } from './context'
import { normalizeReport } from './normalize'
import { formatSources, reportPrompt, RETRY_NOTE } from './prompts'
import type { EmitEvent, Report, SelectedSource } from './types'
import { parseJsonObject } from './text-utils'

/** Builds the LangChain chain. Called once per report (cheap: no network access happens here). */
export function createReportChain() {
  const model = new ChatGoogleGenerativeAI({
    model: advisorConfig.model,
    apiKey: advisorConfig.apiKey,
    temperature: advisorConfig.temperature,
    maxOutputTokens: advisorConfig.maxOutputTokens,
    json: true, // ask Gemini for a JSON answer (responseMimeType: application/json)
    maxRetries: 0, // do not silently repeat failed calls: on the free tier every call counts
  })
  return reportPrompt.pipe(model).pipe(new StringOutputParser())
}

/** True when the Gemini API says the free quota / rate limit is used up. Retrying would only waste more quota. */
function isQuotaError(error: unknown): boolean {
  return /429|quota|RESOURCE_EXHAUSTED|rate.?limit/i.test(error instanceof Error ? error.message : String(error))
}

type WriteReportInput = {
  context: AdvisorContext
  sources: SelectedSource[]
  emit: EmitEvent
  /** Timestamp (ms) by which everything must be finished. */
  deadline: number
}

/**
 * Sends UNCON's data plus the selected web sources to the model and returns a
 * cleaned `Report`. Makes at most two attempts (the second one only if the
 * first answer was not usable JSON and there is still time left).
 */
export async function writeReport({ context, sources, emit, deadline }: WriteReportInput): Promise<Report> {
  const chain = createReportChain()
  const validProposalIds = new Map(context.props.map((p) => [p.id, p.title]))
  const inputs = {
    projects: formatProjects(context),
    communities: formatCommunities(context),
    proposals: formatProposals(context),
    sources: formatSources(sources),
    retryNote: '',
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    const timeLeft = deadline - Date.now() - 2_000 // keep 2 s spare to save the report
    if (timeLeft < (attempt ? 8_000 : 5_000)) break // not enough time for another try

    emit({ type: 'writing', attempt })
    try {
      const text = await chain.invoke(
        { ...inputs, retryNote: attempt ? RETRY_NOTE : '' },
        { signal: AbortSignal.timeout(Math.min(advisorConfig.modelAttemptMs, timeLeft)) },
      )
      const report = normalizeReport(parseJsonObject(text), validProposalIds)
      if (report.recommendations.length) return report
      console.error('[advisor] model answered, but with no usable recommendations')
    } catch (error) {
      console.error(`[advisor] report attempt ${attempt + 1} failed`, error)
      if (isQuotaError(error)) {
        throw new Error('The AI model has reached its free usage limit for now. Please try again later.')
      }
    }
  }
  throw new Error('The AI could not produce a usable report. Please try again.')
}

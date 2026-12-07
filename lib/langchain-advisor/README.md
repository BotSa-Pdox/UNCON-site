# AI project advisor (LangChain)

Reads UNCON's projects, proposals and communities, searches the web **in code**
(no AI tokens), then makes **one** Gemini call through LangChain to write the report.

## Flow (`index.ts` -> `generateReport`)
1. `context.ts` - load data from the database
2. `research.ts` - build keyword queries, search in parallel, pick a balanced set of sources
3. `web-search.ts` - providers: Tavily -> Brave -> DuckDuckGo (automatic fallback)
4. `web-search.ts` - if a snippet is very short, fetch the page and use its first text
5. `report-chain.ts` - LangChain chain: prompt -> ChatGoogleGenerativeAI -> string; parsed by `normalize.ts`

The model sees each source as `[n] (topic) title - host / URL / Excerpt`.

## Saving tokens (all in `config.ts`, or env vars in `.env.example`)
- `ADVISOR_MAX_SOURCES` (12) and `ADVISOR_EXCERPT_CHARS` (350) control what the model reads.
- `ADVISOR_QUERIES_PER_TOPIC` (2) x 3 topics = number of search API calls.
- Model default is `gemini-2.5-flash-lite`; `maxRetries: 0` so failed calls never silently use more quota.

## Troubleshooting
| Symptom | Look at |
|---|---|
| "web sources" count is 0 | Server log lines starting `[advisor]`. Add `TAVILY_API_KEY`; DuckDuckGo is often blocked from cloud servers. |
| DuckDuckGo returns nothing | `parseDuckDuckGoHtml` in `web-search.ts` (markup may have changed). |
| "could not produce a usable report" | Log `[advisor] report attempt`; maybe raise `ADVISOR_MAX_OUTPUT_TOKENS`. |
| "free usage limit" message | Gemini 429 / quota. Wait, or reduce calls. |
| Admin page progress wrong | `AdvisorEvent` in `types.ts` must match `components/admin/advisor-panel.tsx`. |

`lib/ai-advisor.ts` just re-exports this folder so old imports still work.

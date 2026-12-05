'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { BookOpenCheck, Copy, FileText, Printer, Search, Sparkles, Trash2 } from 'lucide-react'
import type { AdvisorEvent } from '@/lib/ai-advisor'
import { AdvisorLive, emptyLive, type LiveState, type LogKind } from '@/components/admin/advisor-live'
import { ReportView, when, type ReportRow } from '@/components/admin/advisor-report'
import './advisor.css'

export type { ReportRow }
const verdictLabel = { recommend: 'Recommend', consider: 'Consider', hold: 'Hold' } as const

function toMarkdown(row: ReportRow) {
  const r = row.report
  const L = (items: string[]) => items.map((i) => `- ${i}`).join('\n')
  return [`# UNCON AI project advisor (${when(row.createdAt)})`, r.overview, '## Key findings', L(r.keyFindings),
    '## Recommended projects', ...r.recommendations.map((x, i) => [`### ${i + 1}. ${x.title} (priority ${x.priority}/10)`, `${x.focusArea} · ${x.location} · Budget ${x.budgetUsd} · ${x.timeline}`, x.summary, `**Why now:** ${x.whyNow}`, '**Evidence**', L(x.evidence), '**Objectives**', L(x.objectives), '**Activities**', L(x.activities), '**Risks**', L(x.risks), '**Success measures**', L(x.successMeasures)].join('\n\n')),
    '## Proposal reviews', ...r.proposalReviews.map((p) => `### ${p.title}: ${verdictLabel[p.verdict]} (${p.score}/10)\n\n${p.reasoning}\n\n${L(p.improvements)}`),
    '## Caveats', L(r.caveats), '## Sources', row.sources.map((s) => `- [${s.title}](${s.url})`).join('\n')].join('\n\n')
}

const log = (l: LiveState, t: number, kind: LogKind, text: string): LiveState => ({ ...l, log: [...l.log, { t, kind, text }].slice(-40) })

export function AdvisorPanel({ reports }: { reports: ReportRow[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState(reports[0]?.id || '')
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState<LiveState>(emptyLive)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const started = useRef(0)
  const top = useRef<HTMLDivElement>(null)
  const seconds = () => Math.floor((Date.now() - started.current) / 1000)

  useEffect(() => {
    if (!busy) return
    const timer = setInterval(() => setElapsed(seconds()), 1000)
    const reveal = setInterval(() => setLive((l) => (l.shown < l.files.length ? { ...l, shown: l.shown + 1 } : l)), 380)
    return () => { clearInterval(timer); clearInterval(reveal) }
  }, [busy])

  function onEvent(e: AdvisorEvent) {
    const t = seconds()
    setLive((l) => {
      if (e.type === 'context') return log({ ...l, communities: e.communities, files: [...e.projects.map((title) => ({ kind: 'project' as const, title })), ...e.proposals.map((title) => ({ kind: 'proposal' as const, title }))].slice(0, 40) }, t, 'read', `Opened ${e.projects.length} past project${e.projects.length === 1 ? '' : 's'} and ${e.proposals.length} proposal${e.proposals.length === 1 ? '' : 's'}`)
      if (e.type === 'research-start') return log({ ...l, research: { ...l.research, [e.topic]: { label: e.label, question: e.question, state: 'active', sources: [], domains: [], count: 0 } } }, t, 'search', `Searching: ${e.label}`)
      if (e.type === 'research-done') return log({ ...l, research: { ...l.research, [e.topic]: { label: e.label, question: l.research[e.topic]?.question ?? '', state: e.ok ? 'done' : 'failed', sources: e.sources, domains: e.domains.filter(Boolean), count: e.count } } }, t, e.ok ? 'found' : 'warn', e.ok ? `Read ${e.count} source${e.count === 1 ? '' : 's'} for “${e.label}”` : `No results for “${e.label}”`)
      if (e.type === 'writing') return log({ ...l, writing: true, attempt: e.attempt, shown: l.files.length }, t, e.attempt ? 'warn' : 'write', e.attempt ? 'First draft was unusable. Trying again' : 'Writing the recommendations')
      return l
    })
  }
  const row = reports.find((r) => r.id === selected) || reports[0]

  async function generate() {
    started.current = Date.now()
    setBusy(true); setLive(emptyLive); setElapsed(0); setError('')
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    try {
      const res = await fetch('/api/admin/ai-recommendations', { method: 'POST' })
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error || 'Something went wrong.')
      const reader = res.body.getReader(); const decoder = new TextDecoder(); let buffer = ''; let finished = false
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n'); buffer = lines.pop() || ''
        for (const line of lines) {
          if (!line.trim()) continue
          const e = JSON.parse(line)
          if (e.type === 'error') throw new Error(e.message)
          if (e.type === 'done') { finished = true; setSelected(e.id); router.refresh() } else onEvent(e)
        }
      }
      if (!finished) throw new Error('The connection was interrupted before the report finished. Please try again.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.') } finally { setBusy(false) }
  }
  async function remove() {
    if (!row || !confirm('Delete this report permanently?')) return
    await fetch(`/api/admin/ai-recommendations?id=${row.id}`, { method: 'DELETE' }); setSelected(''); router.refresh()
  }
  async function copy() { if (row) { await navigator.clipboard.writeText(toMarkdown(row)); setCopied(true); setTimeout(() => setCopied(false), 2000) } }

  return <div className="adv" ref={top}>
    <div className="adv-bar">
      <button type="button" className="adm-btn adm-btn-primary adv-go" onClick={generate} disabled={busy}><Sparkles size={16} aria-hidden="true" />{busy ? 'Researching…' : row ? 'Generate a new report' : 'Generate recommendations'}</button>
      {reports.length > 0 && !busy && <select className="adm-input adv-select" aria-label="Choose a report" value={row?.id} onChange={(e) => setSelected(e.target.value)}>{reports.map((r) => <option key={r.id} value={r.id}>{when(r.createdAt)}</option>)}</select>}
      {row && !busy && <div className="adv-actions"><button type="button" className="adm-btn" onClick={copy}><Copy size={14} aria-hidden="true" />{copied ? 'Copied' : 'Copy as text'}</button><button type="button" className="adm-btn" onClick={() => window.print()}><Printer size={14} aria-hidden="true" />Print / PDF</button><button type="button" className="adm-btn adm-btn-danger" onClick={remove}><Trash2 size={14} aria-hidden="true" />Delete</button></div>}
    </div>
    {busy && <AdvisorLive live={live} elapsed={elapsed} />}
    {error && <p className="adm-error" role="alert">{error}</p>}
    {!row && !busy && <div className="adv-empty">
      <span className="adv-orb" aria-hidden="true"><Sparkles size={22} /></span>
      <h2>Let the advisor suggest your next projects</h2>
      <p>It reads what UNCON has done and what the public has proposed, researches current needs across Nepal, then ranks project ideas with evidence you can check.</p>
      <ul><li><FileText size={18} aria-hidden="true" /><strong>Reads your records</strong><span>Past projects, proposals and communities</span></li><li><Search size={18} aria-hidden="true" /><strong>Researches Nepal</strong><span>Live web search with named sources</span></li><li><BookOpenCheck size={18} aria-hidden="true" /><strong>Recommends</strong><span>Ranked ideas you can turn into drafts</span></li></ul>
    </div>}
    {row && !busy && <ReportView key={row.id} row={row} />}
  </div>
}

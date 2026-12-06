'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { AdvisorEvent, Proposal, Recommendation, Report, Resource, Source } from '@/lib/ai-advisor'
import { AdvisorLive, emptyLive, type LiveState } from '@/components/admin/advisor-live'

export type ReportRow = { id: string; model: string; report: Report; sources: Source[]; inputCounts: Record<string, number>; createdAt: string }
const when = (iso: string) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
const verdictLabel = { recommend: 'Recommend', consider: 'Consider', hold: 'Hold' } as const

function proposalText(p: Proposal) {
  const L = (items: string[]) => items.map((i) => `- ${i}`).join('\n')
  return ['#### Full proposal', `**Executive summary**\n\n${p.executiveSummary}`, `**Background**\n\n${p.background}`, `**Problem statement**\n\n${p.problemStatement}`, `**Goal:** ${p.goal}`, '**Objectives**', L(p.objectives), '**Methodology**', L(p.methodology),
    '**Work plan**', p.workplan.map((w) => `- ${w.phase} (${w.period}): ${w.activities.join('; ')}`).join('\n'), '**Budget (USD, estimates)**', p.budget.map((b) => `- ${b.item}: $${b.usd.toLocaleString('en-US')}${b.note ? ` (${b.note})` : ''}`).join('\n'), `**Total:** $${p.budgetTotalUsd.toLocaleString('en-US')}`,
    '**Monitoring and evaluation**', L(p.monitoring), `**Sustainability**\n\n${p.sustainability}`, '**Risks and mitigation**', p.risks.map((r) => `- ${r.risk}: ${r.mitigation}`).join('\n'), '**Partners**', L(p.partners)].join('\n\n')
}

function toMarkdown(row: ReportRow) {
  const r = row.report
  const L = (items: string[]) => items.map((i) => `- ${i}`).join('\n')
  return [`# UNCON AI project advisor (${when(row.createdAt)})`, r.overview, '## Key findings', L(r.keyFindings),
    '## Recommended projects', ...r.recommendations.map((x, i) => [`### ${i + 1}. ${x.title} (priority ${x.priority}/10)`, `${x.focusArea} · ${x.location} · Budget ${x.budgetUsd} · ${x.timeline}`, x.summary, `**Why now:** ${x.whyNow}`, '**Evidence**', L(x.evidence), '**Objectives**', L(x.objectives), '**Activities**', L(x.activities), '**Risks**', L(x.risks), '**Success measures**', L(x.successMeasures), '**Resources**', L((x.resources ?? []).map((q) => `${q.name} (${q.type})${q.url ? ` ${q.url}` : ''}: ${q.why}`)), x.proposal ? proposalText(x.proposal) : ''].filter(Boolean).join('\n\n')),
    '## Proposal reviews', ...r.proposalReviews.map((p) => `### ${p.title}: ${verdictLabel[p.verdict]} (${p.score}/10)\n\n${p.reasoning}\n\n${L(p.improvements)}`),
    '## Caveats', L(r.caveats), '## Sources', row.sources.map((s) => `- [${s.title}](${s.url})`).join('\n')].join('\n\n')
}

function Bullets({ title, items }: { title: string; items: string[] }) { return items.length ? <div className="ai-block"><h4>{title}</h4><ul>{items.map((i, k) => <li key={k}>{i}</li>)}</ul></div> : null }

function Card({ rec, rank, reportId, index }: { rec: Recommendation; rank: number; reportId: string; index: number }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [draftId, setDraftId] = useState('')
  const [proposal, setProposal] = useState<Proposal | undefined>(rec.proposal)
  const [resources, setResources] = useState<Resource[]>(rec.resources ?? [])
  const [pState, setPState] = useState<'idle' | 'busy' | 'error'>('idle')
  const [pError, setPError] = useState('')
  async function writeProposal() {
    setPState('busy'); setPError('')
    const res = await fetch('/api/admin/ai-recommendations/proposal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reportId, index }) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) { setPError(data.error || 'Could not write the proposal.'); setPState('error'); return }
    setProposal(data.proposal); setResources(data.resources); setPState('idle')
  }
  async function draft() {
    setState('busy')
    const res = await fetch('/api/admin/ai-recommendations/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reportId, index }) })
    if (!res.ok) { setState('error'); return }
    setDraftId((await res.json()).id); setState('done')
  }
  return <article className="ai-card">
    <header><span className="ai-rank">{rank}</span><div><h3>{rec.title}</h3><p className="adm-hint">{rec.focusArea} · {rec.location}{rec.basedOn !== 'new-idea' && rec.basedOnTitle ? ` · builds on ${rec.basedOn === 'proposal' ? 'proposal' : 'past project'} “${rec.basedOnTitle}”` : ' · new idea'}</p></div></header>
    <div className="ai-badges"><span className="ai-chip ai-chip-blue">Priority {rec.priority}/10</span><span className={`ai-chip ai-${rec.feasibility}`}>Feasibility: {rec.feasibility}</span><span className={`ai-chip ai-${rec.confidence}`}>Evidence confidence: {rec.confidence}</span>{rec.budgetUsd && <span className="ai-chip">USD {rec.budgetUsd} (est.)</span>}{rec.timeline && <span className="ai-chip">{rec.timeline}</span>}</div>
    <p className="ai-lead">{rec.summary}</p>
    <div className="ai-block"><h4>Why now</h4><p>{rec.whyNow}</p></div>
    <Bullets title="Evidence from research" items={rec.evidence} />
    <div className="ai-cols"><Bullets title="Objectives" items={rec.objectives} /><Bullets title="Key activities" items={rec.activities} /></div>
    <div className="ai-cols"><Bullets title="Risks to plan for" items={rec.risks} /><Bullets title="How to measure success" items={rec.successMeasures} /></div>
    {resources.length > 0 && <div className="ai-block"><h4>Resources and Nepali sources</h4><ul>{resources.map((q, k) => <li key={k}>{q.url ? <a href={q.url} target="_blank" rel="noopener noreferrer">{q.name}</a> : q.name} <span className="adm-hint">({q.type}) {q.why}</span></li>)}</ul></div>}
    {proposal ? <details className="ai-block ai-proposal" open><summary><h4 style={{ display: 'inline' }}>Full proposal</h4></summary>
      <p>{proposal.executiveSummary}</p><h5>Background</h5><p>{proposal.background}</p><h5>Problem statement</h5><p>{proposal.problemStatement}</p><h5>Goal</h5><p>{proposal.goal}</p>
      <Bullets title="Objectives" items={proposal.objectives} /><Bullets title="Methodology" items={proposal.methodology} />
      <h5>Work plan</h5><ul>{proposal.workplan.map((w, k) => <li key={k}><strong>{w.phase}</strong> ({w.period}): {w.activities.join('; ')}</li>)}</ul>
      <h5>Budget (USD, estimates)</h5><ul>{proposal.budget.map((b, k) => <li key={k}>{b.item}: ${b.usd.toLocaleString('en-US')}{b.note ? ` — ${b.note}` : ''}</li>)}<li><strong>Total: ${proposal.budgetTotalUsd.toLocaleString('en-US')}</strong></li></ul>
      <Bullets title="Monitoring and evaluation" items={proposal.monitoring} /><h5>Sustainability</h5><p>{proposal.sustainability}</p>
      <h5>Risks and mitigation</h5><ul>{proposal.risks.map((x, k) => <li key={k}>{x.risk}: {x.mitigation}</li>)}</ul><Bullets title="Partners" items={proposal.partners} />
      <button type="button" className="adm-btn" onClick={() => navigator.clipboard.writeText(proposalText(proposal))}>Copy proposal</button></details>
      : <div className="ai-block"><button type="button" className="adm-btn adm-btn-primary" onClick={writeProposal} disabled={pState === 'busy'}>{pState === 'busy' ? 'Researching and writing… (up to 2 minutes)' : 'Write full proposal'}</button>{pError && <span className="adm-error"> {pError}</span>}</div>}
    {rec.beneficiaries && <p className="adm-hint">Who benefits: {rec.beneficiaries}</p>}
    <footer>{state === 'done' ? <Link className="adm-btn adm-btn-primary" href={`/admin/projects/${draftId}`}>Open the draft project →</Link> : <button type="button" className="adm-btn" onClick={draft} disabled={state === 'busy'}>{state === 'busy' ? 'Creating…' : 'Create draft project'}</button>}{state === 'error' && <span className="adm-error">Could not create the draft.</span>}<span className="adm-hint">Drafts stay unpublished until you publish them.</span></footer>
  </article>
}

export function AdvisorPanel({ reports }: { reports: ReportRow[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState(reports[0]?.id || '')
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState<LiveState>(emptyLive)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!busy) return
    const t0 = Date.now()
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000)
    const reveal = setInterval(() => setLive((l) => (l.shown < l.files.length ? { ...l, shown: l.shown + 1 } : l)), 380)
    return () => { clearInterval(timer); clearInterval(reveal) }
  }, [busy])
  function onEvent(e: AdvisorEvent) {
    setLive((l) => {
      if (e.type === 'context') return { ...l, communities: e.communities, files: [...e.projects.map((title) => ({ kind: 'project' as const, title })), ...e.proposals.map((title) => ({ kind: 'proposal' as const, title }))].slice(0, 40) }
      if (e.type === 'research-start') return { ...l, research: { ...l.research, [e.topic]: { label: e.label, state: 'active', sources: [], count: 0 } } }
      if (e.type === 'research-done') return { ...l, research: { ...l.research, [e.topic]: { label: e.label, state: e.ok ? 'done' : 'failed', sources: e.sources, count: e.count } } }
      if (e.type === 'writing') return { ...l, writing: true, shown: l.files.length }
      return l
    })
  }
  const row = reports.find((r) => r.id === selected) || reports[0]

  async function generate() {
    setBusy(true); setLive(emptyLive); setElapsed(0); setError('')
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

  return <div className="ai-wrap">
    <div className="ai-toolbar">
      <button type="button" className="adm-btn adm-btn-primary" onClick={generate} disabled={busy}>{busy ? 'Researching…' : row ? 'Generate a new report' : 'Generate recommendations'}</button>
      {reports.length > 0 && <select className="adm-input ai-select" aria-label="Choose a report" value={row?.id} onChange={(e) => setSelected(e.target.value)}>{reports.map((r) => <option key={r.id} value={r.id}>{when(r.createdAt)}</option>)}</select>}
      {row && <><button type="button" className="adm-btn" onClick={copy}>{copied ? 'Copied' : 'Copy as text'}</button><button type="button" className="adm-btn" onClick={() => window.print()}>Print / save PDF</button><button type="button" className="adm-btn adm-btn-danger" onClick={remove}>Delete</button></>}
    </div>
    {busy && <AdvisorLive live={live} elapsed={elapsed} />}
    {error && <p className="adm-error" role="alert">{error}</p>}
    {!row && !busy && <div className="adm-empty"><p>No reports yet. Click “Generate recommendations” to have the AI review your proposals and past projects and research Nepal.</p></div>}
    {row && <div className="ai-report">
      <p className="adm-hint">Generated {when(row.createdAt)} · based on {row.inputCounts.projects ?? 0} projects, {row.inputCounts.proposals ?? 0} proposals and {row.inputCounts.sources ?? row.sources.length} web sources · model {row.model}{row.inputCounts.tokensIn ? ` · ${(row.inputCounts.tokensIn + (row.inputCounts.tokensOut ?? 0)).toLocaleString('en-US')} tokens used` : ''}</p>
      <section className="ai-overview"><h2>Overview</h2><p>{row.report.overview}</p>{row.report.keyFindings.length > 0 && <ul>{row.report.keyFindings.map((f, i) => <li key={i}>{f}</li>)}</ul>}</section>
      <h2 className="adm-h2">Recommended projects</h2>
      <div className="ai-cards">{row.report.recommendations.map((r, i) => <Card key={`${row.id}-${i}`} rec={r} rank={i + 1} reportId={row.id} index={i} />)}</div>
      {row.report.proposalReviews.length > 0 && <><h2 className="adm-h2">Review of submitted proposals</h2><ul className="adm-list">{row.report.proposalReviews.map((p) => <li key={p.proposalId} className="ai-review"><div className="ai-review-head"><strong>{p.title}</strong><span className={`ai-chip ai-v-${p.verdict}`}>{verdictLabel[p.verdict]} · {p.score}/10</span></div><p>{p.reasoning}</p><Bullets title="How to strengthen it" items={p.improvements} /></li>)}</ul></>}
      {row.report.caveats.length > 0 && <section className="ai-caveats"><h3>Please keep in mind</h3><ul>{row.report.caveats.map((c, i) => <li key={i}>{c}</li>)}</ul><p>AI research can be wrong or out of date. Verify key figures and budgets with local partners before committing resources.</p></section>}
      {row.sources.length > 0 && <section><h2 className="adm-h2">Sources the AI consulted</h2><ul className="ai-sources">{row.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}</ul></section>}
    </div>}
  </div>
}

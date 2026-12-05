'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, BookOpenCheck, ChevronDown, ChevronLeft, ChevronRight, Clock, FileText, Globe2, Lightbulb, MapPin, RotateCcw, Search, ShieldCheck, Sparkles, Users, Wallet, X } from 'lucide-react'
import type { ProposalReview, Recommendation, Report, ResearchTrail, Source } from '@/lib/ai-advisor'
import { CountUp } from '@/components/count-up'
import { DomainBadge } from '@/components/admin/advisor-live'

export type ReportRow = { id: string; model: string; report: Report; sources: Source[]; inputCounts: Record<string, number>; createdAt: string }
type Filter = 'all' | Recommendation['basedOn']
type Sort = 'priority' | 'feasibility' | 'confidence'
type Draft = { state: 'busy' | 'done' | 'error'; id?: string }

const level = { high: 3, medium: 2, low: 1 } as const
const originLabel = { proposal: 'From a submitted proposal', 'past-project': 'Expands a past project', 'new-idea': 'New idea' } as const
const originIcon = { proposal: Lightbulb, 'past-project': FileText, 'new-idea': Sparkles } as const
const verdictLabel = { recommend: 'Recommend', consider: 'Consider', hold: 'Hold' } as const
const topicIcon: Record<string, typeof Globe2> = { needs: BookOpenCheck, context: Users, funding: Globe2 }
export const when = (iso: string) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url } }

function Meter({ label, value }: { label: string; value: keyof typeof level }) {
  return <div className={`adv-meter is-${value}`} title={`${label}: ${value}`}><span>{label}</span><i aria-hidden="true">{[1, 2, 3].map((n) => <b key={n} className={n <= level[value] ? 'on' : ''} />)}</i><em>{value}</em></div>
}

function Ring({ value }: { value: number }) {
  const c = 2 * Math.PI * 22
  return <svg className="adv-ring" viewBox="0 0 56 56" role="img" aria-label={`Priority ${value} out of 10`}><circle cx="28" cy="28" r="22" className="adv-ring-bg" /><circle cx="28" cy="28" r="22" className="adv-ring-fg" strokeDasharray={c} style={{ ['--c' as string]: c, strokeDashoffset: c * (1 - value / 10) }} transform="rotate(-90 28 28)" /><text x="28" y="33" textAnchor="middle">{value}</text></svg>
}

function List({ items, numbered }: { items: string[]; numbered?: boolean }) {
  const Tag = numbered ? 'ol' : 'ul'
  return items.length ? <Tag className={`adv-list${numbered ? ' is-steps' : ''}`}>{items.map((i, k) => <li key={k}>{i}</li>)}</Tag> : <p className="adv-muted">Nothing listed.</p>
}

/* ---------- Research timeline (also replays the animation) ---------- */
function Trail({ row }: { row: ReportRow }) {
  const [run, setRun] = useState(0)
  const [open, setOpen] = useState<string>('')
  const trail: ResearchTrail[] = row.report.research ?? []
  const records = (row.inputCounts.projects ?? 0) + (row.inputCounts.proposals ?? 0)
  const steps: { key: string; icon: typeof Globe2; title: string; body: React.ReactNode }[] = [
    { key: 'read', icon: FileText, title: `Read ${records} of your records`, body: <p>{row.inputCounts.projects ?? 0} past projects, {row.inputCounts.proposals ?? 0} public proposals{row.inputCounts.communities ? ` and ${row.inputCounts.communities} communities` : ''}.</p> },
    ...trail.map((t) => {
      const doms = [...new Set(t.sources.map((s) => host(s.url)))]
      return { key: t.topic, icon: topicIcon[t.topic] ?? Globe2, title: t.label, body: <>
        <p className="adv-query"><Search size={13} aria-hidden="true" /> {t.question}</p>
        {t.ok ? <div className="adv-domains">{doms.slice(0, 8).map((d, i) => <DomainBadge key={d} domain={d} index={i} />)}</div> : <p className="adv-failed">No results came back for this topic, so recommendations that rely on it are marked low evidence.</p>}
        {t.ok && t.notes && <><button type="button" className="adv-link" onClick={() => setOpen(open === t.topic ? '' : t.topic)} aria-expanded={open === t.topic}>{open === t.topic ? 'Hide' : 'Show'} what it found <ChevronDown size={14} aria-hidden="true" /></button>{open === t.topic && <div className="adv-notes">{t.notes}</div>}</>}
      </> }
    }),
    { key: 'write', icon: Sparkles, title: `Wrote ${row.report.recommendations.length} recommendations`, body: <p>Ranked by priority and checked against the research. Every idea lists its evidence and confidence.</p> },
  ]
  return <section className="adv-card adv-trail" aria-labelledby="adv-trail-h">
    <div className="adv-section-head"><div><h2 id="adv-trail-h">How the advisor worked</h2><p className="adv-muted">{trail.length ? 'The steps it took to reach these recommendations.' : 'This older report did not save its research steps. New reports will include them.'}</p></div><button type="button" className="adm-btn" onClick={() => setRun((n) => n + 1)}><RotateCcw size={14} aria-hidden="true" /> Replay</button></div>
    <ol className="adv-timeline" key={run}>{steps.map((s, i) => { const Icon = s.icon; return <li key={s.key} style={{ animationDelay: `${i * 380}ms` }}><span className="adv-node"><Icon size={15} aria-hidden="true" /></span><div><h3>{s.title}</h3>{s.body}</div></li> })}</ol>
  </section>
}

/* ---------- Recommendation card + detail drawer ---------- */
function RecCard({ rec, rank, index, onOpen, draft, onDraft }: { rec: Recommendation; rank: number; index: number; onOpen: () => void; draft?: Draft; onDraft: () => void }) {
  const Origin = originIcon[rec.basedOn]
  return <article className={`adv-rec is-${rec.confidence}`} style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}>
    <button type="button" className="adv-rec-main" onClick={onOpen} aria-label={`Open details for ${rec.title}`}>
      <div className="adv-rec-top"><span className="adv-rank">#{rank}</span><Ring value={rec.priority} /></div>
      <span className="adv-origin"><Origin size={13} aria-hidden="true" /> {originLabel[rec.basedOn]}</span>
      <h3>{rec.title}</h3>
      <p className="adv-rec-sum">{rec.summary}</p>
      <div className="adv-facts">{rec.location && <span><MapPin size={13} aria-hidden="true" />{rec.location}</span>}{rec.budgetUsd && <span><Wallet size={13} aria-hidden="true" />USD {rec.budgetUsd}</span>}{rec.timeline && <span><Clock size={13} aria-hidden="true" />{rec.timeline}</span>}</div>
      <div className="adv-meters"><Meter label="Feasibility" value={rec.feasibility} /><Meter label="Evidence" value={rec.confidence} /></div>
    </button>
    <footer>
      <button type="button" className="adv-link" onClick={onOpen}>View details <ArrowRight size={14} aria-hidden="true" /></button>
      {draft?.state === 'done' ? <Link className="adm-btn adm-btn-primary" href={`/admin/projects/${draft.id}`}>Open draft →</Link> : <button type="button" className="adm-btn" onClick={onDraft} disabled={draft?.state === 'busy'}>{draft?.state === 'busy' ? 'Creating…' : draft?.state === 'error' ? 'Try again' : 'Create draft'}</button>}
    </footer>
  </article>
}

const tabs = ['Summary', 'Evidence', 'Plan', 'Risks & success'] as const
function Drawer({ rec, rank, total, draft, onDraft, onClose, onStep }: { rec: Recommendation; rank: number; total: number; draft?: Draft; onDraft: () => void; onClose: () => void; onStep: (d: -1 | 1) => void }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Summary')
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { setTab('Summary') }, [rec])
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight' && !(e.target instanceof HTMLInputElement)) onStep(1); if (e.key === 'ArrowLeft' && !(e.target instanceof HTMLInputElement)) onStep(-1) }
    document.addEventListener('keydown', key); document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; prev?.focus() }
  }, [onClose, onStep])
  return <div className="adv-drawer-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
    <aside className="adv-drawer" role="dialog" aria-modal="true" aria-label={rec.title}>
      <header>
        <div className="adv-drawer-nav"><button type="button" className="adv-icon" onClick={() => onStep(-1)} disabled={rank === 1} aria-label="Previous recommendation"><ChevronLeft size={18} /></button><span>{rank} of {total}</span><button type="button" className="adv-icon" onClick={() => onStep(1)} disabled={rank === total} aria-label="Next recommendation"><ChevronRight size={18} /></button><button ref={closeRef} type="button" className="adv-icon adv-close" onClick={onClose} aria-label="Close details"><X size={18} /></button></div>
        <div className="adv-drawer-title"><Ring value={rec.priority} /><div><span className="adv-origin">{originLabel[rec.basedOn]}{rec.basedOn !== 'new-idea' && rec.basedOnTitle ? ` · “${rec.basedOnTitle}”` : ''}</span><h2>{rec.title}</h2><p className="adv-muted">{rec.focusArea}{rec.location ? ` · ${rec.location}` : ''}</p></div></div>
        <div className="adv-tabs" role="tablist">{tabs.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'is-on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
      </header>
      <div className="adv-drawer-body" role="tabpanel" key={`${rank}-${tab}`}>
        {tab === 'Summary' && <>
          <p className="adv-lead">{rec.summary}</p>
          <div className="adv-stats"><div><Wallet size={16} aria-hidden="true" /><small>Estimated budget</small><strong>{rec.budgetUsd ? `USD ${rec.budgetUsd}` : 'Not estimated'}</strong></div><div><Clock size={16} aria-hidden="true" /><small>Timeline</small><strong>{rec.timeline || 'Not set'}</strong></div><div><Users size={16} aria-hidden="true" /><small>Who benefits</small><strong>{rec.beneficiaries || 'Not specified'}</strong></div></div>
          <h4>Why now</h4><p>{rec.whyNow}</p>
          <div className="adv-meters is-wide"><Meter label="Feasibility" value={rec.feasibility} /><Meter label="Evidence confidence" value={rec.confidence} /></div>
        </>}
        {tab === 'Evidence' && <>
          {rec.confidence === 'low' && <p className="adv-warn"><AlertTriangle size={16} aria-hidden="true" /> The advisor found little hard evidence for this idea. Treat it as a starting point and verify it locally.</p>}
          <h4>What the research found</h4><List items={rec.evidence} />
        </>}
        {tab === 'Plan' && <><h4>Objectives</h4><List items={rec.objectives} /><h4>Key activities</h4><List items={rec.activities} numbered /></>}
        {tab === 'Risks & success' && <><h4>Risks to plan for</h4><List items={rec.risks} /><h4>How to measure success</h4><List items={rec.successMeasures} /></>}
      </div>
      <footer>{draft?.state === 'done' ? <Link className="adm-btn adm-btn-primary" href={`/admin/projects/${draft.id}`}>Open the draft project →</Link> : <button type="button" className="adm-btn adm-btn-primary" onClick={onDraft} disabled={draft?.state === 'busy'}>{draft?.state === 'busy' ? 'Creating…' : 'Create draft project'}</button>}{draft?.state === 'error' && <span className="adm-error">Could not create the draft.</span>}<span className="adm-hint">Drafts stay unpublished until you publish them.</span></footer>
    </aside>
  </div>
}

/* ---------- Proposal reviews ---------- */
function Reviews({ reviews }: { reviews: ProposalReview[] }) {
  const [filter, setFilter] = useState<'all' | ProposalReview['verdict']>('all')
  const [open, setOpen] = useState('')
  const counts = { recommend: 0, consider: 0, hold: 0 }; reviews.forEach((r) => { counts[r.verdict]++ })
  const shown = reviews.filter((r) => filter === 'all' || r.verdict === filter).sort((a, b) => b.score - a.score)
  return <section className="adv-card" aria-labelledby="adv-rev-h">
    <div className="adv-section-head"><div><h2 id="adv-rev-h">Review of submitted proposals</h2><p className="adv-muted">How each public proposal scored, and what would make it stronger.</p></div>
      <div className="adv-chips" role="group" aria-label="Filter by verdict"><button type="button" className={filter === 'all' ? 'is-on' : ''} onClick={() => setFilter('all')}>All {reviews.length}</button>{(['recommend', 'consider', 'hold'] as const).map((v) => <button key={v} type="button" className={filter === v ? 'is-on' : ''} onClick={() => setFilter(v)} disabled={!counts[v]}>{verdictLabel[v]} {counts[v]}</button>)}</div></div>
    <ul className="adv-reviews">{shown.map((p, i) => <li key={p.proposalId} className={`is-${p.verdict}${open === p.proposalId ? ' is-open' : ''}`} style={{ animationDelay: `${i * 60}ms` }}>
      <button type="button" onClick={() => setOpen(open === p.proposalId ? '' : p.proposalId)} aria-expanded={open === p.proposalId}>
        <span className={`adv-verdict is-${p.verdict}`}>{verdictLabel[p.verdict]}</span><strong>{p.title}</strong>
        <span className="adv-score"><i style={{ ['--w' as string]: `${p.score * 10}%` }} /><b>{p.score}/10</b></span><ChevronDown size={16} className="adv-chev" aria-hidden="true" />
      </button>
      {open === p.proposalId && <div className="adv-review-body"><p>{p.reasoning}</p>{p.improvements.length > 0 && <><h4>How to strengthen it</h4><List items={p.improvements} /></>}</div>}
    </li>)}{shown.length === 0 && <li className="adv-muted adv-none">No proposals with this verdict.</li>}</ul>
  </section>
}

/* ---------- Sources grouped by website ---------- */
function Sources({ sources }: { sources: Source[] }) {
  const [all, setAll] = useState(false)
  const groups = useMemo(() => { const m = new Map<string, Source[]>(); sources.forEach((s) => { const h = host(s.url); m.set(h, [...(m.get(h) ?? []), s]) }); return [...m].sort((a, b) => b[1].length - a[1].length) }, [sources])
  if (!sources.length) return null
  const shown = all ? groups : groups.slice(0, 6)
  return <section className="adv-card" aria-labelledby="adv-src-h">
    <div className="adv-section-head"><div><h2 id="adv-src-h">Sources the AI consulted</h2><p className="adv-muted">{sources.length} pages from {groups.length} websites. Open them to check the figures.</p></div></div>
    <div className="adv-src-grid">{shown.map(([d, list]) => <div key={d} className="adv-src"><DomainBadge domain={d} /><ul>{list.slice(0, 3).map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}{list.length > 3 && <li className="adv-muted">+{list.length - 3} more from this site</li>}</ul></div>)}</div>
    {groups.length > 6 && <button type="button" className="adv-link" onClick={() => setAll(!all)}>{all ? 'Show fewer websites' : `Show all ${groups.length} websites`}</button>}
  </section>
}

/* ---------- Whole report ---------- */
export function ReportView({ row }: { row: ReportRow }) {
  const r = row.report
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('priority')
  const [query, setQuery] = useState('')
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  const [drafts, setDrafts] = useState<Record<number, Draft>>({})

  // Keep each recommendation's original index: the draft endpoint looks it up by position in the saved report.
  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = r.recommendations.map((rec, idx) => ({ rec, idx })).filter(({ rec }) => (filter === 'all' || rec.basedOn === filter) && (!q || `${rec.title} ${rec.focusArea} ${rec.location} ${rec.summary}`.toLowerCase().includes(q)))
    if (sort === 'feasibility') list.sort((a, b) => level[b.rec.feasibility] - level[a.rec.feasibility] || a.idx - b.idx)
    if (sort === 'confidence') list.sort((a, b) => level[b.rec.confidence] - level[a.rec.confidence] || a.idx - b.idx)
    return list
  }, [r.recommendations, filter, sort, query])
  const counts = useMemo(() => ({ all: r.recommendations.length, proposal: r.recommendations.filter((x) => x.basedOn === 'proposal').length, 'past-project': r.recommendations.filter((x) => x.basedOn === 'past-project').length, 'new-idea': r.recommendations.filter((x) => x.basedOn === 'new-idea').length }), [r.recommendations])

  async function makeDraft(index: number) {
    setDrafts((d) => ({ ...d, [index]: { state: 'busy' } }))
    try {
      const res = await fetch('/api/admin/ai-recommendations/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reportId: row.id, index }) })
      if (!res.ok) throw new Error()
      const { id } = await res.json()
      setDrafts((d) => ({ ...d, [index]: { state: 'done', id } }))
    } catch { setDrafts((d) => ({ ...d, [index]: { state: 'error' } })) }
  }
  const pos = openIdx === null ? -1 : items.findIndex((x) => x.idx === openIdx)
  const open = pos >= 0 ? items[pos] : null
  const step = (dir: -1 | 1) => { const n = items[pos + dir]; if (n) setOpenIdx(n.idx) }
  const close = useCallback(() => setOpenIdx(null), [])
  const stepRef = useRef(step); stepRef.current = step
  const stable = useMemo(() => (d: -1 | 1) => stepRef.current(d), [])

  const stats = [{ icon: Sparkles, n: r.recommendations.length, label: 'Project ideas' }, { icon: Lightbulb, n: r.proposalReviews.length, label: 'Proposals reviewed' }, { icon: Globe2, n: row.inputCounts.sources ?? row.sources.length, label: 'Web sources' }, { icon: FileText, n: (row.inputCounts.projects ?? 0) + (row.inputCounts.proposals ?? 0), label: 'Records read' }]
  return <div className="adv-report">
    <p className="adm-hint">Generated {when(row.createdAt)} · model {row.model}</p>
    <div className="adv-stat-row">{stats.map((s, i) => { const Icon = s.icon; return <div key={s.label} className="adv-stat" style={{ animationDelay: `${i * 90}ms` }}><Icon size={18} aria-hidden="true" /><strong><CountUp value={String(s.n)} /></strong><span>{s.label}</span></div> })}</div>

    <section className="adv-card adv-overview"><h2>Overview</h2><p>{r.overview}</p>
      {r.keyFindings.length > 0 && <><h3>Key findings</h3><ol className="adv-findings">{r.keyFindings.map((f, i) => <li key={i} style={{ animationDelay: `${i * 90}ms` }}><span>{i + 1}</span>{f}</li>)}</ol></>}
    </section>

    <Trail row={row} />

    <section aria-labelledby="adv-rec-h">
      <div className="adv-section-head"><div><h2 id="adv-rec-h">Recommended projects</h2><p className="adv-muted">Open any idea for its evidence, plan and risks, or turn it into a draft project.</p></div></div>
      <div className="adv-toolbar">
        <div className="adv-chips" role="group" aria-label="Filter by origin">{([['all', 'All'], ['proposal', 'From proposals'], ['past-project', 'Expansions'], ['new-idea', 'New ideas']] as const).map(([k, l]) => <button key={k} type="button" className={filter === k ? 'is-on' : ''} onClick={() => setFilter(k)} disabled={!counts[k]}>{l} <b>{counts[k]}</b></button>)}</div>
        <label className="adv-search-box"><Search size={15} aria-hidden="true" /><input type="search" placeholder="Search ideas" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search recommendations" /></label>
        <select className="adm-input adv-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort recommendations"><option value="priority">Sort: priority</option><option value="feasibility">Sort: most feasible</option><option value="confidence">Sort: strongest evidence</option></select>
      </div>
      <div className="adv-grid" key={`${filter}-${sort}-${query}`}>
        {items.map(({ rec, idx }, i) => <RecCard key={idx} rec={rec} rank={idx + 1} index={i} onOpen={() => setOpenIdx(idx)} draft={drafts[idx]} onDraft={() => makeDraft(idx)} />)}
        {items.length === 0 && <p className="adv-muted adv-none">No ideas match these filters.</p>}
      </div>
    </section>

    {r.proposalReviews.length > 0 && <Reviews reviews={r.proposalReviews} />}
    {r.caveats.length > 0 && <section className="adv-caveats"><h3><ShieldCheck size={17} aria-hidden="true" /> Please keep in mind</h3><List items={r.caveats} /><p>AI research can be wrong or out of date. Verify key figures and budgets with local partners before committing resources.</p></section>}
    <Sources sources={row.sources} />

    {open && <Drawer rec={open.rec} rank={pos + 1} total={items.length} draft={drafts[open.idx]} onDraft={() => makeDraft(open.idx)} onClose={close} onStep={stable} />}
  </div>
}

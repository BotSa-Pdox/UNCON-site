'use client'

import { useEffect, useRef } from 'react'
import { Check, FileText, Lightbulb } from 'lucide-react'

export type LiveState = {
  files: { kind: 'project' | 'proposal'; title: string }[]; shown: number; communities: number
  research: Record<string, { label: string; state: 'active' | 'done' | 'failed'; sources: string[]; count: number }>
  writing: boolean
}
export const emptyLive: LiveState = { files: [], shown: 0, communities: 0, research: {}, writing: false }
const defaultTopics = ['needs', 'context', 'funding', 'partners']
const labels: Record<string, string> = { needs: 'Documented needs (Nepal government data)', context: 'Local conditions and Nepali news', funding: 'Government and donor priorities, cost benchmarks', partners: 'Nepali partners and funding sources', news: 'Nepali news headlines (free feeds)' }

export function AdvisorLive({ live, elapsed }: { live: LiveState; elapsed: number }) {
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }) }, [live.shown])
  const present = Object.keys(live.research)
  const topics = present.length ? present : defaultTopics
  const readingDone = live.files.length > 0 && live.shown >= live.files.length
  const researchDone = present.length > 0 && topics.every((t) => live.research[t] && live.research[t].state !== 'active')
  const totalSources = Object.values(live.research).reduce((n, r) => n + r.count, 0)
  const blips = Object.values(live.research).flatMap((r) => r.sources).slice(0, 14)
  const stage = live.writing ? 2 : readingDone || Object.keys(live.research).length ? 1 : 0
  const stages = ['Read your records', 'Research Nepal', 'Write recommendations']
  return <div className="ai-live" role="status" aria-live="polite">
    <ol className="ai-stages">{stages.map((s, i) => { const done = i < stage || (i === 0 && readingDone) || (i === 1 && researchDone); return <li key={s} className={done ? 'is-done' : i === stage ? 'is-active' : ''}><span className="ai-stage-dot">{done ? <Check size={14} aria-hidden="true" /> : i + 1}</span>{s}</li> })}<li className="ai-timer">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</li></ol>
    <div className="ai-live-grid">
      <section className="ai-pane"><h3>Reading UNCON’s records <span>{Math.min(live.shown, live.files.length)}/{live.files.length || '…'}</span></h3>
        {live.files.length === 0 ? <p className="adm-hint ai-wait"><span className="ai-dots"><i /><i /><i /></span> Opening your projects and proposals</p> :
          <ul className="ai-files" ref={list}>{live.files.slice(0, live.shown).map((f, i, arr) => <li key={i} className={`ai-file ai-file-${f.kind}${i === arr.length - 1 && !readingDone ? ' is-scanning' : ''}`}><span className="ai-file-icon">{f.kind === 'project' ? <FileText size={16} aria-hidden="true" /> : <Lightbulb size={16} aria-hidden="true" />}</span><span className="ai-file-text"><small>{f.kind === 'project' ? 'Past project' : 'Proposal'}</small>{f.title}</span><Check className="ai-file-check" size={16} aria-hidden="true" /></li>)}</ul>}
        {live.communities > 0 && readingDone && <p className="adm-hint">Also noted {live.communities} communit{live.communities === 1 ? 'y' : 'ies'} UNCON works with.</p>}
      </section>
      <section className="ai-pane"><h3>Researching Nepali sources <span>{totalSources} sources</span></h3>
        <div className="ai-research">
          <div className="ai-radar" aria-hidden="true"><span className="ai-ring" /><span className="ai-ring" /><span className="ai-ring" /><span className="ai-sweep" />{blips.map((b, i) => <span key={`${b}-${i}`} className="ai-blip" style={{ left: `${50 + 38 * Math.cos(i * 2.4)}%`, top: `${50 + 38 * Math.sin(i * 2.4) * (0.55 + (i % 3) * 0.18)}%` }} />)}</div>
          <ul className="ai-topics">{topics.map((t) => { const r = live.research[t]; return <li key={t} className={r ? `is-${r.state}` : ''}><span className="ai-topic-state">{r?.state === 'done' ? <Check size={14} aria-hidden="true" /> : r?.state === 'failed' ? '!' : <i className={r ? 'ai-spin' : 'ai-idle'} />}</span><div><strong>{r?.label || labels[t] || t}</strong>{r && r.state !== 'active' && <p>{r.state === 'failed' ? 'No results found for this topic.' : `${r.count} source${r.count === 1 ? '' : 's'} read`}</p>}{r && r.sources.length > 0 && <div className="ai-chips">{r.sources.map((s, i) => <span key={i} style={{ animationDelay: `${i * 120}ms` }}>{s}</span>)}</div>}</div></li> })}</ul>
        </div>
      </section>
    </div>
    <div className={`ai-write${live.writing ? ' is-on' : ''}`}><span className="ai-write-bar" /><p>{live.writing ? 'Comparing everything and writing your recommendations…' : researchDone && readingDone ? 'Research complete. Preparing to write…' : 'The AI will start writing once it has read your records and finished researching.'}</p></div>
  </div>
}

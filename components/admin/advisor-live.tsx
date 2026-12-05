'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, BookOpenCheck, Check, FileText, Globe2, Lightbulb, PenLine, Search, Sparkles, Users } from 'lucide-react'

export type LogKind = 'read' | 'search' | 'found' | 'write' | 'warn'
export type LogLine = { t: number; kind: LogKind; text: string }
export type TopicState = { label: string; question: string; state: 'active' | 'done' | 'failed'; sources: string[]; domains: string[]; count: number }
export type LiveState = {
  files: { kind: 'project' | 'proposal'; title: string }[]; shown: number; communities: number
  research: Record<string, TopicState>
  writing: boolean; attempt: number; log: LogLine[]
}
export const emptyLive: LiveState = { files: [], shown: 0, communities: 0, research: {}, writing: false, attempt: 0, log: [] }
export const topics = ['needs', 'context', 'funding'] as const
const topicIcon = { needs: BookOpenCheck, context: Users, funding: Globe2 } as const
const topicFallback: Record<string, string> = { needs: 'Documented needs by sector', context: 'Conditions in your communities', funding: 'Government and donor priorities, cost benchmarks' }
const logIcon = { read: FileText, search: Search, found: Check, write: PenLine, warn: AlertTriangle } as const
const palette = ['#F5B94A', '#7DD3FC', '#4ADE80', '#F9A8D4', '#C4B5FD', '#FDBA74']

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Types text out one character at a time, like the AI is composing its search. */
export function Typewriter({ text, active }: { text: string; active: boolean }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!active || reduced()) { setN(text.length); return }
    setN(0)
    const id = setInterval(() => setN((v) => { if (v >= text.length) { clearInterval(id); return v }; return v + 2 }), 22)
    return () => clearInterval(id)
  }, [text, active])
  return <>{text.slice(0, n)}{active && n < text.length && <span className="adv-caret" aria-hidden="true" />}</>
}

export function DomainBadge({ domain, index = 0 }: { domain: string; index?: number }) {
  const hue = palette[[...domain].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length]
  return <span className="adv-domain" style={{ animationDelay: `${index * 110}ms` }}><b style={{ background: hue }}>{(domain[0] || '?').toUpperCase()}</b>{domain}</span>
}

export function AdvisorLive({ live, elapsed }: { live: LiveState; elapsed: number }) {
  const logRef = useRef<HTMLOListElement>(null)
  const filesRef = useRef<HTMLUListElement>(null)
  useEffect(() => { filesRef.current?.scrollTo({ top: filesRef.current.scrollHeight, behavior: 'smooth' }) }, [live.shown])
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }) }, [live.log.length])

  const readingDone = live.files.length > 0 && live.shown >= live.files.length
  const researchStarted = Object.keys(live.research).length > 0
  const researchDone = topics.every((t) => live.research[t] && live.research[t].state !== 'active')
  const totalSources = Object.values(live.research).reduce((n, r) => n + r.count, 0)
  const stage = live.writing ? 2 : readingDone || researchStarted ? 1 : 0
  const stages = [{ name: 'Read your records', hint: `${Math.min(live.shown, live.files.length)} of ${live.files.length || '…'} opened` }, { name: 'Research Nepal', hint: `${totalSources} sources found` }, { name: 'Write recommendations', hint: live.writing ? 'Drafting now' : 'Waiting' }]
  const fill = live.writing ? 100 : researchDone && readingDone ? 66 : researchStarted || readingDone ? 33 + (researchStarted ? 12 : 0) : 6

  return <section className="adv-live" role="status" aria-live="polite" aria-label="The AI advisor is working">
    <header className="adv-live-head">
      <span className="adv-orb" aria-hidden="true"><Sparkles size={18} /></span>
      <div><h2>Your advisor is working</h2><p>Watch how it reads your records, searches the web and builds its recommendations.</p></div>
      <span className="adv-timer" aria-label={`Elapsed ${clock(elapsed)}`}>{clock(elapsed)}</span>
    </header>

    <ol className="adv-steps" style={{ ['--fill' as string]: `${fill}%` }}>
      {stages.map((s, i) => {
        const done = i < stage || (i === 0 && readingDone) || (i === 1 && researchDone && readingDone)
        return <li key={s.name} className={done ? 'is-done' : i === stage ? 'is-active' : ''}><span className="adv-step-dot">{done ? <Check size={15} aria-hidden="true" /> : i + 1}</span><span><strong>{s.name}</strong><small>{s.hint}</small></span></li>
      })}
    </ol>

    <div className="adv-live-grid">
      <div className="adv-pane">
        <h3><FileText size={15} aria-hidden="true" /> Reading UNCON’s records</h3>
        {live.files.length === 0
          ? <p className="adv-wait"><span className="adv-dots"><i /><i /><i /></span> Opening your projects and proposals…</p>
          : <ul className="adv-files" ref={filesRef}>{live.files.slice(0, live.shown).map((f, i, arr) => {
            const scanning = i === arr.length - 1 && !readingDone
            return <li key={i} className={`adv-file is-${f.kind}${scanning ? ' is-scanning' : ''}`}><span className="adv-file-icon">{f.kind === 'project' ? <FileText size={15} aria-hidden="true" /> : <Lightbulb size={15} aria-hidden="true" />}</span><span className="adv-file-text"><small>{f.kind === 'project' ? 'Past project' : 'Proposal'}</small>{f.title}</span><Check className="adv-file-check" size={15} aria-hidden="true" /></li>
          })}</ul>}
        {live.communities > 0 && readingDone && <p className="adv-note"><Check size={13} aria-hidden="true" /> Also noted {live.communities} communit{live.communities === 1 ? 'y' : 'ies'} UNCON works with.</p>}
      </div>

      <div className="adv-pane">
        <h3><Search size={15} aria-hidden="true" /> Searching the web for Nepal <em>{totalSources} sources</em></h3>
        <ul className="adv-searches">{topics.map((t) => {
          const r = live.research[t]; const Icon = topicIcon[t]
          return <li key={t} className={`adv-search ${r ? `is-${r.state}` : 'is-idle'}`}>
            <span className="adv-search-icon">{r?.state === 'done' ? <Check size={16} aria-hidden="true" /> : r?.state === 'failed' ? <AlertTriangle size={16} aria-hidden="true" /> : <Icon size={16} aria-hidden="true" />}{r?.state === 'active' && <i className="adv-ping" />}</span>
            <div>
              <strong>{r?.label || topicFallback[t]}</strong>
              {r ? <p className="adv-query"><Typewriter text={r.question} active={r.state === 'active'} /></p> : <p className="adv-query is-muted">Queued</p>}
              {r?.state === 'active' && <p className="adv-searching"><span className="adv-dots"><i /><i /><i /></span> Searching and reading pages</p>}
              {r?.state === 'failed' && <p className="adv-failed">No results came back for this topic. It will be marked as low evidence.</p>}
              {r && r.domains.length > 0 && <div className="adv-domains">{r.domains.map((d, i) => <DomainBadge key={`${d}-${i}`} domain={d} index={i} />)}{r.count > r.domains.length && <span className="adv-domain adv-more">+{r.count - r.domains.length} more</span>}</div>}
            </div>
          </li>
        })}</ul>
      </div>

      <div className="adv-pane">
        <h3><Sparkles size={15} aria-hidden="true" /> Activity</h3>
        <ol className="adv-log" ref={logRef}>
          {live.log.length === 0 && <li className="adv-log-empty">Waiting for the first step…</li>}
          {live.log.map((l, i) => { const Icon = logIcon[l.kind]; return <li key={i} className={`is-${l.kind}`}><time>{clock(l.t)}</time><Icon size={13} aria-hidden="true" /><span>{l.text}</span></li> })}
        </ol>
      </div>

      <div className={`adv-pane adv-compose${live.writing ? ' is-on' : ''}`}>
        <h3><PenLine size={15} aria-hidden="true" /> Writing recommendations {live.attempt > 0 && <em>second try</em>}</h3>
        <div className="adv-skeletons" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="adv-skel" style={{ animationDelay: `${i * 160}ms` }}><span className="adv-skel-rank">{i + 1}</span><div><i style={{ width: `${70 - i * 12}%` }} /><i style={{ width: '92%' }} /><i style={{ width: `${58 + i * 8}%` }} /></div></div>)}</div>
        <p className="adv-compose-text">{live.writing ? 'Comparing the research with your records and drafting ranked project ideas…' : researchDone && readingDone ? 'Research complete. Preparing to write…' : 'Writing starts once the reading and research are finished.'}</p>
      </div>
    </div>
  </section>
}

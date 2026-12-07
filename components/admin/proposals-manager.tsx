'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { proposalStatuses } from '@/lib/proposal-categories'

export type ProposalRow = { id: string; name: string; email: string; phone: string; organization: string; location: string; title: string; category: string; summary: string; description: string; beneficiaries: string; budget: string; timeline: string; status: string; createdAt: string }
const labels: Record<string, string> = { new: 'New', reviewing: 'Reviewing', accepted: 'Accepted', declined: 'Declined' }

export function ProposalsManager({ rows }: { rows: ProposalRow[] }) {
  const router = useRouter()
  const [filter, setFilter] = useState('all')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  async function call(id: string, init: RequestInit, url = '/api/admin/proposals') {
    setBusy(id); setError('')
    const res = await fetch(url, init)
    setBusy('')
    if (!res.ok) { setError((await res.json().catch(() => ({}))).error || 'Something went wrong.'); return }
    router.refresh()
  }
  const shown = rows.filter((r) => filter === 'all' || r.status === filter)
  const fact = (k: string, v: string) => v ? <div className="prop-fact"><dt>{k}</dt><dd>{v}</dd></div> : null
  return <div>
    <div className="adm-filters"><select className="adm-input" aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All proposals ({rows.length})</option>{proposalStatuses.map((s) => <option key={s} value={s}>{labels[s]} ({rows.filter((r) => r.status === s).length})</option>)}</select></div>
    {error && <p className="adm-error" role="alert">{error}</p>}
    {shown.length === 0 ? <div className="adm-empty"><p>No proposals here yet.</p></div> : <ul className="adm-list">{shown.map((r) => <li key={r.id} className="prop-item"><details>
      <summary><span className="prop-title">{r.title}</span><span className="adm-hint">{r.name} · {r.category} · {new Date(r.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span><span className={`adm-badge ${r.status === 'new' ? 'is-live' : ''}`}>{labels[r.status] || r.status}</span></summary>
      <div className="prop-body">
        <p className="prop-summary">{r.summary}</p>
        <h3>Full proposal</h3><p className="prop-text">{r.description}</p>
        <dl className="prop-facts">{fact('Submitted by', r.name)}<div className="prop-fact"><dt>Email</dt><dd><a href={`mailto:${r.email}`}>{r.email}</a></dd></div>{fact('Phone', r.phone)}{fact('Organization', r.organization)}{fact('Project location', r.location)}{fact('Who benefits', r.beneficiaries)}{fact('Budget', r.budget)}{fact('Timeline', r.timeline)}</dl>
        <div className="prop-actions"><label>Status <select className="adm-input" value={r.status} disabled={busy === r.id} onChange={(e) => call(r.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, status: e.target.value }) })}>{proposalStatuses.map((s) => <option key={s} value={s}>{labels[s]}</option>)}</select></label>
          <a className="adm-btn" href={`mailto:${r.email}?subject=${encodeURIComponent('Re: ' + r.title)}`}>Reply by email</a>
          <button type="button" className="adm-btn adm-btn-danger" disabled={busy === r.id} onClick={() => { if (confirm('Delete this proposal permanently?')) call(r.id, { method: 'DELETE' }, `/api/admin/proposals?id=${r.id}`) }}>Delete</button></div>
      </div></details></li>)}</ul>}
  </div>
}

'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/client-api'

type Row = { id: string; slug: string; title: string; imageUrl: string; location: string; status: string; published: boolean }

export function ProjectsManager() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [q, setQ] = useState(''); const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    try { const p = new URLSearchParams(); if (q) p.set('q', q); if (status) p.set('status', status); setRows((await api<{ projects: Row[] }>(`/api/admin/projects?${p}`)).projects); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load projects.') }
  }, [q, status])
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t) }, [load, q])
  async function remove(row: Row) {
    if (!window.confirm(`Delete “${row.title}” permanently?`)) return
    try { await api(`/api/admin/projects/${row.id}`, { method: 'DELETE' }); load() } catch (e) { setError(e instanceof Error ? e.message : 'Unable to delete.') }
  }
  return <div>
    <div className="adm-page-head"><div><h1>Projects</h1><p className="adm-hint">Programs and initiatives shown on the Projects page.</p></div><Link href="/admin/projects/new" className="adm-btn adm-btn-primary">+ Create New Project</Link></div>
    <div className="adm-filters"><input className="adm-input" type="search" placeholder="Search projects…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search projects" />
      <div className="adm-seg" role="group" aria-label="Filter by status">{[['', 'All'], ['published', 'Published'], ['draft', 'Drafts']].map(([v, l]) => <button key={v} type="button" className={status === v ? 'is-on' : ''} onClick={() => setStatus(v)}>{l}</button>)}</div></div>
    {error && <p className="adm-error" role="alert">{error}</p>}
    {rows === null ? <p className="adm-hint">Loading…</p> : rows.length === 0 ? <div className="adm-empty"><h2>{q || status ? 'No projects match your filters.' : 'No projects yet.'}</h2>{!(q || status) && <Link href="/admin/projects/new" className="adm-btn adm-btn-primary">Add your first project</Link>}</div> :
      <ul className="adm-list">{rows.map((row) => <li key={row.id} className="adm-list-row">
        {row.imageUrl ? <img className="adm-thumb" src={row.imageUrl} alt="" loading="lazy" /> : <span className="adm-thumb adm-thumb-empty" aria-hidden="true" />}
        <div className="adm-list-main"><Link href={`/admin/projects/${row.id}`} className="adm-list-title">{row.title}</Link><span className="adm-hint">{row.status === 'completed' ? 'Completed' : 'Ongoing'}{row.location ? ` · ${row.location}` : ''}</span></div>
        <span className={`adm-badge ${row.published ? 'is-live' : ''}`}>{row.published ? 'Published' : 'Draft'}</span>
        <div className="adm-row"><Link className="adm-btn" href={`/admin/projects/${row.id}`}>Edit</Link>{row.published && <Link className="adm-btn adm-btn-ghost" href={`/projects/${row.slug}`} target="_blank">View</Link>}<button type="button" className="adm-btn adm-btn-ghost adm-danger-text" onClick={() => remove(row)}>Delete</button></div></li>)}</ul>}
  </div>
}

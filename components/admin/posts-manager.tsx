'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/client-api'
import { formatDate } from '@/lib/format'

type Row = { id: string; slug: string; title: string; featuredImage: string; category: string; author: string; status: string; publishedAt: string | null; updatedAt: string }

export function PostsManager() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [categories, setCategories] = useState<Array<{ category: string; count: number }>>([])
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [category, setCategory] = useState('')
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams(); if (q) params.set('q', q); if (status) params.set('status', status); if (category) params.set('category', category)
      const data = await api<{ posts: Row[]; categories: Array<{ category: string; count: number }> }>(`/api/admin/posts?${params}`)
      setRows(data.posts); setCategories(data.categories); setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load posts.') }
  }, [q, status, category])
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t) }, [load, q])
  async function remove(row: Row) {
    if (!window.confirm(`Delete “${row.title}” permanently?`)) return
    try { await api(`/api/admin/posts/${row.id}`, { method: 'DELETE' }); load() } catch (e) { setError(e instanceof Error ? e.message : 'Unable to delete.') }
  }
  async function toggle(row: Row) {
    try {
      const full = await api<Record<string, unknown>>(`/api/admin/posts/${row.id}`)
      await api(`/api/admin/posts/${row.id}`, { method: 'PUT', body: JSON.stringify({ ...full, status: row.status === 'published' ? 'draft' : 'published' }) }); load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to update.') }
  }
  return <div>
    <div className="adm-page-head"><div><h1>Blog posts</h1><p className="adm-hint">News, events and stories shown on the website.</p></div><Link href="/admin/posts/new" className="adm-btn adm-btn-primary">+ Create New Blog</Link></div>
    <div className="adm-filters">
      <input className="adm-input" type="search" placeholder="Search posts…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search posts" />
      <div className="adm-seg" role="group" aria-label="Filter by status">{[['', 'All'], ['published', 'Published'], ['draft', 'Drafts']].map(([v, l]) => <button key={v} type="button" className={status === v ? 'is-on' : ''} onClick={() => setStatus(v)}>{l}</button>)}</div>
      <select className="adm-input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category"><option value="">All categories</option>{categories.map((c) => <option key={c.category} value={c.category}>{c.category} ({c.count})</option>)}</select>
    </div>
    {error && <p className="adm-error" role="alert">{error}</p>}
    {rows === null ? <p className="adm-hint">Loading…</p> : rows.length === 0 ? <div className="adm-empty"><h2>{q || status || category ? 'No posts match your filters.' : 'No blog posts yet.'}</h2>{!(q || status || category) && <Link href="/admin/posts/new" className="adm-btn adm-btn-primary">Write your first post</Link>}</div> :
      <ul className="adm-list">{rows.map((row) => <li key={row.id} className="adm-list-row">
        {row.featuredImage ? <img className="adm-thumb" src={row.featuredImage} alt="" loading="lazy" /> : <span className="adm-thumb adm-thumb-empty" aria-hidden="true" />}
        <div className="adm-list-main"><Link href={`/admin/posts/${row.id}`} className="adm-list-title">{row.title}</Link><span className="adm-hint">{row.category} · {row.author} · {row.publishedAt ? formatDate(row.publishedAt) : 'Not dated'}</span></div>
        <span className={`adm-badge ${row.status === 'published' ? 'is-live' : ''}`}>{row.status === 'published' ? 'Published' : 'Draft'}</span>
        <div className="adm-row">
          <Link className="adm-btn" href={`/admin/posts/${row.id}`}>Edit</Link>
          {row.status === 'published' && <Link className="adm-btn adm-btn-ghost" href={`/blog/${row.slug}`} target="_blank">View</Link>}
          <button type="button" className="adm-btn adm-btn-ghost" onClick={() => toggle(row)}>{row.status === 'published' ? 'Unpublish' : 'Publish'}</button>
          <button type="button" className="adm-btn adm-btn-ghost adm-danger-text" onClick={() => remove(row)}>Delete</button>
        </div></li>)}</ul>}
  </div>
}

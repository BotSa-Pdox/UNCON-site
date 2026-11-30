'use client'

import { useEffect, useState } from 'react'
import { ImageField } from '@/components/admin/image-field'
import { api } from '@/lib/client-api'

type Copy = { eyebrow: string; title: string; intro: string; body: string; imageUrl?: string; videoUrl?: string }
const labels: Record<string, string> = { home: 'Home page', about: 'About us', communities: 'Communities', gallery: 'Gallery', team: 'Our team', contact: 'Contact us' }

export function PagesEditor() {
  const [pages, setPages] = useState<Record<string, Copy> | null>(null)
  const [active, setActive] = useState('home')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  useEffect(() => { api<Record<string, Copy>>('/api/admin/pages').then(setPages).catch((e) => setNotice({ kind: 'error', text: e.message })) }, [])
  if (!pages) return <p className="adm-hint">{notice?.text || 'Loading…'}</p>
  const page = pages[active] || { eyebrow: '', title: '', intro: '', body: '' }
  const set = (key: keyof Copy, value: string) => setPages((p) => (p ? { ...p, [active]: { ...page, [key]: value } } : p))
  async function save() {
    setBusy(true); setNotice(null)
    try { await api('/api/admin/pages', { method: 'PUT', body: JSON.stringify({ [active]: page }) }); setNotice({ kind: 'ok', text: 'Saved. The page is updated.' }) } catch (e) { setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Unable to save.' }) } finally { setBusy(false) }
  }
  return <div>
    <div className="adm-page-head"><div><h1>Page text</h1><p className="adm-hint">Edit the headline and introduction at the top of each page.</p></div><button type="button" className="adm-btn adm-btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button></div>
    <div className="adm-seg adm-seg-wrap" role="tablist" aria-label="Choose a page">{Object.keys(labels).map((key) => <button key={key} type="button" className={active === key ? 'is-on' : ''} onClick={() => { setActive(key); setNotice(null) }}>{labels[key]}</button>)}</div>
    {notice && <p className={notice.kind === 'ok' ? 'adm-ok' : 'adm-error'} role="status">{notice.text}</p>}
    <div className="adm-form-narrow">
      <label className="adm-field"><span className="adm-label">Small label above the headline</span><input className="adm-input" value={page.eyebrow} onChange={(e) => set('eyebrow', e.target.value)} /></label>
      <label className="adm-field"><span className="adm-label">Headline</span><input className="adm-input" value={page.title} onChange={(e) => set('title', e.target.value)} /></label>
      <label className="adm-field"><span className="adm-label">Introduction</span><textarea className="adm-input" rows={3} value={page.intro} onChange={(e) => set('intro', e.target.value)} /></label>
      <label className="adm-field"><span className="adm-label">Main text</span><textarea className="adm-input" rows={8} value={page.body} onChange={(e) => set('body', e.target.value)} /></label>
      {active !== 'home' && <ImageField label="Page image (optional)" value={page.imageUrl || ''} onChange={(url) => set('imageUrl', url)} />}
      {active !== 'home' && <label className="adm-field"><span className="adm-label">Video link (optional)</span><input className="adm-input" value={page.videoUrl || ''} placeholder="A YouTube or Vimeo address" onChange={(e) => set('videoUrl', e.target.value)} /></label>}
    </div>
  </div>
}
